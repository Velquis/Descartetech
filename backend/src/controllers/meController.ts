import { Request, Response } from 'express';
import { RowDataPacket } from 'mysql2';
import { pool } from '../config/database';

type Role = 'client' | 'coop' | 'partner';

type AddressInput = {
  cep?: string;
  street?: string;
  number?: string;
  complement?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
};

const ROLE_TABLE: Record<Role, { table: string; idColumn: string }> = {
  client: { table: 'cliente', idColumn: 'id' },
  coop: { table: 'cooperativa', idColumn: 'cnpj' },
  partner: { table: 'ponto_coleta', idColumn: 'cnpj' },
};

function getIdentity(req: Request) {
  const identity = (req as any).usuario;
  const role = identity?.role as Role;
  const config = ROLE_TABLE[role];
  if (!identity?.sub || !config) return null;
  return { id: String(identity.sub), role, config };
}

function normalizeAddress(address?: AddressInput) {
  return {
    cep: String(address?.cep || '').replace(/\D/g, ''),
    street: String(address?.street || '').trim(),
    number: String(address?.number || '').trim(),
    complement: String(address?.complement || '').trim(),
    neighborhood: String(address?.neighborhood || '').trim(),
    city: String(address?.city || '').trim(),
    state: String(address?.state || '').trim().toUpperCase(),
  };
}

function isValidAddress(a: ReturnType<typeof normalizeAddress>) {
  return a.cep.length === 8 && a.street.length >= 3 && a.number.length > 0
    && a.neighborhood.length >= 2 && a.city.length >= 2 && /^[A-Z]{2}$/.test(a.state);
}

function serializeUser(row: RowDataPacket, role: Role, baseUrl: string) {
  return {
    id: row.id,
    fullName: row.fullName,
    email: row.email,
    role,
    phone: row.telefone || undefined,
    address: row.cep ? {
      cep: String(row.cep).trim(),
      street: row.rua || '',
      number: row.numero || '',
      complement: row.complemento || undefined,
      neighborhood: row.bairro || '',
      city: row.cidade || '',
      state: row.uf || '',
    } : undefined,
    photoUri: row.foto_url ? `${baseUrl}${row.foto_url}` : undefined,
  };
}

async function findAccount(id: string, role: Role, table: string, idColumn: string) {
  const photoColumn = role === 'client' ? ', foto_url' : '';
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT ${idColumn} AS id, nome AS fullName, email, telefone, cep, rua, numero, complemento, bairro, cidade, uf${photoColumn}
     FROM ${table}
     WHERE ${idColumn} = ?
     LIMIT 1`,
    [id],
  );
  return rows[0] as RowDataPacket | undefined;
}

export const getMe = async (req: Request, res: Response) => {
  try {
    const identity = getIdentity(req);
    if (!identity) return res.status(401).json({ message: 'Sessão inválida.' });
    const account = await findAccount(identity.id, identity.role, identity.config.table, identity.config.idColumn);
    if (!account) return res.status(404).json({ message: 'Conta não encontrada.' });
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    return res.status(200).json({ user: serializeUser(account, identity.role, baseUrl) });
  } catch (error) {
    console.error('Erro ao carregar perfil:', error);
    return res.status(500).json({ message: 'Não foi possível carregar o perfil.' });
  }
};

export const updateMe = async (req: Request, res: Response) => {
  try {
    const identity = getIdentity(req);
    if (!identity) return res.status(401).json({ message: 'Sessão inválida.' });

    const email = String(req.body.email || '').trim().toLowerCase();
    const phone = String(req.body.phone || '').replace(/\D/g, '');
    const address = normalizeAddress(req.body.address);

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ message: 'Informe um e-mail válido.' });
    }
    if (phone.length !== 10 && phone.length !== 11) {
      return res.status(400).json({ message: 'Informe um telefone válido com DDD.' });
    }
    if (!isValidAddress(address)) {
      return res.status(400).json({ message: 'Confira os campos obrigatórios do endereço.' });
    }

    const [duplicate] = await pool.execute<RowDataPacket[]>(
      `SELECT ${identity.config.idColumn} AS id FROM ${identity.config.table} WHERE email = ? AND ${identity.config.idColumn} <> ? LIMIT 1`,
      [email, identity.id],
    );
    if (duplicate.length) return res.status(409).json({ message: 'Este e-mail já está cadastrado.' });

    await pool.execute(
      `UPDATE ${identity.config.table}
       SET email = ?, telefone = ?, cep = ?, rua = ?, numero = ?, complemento = ?, bairro = ?, cidade = ?, uf = ?
       WHERE ${identity.config.idColumn} = ?`,
      [
        email,
        phone,
        address.cep,
        address.street,
        address.number,
        address.complement || null,
        address.neighborhood,
        address.city,
        address.state,
        identity.id,
      ],
    );

    const account = await findAccount(identity.id, identity.role, identity.config.table, identity.config.idColumn);
    if (!account) return res.status(404).json({ message: 'Conta não encontrada.' });
    const baseUrl = `${req.protocol}://${req.get('host')}`;

    return res.status(200).json({ message: 'Perfil atualizado com sucesso.', user: serializeUser(account, identity.role, baseUrl) });
  } catch (error) {
    console.error('Erro ao atualizar perfil:', error);
    return res.status(500).json({ message: 'Não foi possível atualizar o perfil.' });
  }
};

export const deleteMe = async (req: Request, res: Response) => {
  const connection = await pool.getConnection();
  try {
    const identity = getIdentity(req);
    if (!identity) return res.status(401).json({ message: 'Sessão inválida.' });

    await connection.beginTransaction();

    if (identity.role === 'client') {
      await connection.execute('DELETE FROM descarte_solicitacao WHERE fk_cliente_id = ?', [identity.id]);
      await connection.execute('DELETE FROM descarte_registro WHERE fk_cliente_id = ?', [identity.id]);
      await connection.execute('DELETE FROM cupom_app WHERE fk_cliente_id = ?', [identity.id]);
    } else if (identity.role === 'partner') {
      await connection.execute('DELETE FROM descarte_solicitacao WHERE fk_pontoColeta_cnpj = ?', [identity.id]);
      await connection.execute('DELETE FROM descarte_registro WHERE fk_pontoColeta_cnpj = ?', [identity.id]);
      await connection.execute('DELETE FROM cupom_app WHERE fk_pontoColeta_cnpj = ?', [identity.id]);
      await connection.execute('DELETE FROM alerta_retirada WHERE fk_pontoColeta_cnpj = ?', [identity.id]);
      await connection.execute('DELETE FROM retirada_agenda WHERE fk_pontoColeta_cnpj = ?', [identity.id]);
    } else {
      await connection.execute('DELETE FROM retirada_agenda WHERE fk_cooperativa_cnpj = ?', [identity.id]);
    }

    await connection.execute(
      `DELETE FROM ${identity.config.table} WHERE ${identity.config.idColumn} = ?`,
      [identity.id],
    );

    await connection.commit();
    return res.status(200).json({ ok: true, message: 'Conta excluída com sucesso.' });
  } catch (error) {
    await connection.rollback();
    console.error('Erro ao excluir conta:', error);
    return res.status(500).json({ message: 'Não foi possível excluir a conta e seus dados relacionados.' });
  } finally {
    connection.release();
  }
};
