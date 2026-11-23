import { Request, Response } from 'express';
import { randomBytes, randomInt } from 'crypto';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { pool } from '../config/database';

type Role = 'client' | 'coop' | 'partner';
type Identity = { sub: string; role: Role; email?: string };
type MaterialName = 'Pilhas/Baterias' | 'Telas/Monitores' | 'Cabos/Fios' | 'Pequenos Eletrônicos';

const EQUIPMENT: Record<string, { material: MaterialName; kg: number; keywords: string[] }> = {
  Monitor: { material: 'Telas/Monitores', kg: 5, keywords: ['monitor', 'tela'] },
  Smartphone: { material: 'Pequenos Eletrônicos', kg: 0.2, keywords: ['smartphone', 'celular'] },
  Laptop: { material: 'Pequenos Eletrônicos', kg: 2.5, keywords: ['laptop', 'notebook', 'computador'] },
  Tablet: { material: 'Pequenos Eletrônicos', kg: 0.5, keywords: ['tablet'] },
  'Fios em geral': { material: 'Cabos/Fios', kg: 0.5, keywords: ['fio', 'cabo'] },
  Baterias: { material: 'Pilhas/Baterias', kg: 0.3, keywords: ['bateria', 'pilha'] },
};

const MATERIALS: MaterialName[] = ['Pilhas/Baterias', 'Telas/Monitores', 'Cabos/Fios', 'Pequenos Eletrônicos'];
const PALETTE: [string, string][] = [['#1565C0', '#E3F2FD'], ['#6A1B9A', '#F3E5F5'], ['#C62828', '#FFEBEE'], ['#00695C', '#E0F2F1'], ['#EF6C00', '#FFF3E0']];
const DAY = 86400000;

function identity(req: Request): Identity | null {
  const value = (req as any).usuario as Identity | undefined;
  return value?.sub && value.role ? value : null;
}

function requireRole(req: Request, res: Response, roles: Role[]) {
  const user = identity(req);
  if (!user || !roles.includes(user.role)) {
    res.status(403).json({ message: 'Você não tem permissão para esta operação.' });
    return null;
  }
  return user;
}

function address(row: RowDataPacket) {
  return [row.rua, row.numero, row.bairro].filter(Boolean).join(', ');
}

function isPointOpen(point: RowDataPacket, now = new Date()): boolean | null {
  if (!point.hora_abre || !point.hora_fecha) return null;
  const open = String(point.hora_abre).slice(0, 5);
  const close = String(point.hora_fecha).slice(0, 5);
  const match = `${open} – ${close}`.match(/^(\\d{2}):(\\d{2})\\s*[–-]\\s*(\\d{2}):(\\d{2})$/);
  if (!match) return null;
  const [, oh, om, ch, cm] = match;
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now);
  const part = (type: string) => Number(parts.find((x) => x.type === type)?.value || 0);
  const current = part('hour') * 60 + part('minute');
  const opening = Number(oh) * 60 + Number(om);
  const closing = Number(ch) * 60 + Number(cm);
  if (opening >= closing) return null;
  return current >= opening && current < closing;
}

function hours(row: RowDataPacket) {
  if (!row.hora_abre || !row.hora_fecha) return '';
  return `${String(row.hora_abre).slice(0, 5)} – ${String(row.hora_fecha).slice(0, 5)}`;
}

async function pointById(id: number) {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT p.*, a.id AS app_id, c.latitude, c.longitude
     FROM ponto_app a
     JOIN ponto_coleta p ON p.cnpj = a.fk_pontoColeta_cnpj
     LEFT JOIN ponto_coordenada c ON c.fk_pontoColeta_cnpj = p.cnpj
     WHERE a.id = ? LIMIT 1`,
    [id],
  );
  return rows[0];
}

async function serializePoint(row: RowDataPacket) {
  const [materials] = await pool.execute<RowDataPacket[]>(
    'SELECT material, aceito, peso_kg FROM ponto_material WHERE fk_pontoColeta_cnpj = ?',
    [row.cnpj],
  );
  const [totals] = await pool.execute<RowDataPacket[]>(
    'SELECT material, peso_kg FROM ponto_material_total WHERE fk_pontoColeta_cnpj = ?',
    [row.cnpj],
  );
  const [offers] = await pool.execute<RowDataPacket[]>(
    'SELECT desconto, categoria, codigo, validade_dias, quantidade FROM ponto_oferta WHERE fk_pontoColeta_cnpj = ? AND ativo = 1 LIMIT 1',
    [row.cnpj],
  );
  const items = materials.filter((m) => Number(m.aceito) === 1).map((m) => String(m.material));
  const restricted = materials.filter((m) => Number(m.aceito) === 0).map((m) => String(m.material));
  const offer = offers[0];
  const capacityKg = Number(row.capacidade_total || 0);
  const remainingKg = Number(row.capacidade_restante || 0);
  const usedKg = Math.max(0, capacityKg - remainingKg);
  const [stats] = await pool.execute<RowDataPacket[]>(
    `SELECT COUNT(*) AS served, COALESCE(SUM(peso), 0) AS lifetimeKg
     FROM descarte_registro WHERE fk_pontoColeta_cnpj = ?`,
    [row.cnpj],
  );
  const [collectionRows] = await pool.execute<RowDataPacket[]>(
    `SELECT r.placa, r.periodo, co.nome AS coopName, r.hora AS scheduledAt
     FROM retirada_agenda r JOIN cooperativa co ON co.cnpj = r.fk_cooperativa_cnpj
     WHERE r.fk_pontoColeta_cnpj = ? AND r.status IN ('Agendada', 'Confirmada') AND r.placa IS NOT NULL AND r.periodo IS NOT NULL
     ORDER BY r.hora DESC LIMIT 1`,
    [row.cnpj],
  );
  const [couponStats] = await pool.execute<RowDataPacket[]>(
    `SELECT COUNT(*) AS issued, SUM(status = 'Usado') AS used
     FROM cupom_app WHERE fk_pontoColeta_cnpj = ?`,
    [row.cnpj],
  );
  const byMaterial: Record<MaterialName, number> = {
    'Pilhas/Baterias': 0,
    'Telas/Monitores': 0,
    'Cabos/Fios': 0,
    'Pequenos Eletrônicos': 0,
  };
  totals.forEach((m) => {
    if (m.material in byMaterial) byMaterial[m.material as MaterialName] = Number(m.peso_kg || 0);
  });
  return {
    id: Number(row.app_id),
    name: row.nome,
    address: address(row),
    city: [row.cidade, row.uf].filter(Boolean).join(' – '),
    hours: hours(row),
    items,
    restricted,
    distance: '—',
    rating: 0,
    lat: row.latitude == null ? undefined : Number(row.latitude),
    lng: row.longitude == null ? undefined : Number(row.longitude),
    capacityKg,
    usedKg,
    fill: capacityKg > 0 ? Math.min(100, Math.round((usedKg / capacityKg) * 100)) : 0,
    materials: byMaterial,
    served: Number(stats[0]?.served || 0),
    lifetimeKg: Number(stats[0]?.lifetimeKg || 0),
    offer: offer ? {
      discount: Number(offer.desconto),
      category: offer.categoria,
      code: offer.codigo,
      validityDays: Number(offer.validade_dias),
      quantity: Number(offer.quantidade),
    } : undefined,
    couponsIssued: Number(couponStats[0]?.issued || 0),
    couponsUsed: Number(couponStats[0]?.used || 0),
    collection: collectionRows[0] ? {
      plate: collectionRows[0].placa,
      period: collectionRows[0].periodo,
      coopName: collectionRows[0].coopName,
      scheduledAt: new Date(collectionRows[0].scheduledAt).getTime(),
    } : undefined,
  };
}

export const listPoints = async (_req: Request, res: Response) => {
  try {
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT p.*, a.id AS app_id, c.latitude, c.longitude
       FROM ponto_app a
       JOIN ponto_coleta p ON p.cnpj = a.fk_pontoColeta_cnpj
       LEFT JOIN ponto_coordenada c ON c.fk_pontoColeta_cnpj = p.cnpj
       ORDER BY p.nome`,
    );
    const points = await Promise.all(rows.map(serializePoint));
    return res.status(200).json({ pontos: points });
  } catch (error) {
    console.error('Erro ao listar ecopontos:', error);
    return res.status(500).json({ message: 'Não foi possível carregar os ecopontos.' });
  }
};

export const getPartnerPoint = async (req: Request, res: Response) => {
  try {
    const user = requireRole(req, res, ['partner']);
    if (!user) return;
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT p.*, a.id AS app_id, c.latitude, c.longitude
       FROM ponto_coleta p
       JOIN ponto_app a ON a.fk_pontoColeta_cnpj = p.cnpj
       LEFT JOIN ponto_coordenada c ON c.fk_pontoColeta_cnpj = p.cnpj
       WHERE p.cnpj = ? LIMIT 1`,
      [user.sub],
    );
    if (!rows[0]) return res.status(404).json({ message: 'Ecoponto não encontrado.' });
    return res.status(200).json(await serializePoint(rows[0]));
  } catch (error) {
    console.error('Erro ao carregar ecoponto do parceiro:', error);
    return res.status(500).json({ message: 'Não foi possível carregar o ecoponto.' });
  }
};

export const updatePartnerPoint = async (req: Request, res: Response) => {
  const connection = await pool.getConnection();
  try {
    const user = requireRole(req, res, ['partner']);
    if (!user) return;
    const { hours: openingHours, capacityKg, items, restricted, offer } = req.body;
    const capacity = Number(capacityKg);
    if (!Number.isFinite(capacity) || capacity <= 0) return res.status(400).json({ message: 'Informe uma capacidade válida.' });
    const match = String(openingHours || '').trim().match(/^(\d{2}):(\d{2})\s*[–-]\s*(\d{2}):(\d{2})$/);
    if (!match) return res.status(400).json({ message: 'Informe o horário no formato 08:00 – 18:00.' });
    const [, openHour, openMinute, closeHour, closeMinute] = match;
    const openMinutes = Number(openHour) * 60 + Number(openMinute);
    const closeMinutes = Number(closeHour) * 60 + Number(closeMinute);
    if (Number(openHour) > 23 || Number(closeHour) > 23 || Number(openMinute) > 59 || Number(closeMinute) > 59 || openMinutes >= closeMinutes) {
      return res.status(400).json({ message: 'Informe um intervalo válido: abertura antes do fechamento, no formato 08:00 – 18:00.' });
    }
    if (!Array.isArray(items) || !Array.isArray(restricted)) return res.status(400).json({ message: 'Informe os materiais aceitos e restritos.' });
    if (offer && (
      !Number.isInteger(Number(offer.discount)) || Number(offer.discount) < 1 || Number(offer.discount) > 100 ||
      !Number.isInteger(Number(offer.quantity)) || Number(offer.quantity) < 1 ||
      !Number.isInteger(Number(offer.validityDays)) || Number(offer.validityDays) < 1 ||
      !/^[A-Z0-9]{1,12}$/i.test(String(offer.code || ''))
    )) return res.status(400).json({ message: 'Confira desconto, código, validade e quantidade do cupom.' });
    await connection.beginTransaction();
    const [pointRows] = await connection.execute<RowDataPacket[]>(
      'SELECT capacidade_total, capacidade_restante FROM ponto_coleta WHERE cnpj = ? FOR UPDATE',
      [user.sub],
    );
    if (!pointRows[0]) {
      await connection.rollback();
      return res.status(404).json({ message: 'Ecoponto não encontrado.' });
    }
    const used = Number(pointRows[0].capacidade_total) - Number(pointRows[0].capacidade_restante);
    if (capacity < used) {
      await connection.rollback();
      return res.status(400).json({ message: `A capacidade não pode ser menor que o volume atual (${used} kg).` });
    }
    const open = `${openHour}:${openMinute}`;
    const close = `${closeHour}:${closeMinute}`;
    await connection.execute(
      'UPDATE ponto_coleta SET capacidade_total = ?, capacidade_restante = ? WHERE cnpj = ?',
      [capacity, capacity - used, user.sub],
    );
    await connection.execute('UPDATE ponto_coleta SET hora_abre = ?, hora_fecha = ? WHERE cnpj = ?', [open, close, user.sub]);
    await connection.execute('UPDATE ponto_material SET aceito = 0 WHERE fk_pontoColeta_cnpj = ?', [user.sub]);
    for (const material of [...items.map((x: string) => ({ name: x, accepted: 1 })), ...restricted.map((x: string) => ({ name: x, accepted: 0 }))]) {
      const name = String(material.name).trim().slice(0, 100);
      if (name) await connection.execute(
        `INSERT INTO ponto_material (fk_pontoColeta_cnpj, material, aceito) VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE aceito = VALUES(aceito)`,
        [user.sub, name, material.accepted],
      );
    }
    if (offer && Number(offer.discount) > 0 && Number(offer.quantity) > 0) {
      await connection.execute(
        `INSERT INTO ponto_oferta (fk_pontoColeta_cnpj, desconto, categoria, codigo, validade_dias, quantidade, ativo)
         VALUES (?, ?, ?, ?, ?, ?, 1)
         ON DUPLICATE KEY UPDATE desconto = VALUES(desconto), categoria = VALUES(categoria), codigo = VALUES(codigo),
         validade_dias = VALUES(validade_dias), quantidade = VALUES(quantidade), ativo = 1`,
        [user.sub, Number(offer.discount), String(offer.category || 'Compras em geral').slice(0, 100), String(offer.code).toUpperCase().slice(0, 12), Number(offer.validityDays) || 30, Number(offer.quantity)],
      );
    } else {
      await connection.execute('UPDATE ponto_oferta SET ativo = 0 WHERE fk_pontoColeta_cnpj = ?', [user.sub]);
    }
    await connection.commit();
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT p.*, a.id AS app_id, c.latitude, c.longitude
       FROM ponto_coleta p JOIN ponto_app a ON a.fk_pontoColeta_cnpj = p.cnpj
       LEFT JOIN ponto_coordenada c ON c.fk_pontoColeta_cnpj = p.cnpj WHERE p.cnpj = ? LIMIT 1`,
      [user.sub],
    );
    return res.status(200).json({ message: 'Configurações salvas.', point: await serializePoint(rows[0]) });
  } catch (error) {
    await connection.rollback();
    console.error('Erro ao salvar ecoponto:', error);
    return res.status(500).json({ message: 'Não foi possível salvar as configurações.' });
  } finally {
    connection.release();
  }
};

export const createDisposal = async (req: Request, res: Response) => {
  try {
    const user = requireRole(req, res, ['client']);
    if (!user) return;
    const pointId = Number(req.body.pointId);
    const items = Array.isArray(req.body.items) ? req.body.items.map(String) : [];
    if (!Number.isInteger(pointId) || !items.length) return res.status(400).json({ message: 'Selecione um ecoponto e ao menos um equipamento.' });
    let weight = 0;
    for (const label of items) weight += EQUIPMENT[label]?.kg || 0;
    weight = Math.round(weight * 10) / 10;
    if (weight <= 0) return res.status(400).json({ message: 'Os equipamentos selecionados são inválidos.' });
    const point = await pointById(pointId);
    if (!point) return res.status(404).json({ message: 'Ecoponto não encontrado.' });
    if (isPointOpen(point) === false) {
      return res.status(409).json({ message: `Este ecoponto está fechado. Horário de funcionamento: ${hours(point)}.` });
    }
    const [materialRows] = await pool.execute<RowDataPacket[]>(
      'SELECT material, aceito FROM ponto_material WHERE fk_pontoColeta_cnpj = ?',
      [point.cnpj],
    );
    const accepted = materialRows.filter((m) => Number(m.aceito) === 1).map((m) => String(m.material).toLowerCase());
    const restricted = materialRows.filter((m) => Number(m.aceito) === 0).map((m) => String(m.material).toLowerCase());
    const acceptsAll = accepted.some((m) => m.includes('todos'));
    const allowed = items.every((label: string) => {
      const keywords = EQUIPMENT[label]?.keywords || [];
      const rejected = restricted.some((m) => keywords.some((k) => m.includes(k)));
      const included = acceptsAll || accepted.some((m) => keywords.some((k) => m.includes(k)));
      return !rejected && included;
    });
    if (!allowed) return res.status(400).json({ message: 'Este ecoponto não aceita um ou mais equipamentos selecionados.' });
    const remaining = Number(point.capacidade_restante || 0);
    if (weight > remaining) return res.status(409).json({ message: 'Este ecoponto não possui capacidade suficiente.' });
    const token = randomBytes(32).toString('hex');
    const altCode = String(randomInt(100000, 1000000));
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await pool.execute(
      `INSERT INTO descarte_solicitacao (token, codigo_alternativo, fk_cliente_id, fk_pontoColeta_cnpj, itens, peso_estimado, expira_em)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [token, altCode, Number(user.sub), point.cnpj, JSON.stringify(items), weight, expiresAt],
    );
    return res.status(201).json({ token, altCode, expiresAt: expiresAt.getTime() });
  } catch (error) {
    console.error('Erro ao gerar QR Code:', error);
    return res.status(500).json({ message: 'Não foi possível gerar o código.' });
  }
};

export const validateDisposal = async (req: Request, res: Response) => {
  const connection = await pool.getConnection();
  try {
    const user = requireRole(req, res, ['partner']);
    if (!user) return;
    const token = String(req.body.token || '').trim();
    if (!token) return res.status(400).json({ ok: false, message: 'Informe o código.' });
    await connection.beginTransaction();
    const [rows] = await connection.execute<RowDataPacket[]>(
      `SELECT s.*, p.capacidade_total, p.capacidade_restante
       FROM descarte_solicitacao s
       JOIN ponto_coleta p ON p.cnpj = s.fk_pontoColeta_cnpj
       WHERE (s.token = ? OR s.codigo_alternativo = ?) AND s.fk_pontoColeta_cnpj = ?
       LIMIT 1 FOR UPDATE`,
      [token, token, user.sub],
    );
    const disposal = rows[0];
    if (!disposal) {
      await connection.rollback();
      return res.status(404).json({ ok: false, message: 'QR Code inválido para este ecoponto.' });
    }
    if (disposal.status === 'Validado') {
      await connection.rollback();
      return res.status(200).json({ ok: true, message: 'Descarte já confirmado.' });
    }
    if (disposal.status !== 'Pendente' || new Date(disposal.expira_em).getTime() < Date.now()) {
      await connection.execute("UPDATE descarte_solicitacao SET status = 'Expirado' WHERE id = ?", [disposal.id]);
      await connection.commit();
      return res.status(410).json({ ok: false, message: 'QR Code expirado ou cancelado.' });
    }
    const weight = Number(disposal.peso_estimado);
    const remaining = Number(disposal.capacidade_restante);
    if (weight > remaining) {
      await connection.rollback();
      return res.status(409).json({ ok: false, message: 'O ecoponto não possui capacidade suficiente.' });
    }
    const items = JSON.parse(String(disposal.itens)) as string[];
    const byMaterial: Record<MaterialName, number> = {
      'Pilhas/Baterias': 0, 'Telas/Monitores': 0, 'Cabos/Fios': 0, 'Pequenos Eletrônicos': 0,
    };
    items.forEach((label) => {
      const eq = EQUIPMENT[label];
      if (eq) byMaterial[eq.material] += eq.kg;
    });
    await connection.execute(
      'UPDATE ponto_coleta SET capacidade_restante = capacidade_restante - ? WHERE cnpj = ?',
      [weight, user.sub],
    );
    await connection.execute(
      'INSERT INTO descarte_registro (fk_cliente_id, fk_pontoColeta_cnpj, peso, itens) VALUES (?, ?, ?, ?)',
      [disposal.fk_cliente_id, user.sub, weight, JSON.stringify(items)],
    );
    await connection.execute(
      "UPDATE descarte_solicitacao SET status = 'Validado', validado_em = NOW() WHERE id = ?",
      [disposal.id],
    );
    for (const material of MATERIALS) {
      await connection.execute(
        `INSERT INTO ponto_material_total (fk_pontoColeta_cnpj, material, peso_kg)
         VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE peso_kg = peso_kg + VALUES(peso_kg)`,
        [user.sub, material, byMaterial[material]],
      );
    }
    const [offerRows] = await connection.execute<RowDataPacket[]>(
      'SELECT * FROM ponto_oferta WHERE fk_pontoColeta_cnpj = ? AND ativo = 1 LIMIT 1',
      [user.sub],
    );
    const offer = offerRows[0];
    if (offer) {
      const [issued] = await connection.execute<RowDataPacket[]>(
        'SELECT COUNT(*) AS total FROM cupom_app WHERE fk_pontoColeta_cnpj = ?',
        [user.sub],
      );
      if (Number(issued[0].total) < Number(offer.quantidade)) {
        const code = String(offer.codigo).toUpperCase().slice(0, 7) + String(randomInt(100, 1000));
        await connection.execute(
          `INSERT INTO cupom_app (fk_cliente_id, fk_pontoColeta_cnpj, desconto, categoria, codigo, validade)
           VALUES (?, ?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL ? DAY))`,
          [disposal.fk_cliente_id, user.sub, offer.desconto, offer.categoria, code, offer.validade_dias],
        );
      }
    }
    await connection.commit();
    return res.status(200).json({ ok: true, message: 'Descarte validado e registrado com sucesso.' });
  } catch (error) {
    await connection.rollback();
    console.error('Erro ao validar QR Code:', error);
    return res.status(500).json({ ok: false, message: 'Não foi possível validar o QR Code.' });
  } finally {
    connection.release();
  }
};

export const confirmDisposal = async (req: Request, res: Response) => {
  try {
    const user = requireRole(req, res, ['client']);
    if (!user) return;
    const token = String(req.body.token || '').trim();
    const [rows] = await pool.execute<RowDataPacket[]>(
      "SELECT id, status, expira_em FROM descarte_solicitacao WHERE token = ? AND fk_cliente_id = ? LIMIT 1",
      [token, Number(user.sub)],
    );
    const row = rows[0];
    if (!row) return res.status(404).json({ ok: false, message: 'Código não encontrado.' });
    if (row.status === 'Validado') return res.status(200).json({ ok: true, pending: false, message: 'Descarte confirmado.' });
    if (new Date(row.expira_em).getTime() < Date.now()) return res.status(410).json({ ok: false, pending: false, message: 'Código expirado.' });
    return res.status(200).json({ ok: false, pending: true, message: 'Aguardando validação do atendente.' });
  } catch (error) {
    console.error('Erro ao consultar descarte:', error);
    return res.status(500).json({ ok: false, message: 'Não foi possível consultar o descarte.' });
  }
};

export const getWallet = async (req: Request, res: Response) => {
  try {
    const user = requireRole(req, res, ['client']);
    if (!user) return;
    const [couponRows] = await pool.execute<RowDataPacket[]>(
      `SELECT c.id, c.fk_pontoColeta_cnpj, p.nome AS store, c.desconto, c.categoria, c.codigo,
              c.validade, c.status, a.id AS pointId
       FROM cupom_app c JOIN ponto_coleta p ON p.cnpj = c.fk_pontoColeta_cnpj
       JOIN ponto_app a ON a.fk_pontoColeta_cnpj = p.cnpj
       WHERE c.fk_cliente_id = ? ORDER BY c.criado_em DESC`,
      [Number(user.sub)],
    );
    const coupons = couponRows.map((c, index) => {
      const expiresAt = new Date(c.validade).getTime();
      const expires = Math.max(0, Math.ceil((expiresAt - Date.now()) / DAY));
      const colors = PALETTE[index % PALETTE.length];
      return {
        id: Number(c.id),
        pointId: Number(c.pointId),
        store: c.store,
        discount: `${c.desconto}% OFF`,
        category: c.categoria,
        expires,
        expiresAt,
        code: c.codigo,
        color: colors[0],
        bg: colors[1],
        used: c.status === 'Usado',
        expired: c.status === 'Vencido' || (c.status === 'Válido' && expiresAt < Date.now()),
      };
    });
    const [stats] = await pool.execute<RowDataPacket[]>(
      'SELECT COUNT(*) AS disposals FROM descarte_registro WHERE fk_cliente_id = ?',
      [Number(user.sub)],
    );
    const [usedCoupons] = await pool.execute<RowDataPacket[]>(
      "SELECT COUNT(*) AS total FROM cupom_app WHERE fk_cliente_id = ? AND status = 'Usado'",
      [Number(user.sub)],
    );
    return res.status(200).json({
      coupons,
      disposals: Number(stats[0]?.disposals || 0),
      totalSaved: Number(usedCoupons[0]?.total || 0) * 25,
    });
  } catch (error) {
    console.error('Erro ao carregar carteira:', error);
    return res.status(500).json({ message: 'Não foi possível carregar a carteira.' });
  }
};

export const redeemCoupon = async (req: Request, res: Response) => {
  try {
    const user = requireRole(req, res, ['client']);
    if (!user) return;
    const [result] = await pool.execute<ResultSetHeader>(
      `UPDATE cupom_app SET status = 'Usado', resgatado_em = NOW()
       WHERE id = ? AND fk_cliente_id = ? AND status = 'Válido' AND validade >= NOW()`,
      [Number(req.params.id), Number(user.sub)],
    );
    if (!result.affectedRows) return res.status(409).json({ ok: false, message: 'Cupom indisponível ou já utilizado.' });
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error('Erro ao resgatar cupom:', error);
    return res.status(500).json({ ok: false, message: 'Não foi possível utilizar o cupom.' });
  }
};

export const createPickupAlert = async (req: Request, res: Response) => {
  try {
    const user = requireRole(req, res, ['partner']);
    if (!user) return;
    const [existing] = await pool.execute<RowDataPacket[]>(
      "SELECT id FROM alerta_retirada WHERE fk_pontoColeta_cnpj = ? AND status = 'Pendente' LIMIT 1",
      [user.sub],
    );
    if (existing.length) return res.status(409).json({ ok: false, message: 'Já existe uma solicitação de coleta pendente.' });
    await pool.execute('INSERT INTO alerta_retirada (fk_pontoColeta_cnpj) VALUES (?)', [user.sub]);
    return res.status(201).json({ ok: true });
  } catch (error) {
    console.error('Erro ao criar alerta de retirada:', error);
    return res.status(500).json({ ok: false, message: 'Não foi possível enviar o alerta.' });
  }
};

export const listPickupAlerts = async (req: Request, res: Response) => {
  try {
    const user = requireRole(req, res, ['coop']);
    if (!user) return;
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT a.id, a.criado_em, p.nome AS partner, app.id AS pointId,
              p.capacidade_total, p.capacidade_restante
       FROM alerta_retirada a
       JOIN ponto_coleta p ON p.cnpj = a.fk_pontoColeta_cnpj
       JOIN ponto_app app ON app.fk_pontoColeta_cnpj = p.cnpj
       WHERE a.status = 'Pendente' ORDER BY a.criado_em ASC`,
    );
    return res.status(200).json(rows.map((r) => ({
      id: Number(r.id),
      partner: r.partner,
      pointId: Number(r.pointId),
      fillPercent: Number(r.capacidade_total) > 0
        ? Math.round(((Number(r.capacidade_total) - Number(r.capacidade_restante)) / Number(r.capacidade_total)) * 100)
        : 0,
      createdAt: new Date(r.criado_em).getTime(),
    })));
  } catch (error) {
    console.error('Erro ao listar alertas:', error);
    return res.status(500).json({ message: 'Não foi possível carregar os alertas.' });
  }
};

export const createCollection = async (req: Request, res: Response) => {
  try {
    const user = requireRole(req, res, ['coop']);
    if (!user) return;
    const pointId = Number(req.body.pointId);
    const plate = String(req.body.plate || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const period = req.body.period === 'morning' ? 'morning' : req.body.period === 'afternoon' ? 'afternoon' : null;
    if (!Number.isInteger(pointId) || !/^[A-Z]{3}\d[A-Z0-9]\d{2}$/.test(plate) || !period) {
      return res.status(400).json({ ok: false, message: 'Confira a placa e o período da coleta.' });
    }
    const point = await pointById(pointId);
    if (!point) return res.status(404).json({ ok: false, message: 'Ecoponto não encontrado.' });
    const [activeCollection] = await pool.execute<RowDataPacket[]>(
      "SELECT id FROM retirada_agenda WHERE fk_pontoColeta_cnpj = ? AND status IN ('Agendada', 'Confirmada') LIMIT 1",
      [point.cnpj],
    );
    if (activeCollection.length) return res.status(409).json({ ok: false, message: 'Este ecoponto já possui uma coleta agendada.' });
    const time = period === 'morning' ? '09:00:00' : '14:00:00';
    await pool.execute(
      `INSERT INTO retirada_agenda (validade, data, hora, status, fk_pontoColeta_cnpj, fk_cooperativa_cnpj, placa, periodo)
       VALUES (DATE_ADD(CURDATE(), INTERVAL 7 DAY), CURDATE(), TIMESTAMP(CURDATE(), ?), 'Agendada', ?, ?, ?, ?)`,
      [time, point.cnpj, user.sub, plate, period],
    );
    await pool.execute(
      "UPDATE alerta_retirada SET status = 'Agendado' WHERE fk_pontoColeta_cnpj = ? AND status = 'Pendente'",
      [point.cnpj],
    );
    return res.status(201).json({ ok: true });
  } catch (error) {
    console.error('Erro ao agendar coleta:', error);
    return res.status(500).json({ ok: false, message: 'Não foi possível agendar a coleta.' });
  }
};

export const completeCollection = async (req: Request, res: Response) => {
  const connection = await pool.getConnection();
  try {
    const user = requireRole(req, res, ['coop']);
    if (!user) return;
    const pointId = Number(req.params.pointId);
    const point = await pointById(pointId);
    if (!point) return res.status(404).json({ ok: false, message: 'Ecoponto não encontrado.' });
    await connection.beginTransaction();
    const [agendas] = await connection.execute<RowDataPacket[]>(
      `SELECT id FROM retirada_agenda
       WHERE fk_pontoColeta_cnpj = ? AND fk_cooperativa_cnpj = ? AND status IN ('Agendada', 'Confirmada')
       ORDER BY data DESC, hora DESC LIMIT 1 FOR UPDATE`,
      [point.cnpj, user.sub],
    );
    if (!agendas[0]) {
      await connection.rollback();
      return res.status(404).json({ ok: false, message: 'Não há coleta agendada para este ponto.' });
    }
    await connection.execute("UPDATE retirada_agenda SET status = 'Concluída' WHERE id = ?", [agendas[0].id]);
    await connection.execute('UPDATE ponto_coleta SET capacidade_restante = capacidade_total WHERE cnpj = ?', [point.cnpj]);
    await connection.execute(
      "UPDATE alerta_retirada SET status = 'Concluido' WHERE fk_pontoColeta_cnpj = ? AND status = 'Agendado'",
      [point.cnpj],
    );
    await connection.commit();
    return res.status(200).json({ ok: true });
  } catch (error) {
    await connection.rollback();
    console.error('Erro ao concluir coleta:', error);
    return res.status(500).json({ ok: false, message: 'Não foi possível concluir a coleta.' });
  } finally {
    connection.release();
  }
};
