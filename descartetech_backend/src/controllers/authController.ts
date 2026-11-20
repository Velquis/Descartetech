import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { pool } from '../config/database';

type Role = 'client' | 'coop' | 'partner';

const ROLE_TABLE: Record<Role, { table: string; idColumn: string }> = {
  client: { table: 'cliente', idColumn: 'id' },
  coop: { table: 'cooperativa', idColumn: 'cnpj' },
  partner: { table: 'ponto_coleta', idColumn: 'cnpj' },
};

const JWT_SECRET = process.env.JWT_SECRET;



export const register = async (req: Request, res: Response) => {
  try {
    const { fullName, email, password, role, cnpj } = req.body as {
      fullName?: string;
      email?: string;
      password?: string;
      role?: Role;
      cnpj?: string;
    };

    if (!fullName || !email || !password || !role) {
      return res.status(400).json({
        message: 'Informe nome, e-mail, senha e tipo de conta.',
      });
    }

    if (!Object.prototype.hasOwnProperty.call(ROLE_TABLE, role)) {
      return res.status(400).json({
        message: 'Tipo de conta inválido.',
      });
    }

    const nomeNormalizado = String(fullName).trim();
    const emailNormalizado = String(email).trim().toLowerCase();
    const senha = String(password);
    const cnpjNormalizado = String(cnpj || '').replace(/\D/g, '');

    if (nomeNormalizado.length < 3) {
      return res.status(400).json({
        message: 'Informe um nome válido.',
      });
    }

    if (senha.length < 8) {
      return res.status(400).json({
        message: 'A senha deve ter no mínimo 8 caracteres.',
      });
    }

    if (role !== 'client' && cnpjNormalizado.length !== 14) {
      return res.status(400).json({
        message: 'O CNPJ deve ter 14 dígitos.',
      });
    }

    if (!JWT_SECRET) {
      return res.status(500).json({
        message: 'Configuração de autenticação incompleta.',
      });
    }

    const config = ROLE_TABLE[role];

    let existingQuery =
      `SELECT ${config.idColumn} AS id FROM ${config.table} WHERE email = ?`;

    const existingParams: string[] = [emailNormalizado];

    if (role !== 'client') {
      existingQuery += ' OR cnpj = ?';
      existingParams.push(cnpjNormalizado);
    }

    existingQuery += ' LIMIT 1';

    const [existing] = await pool.execute<RowDataPacket[]>(
      existingQuery,
      existingParams,
    );

    if (existing.length > 0) {
      return res.status(409).json({
        message: 'E-mail ou CNPJ já cadastrado.',
      });
    }

    const senhaHash = await bcrypt.hash(senha, 10);

    let accountId: string | number;

    if (role === 'client') {
      const [result] = await pool.execute<ResultSetHeader>(
        `INSERT INTO cliente (nome, email, senha)
         VALUES (?, ?, ?)`,
        [nomeNormalizado, emailNormalizado, senhaHash],
      );

      accountId = result.insertId;
    } else {
      await pool.execute<ResultSetHeader>(
        `INSERT INTO ${config.table} (cnpj, nome, email, senha)
         VALUES (?, ?, ?, ?)`,
        [
          cnpjNormalizado,
          nomeNormalizado,
          emailNormalizado,
          senhaHash,
        ],
      );

      accountId = cnpjNormalizado;
    }

    const user = {
      id: accountId,
      fullName: nomeNormalizado,
      email: emailNormalizado,
      role,
    };

    const token = jwt.sign(
      {
        sub: String(accountId),
        email: emailNormalizado,
        role,
      },
      JWT_SECRET,
      { expiresIn: '1d' },
    );

    return res.status(201).json({
      message: 'Cadastro realizado com sucesso.',
      user,
      token,
    });
  } catch (error) {
    console.error('Erro no cadastro:', error);

    return res.status(500).json({
      message: 'Não foi possível realizar o cadastro.',
    });
  }
};


export const login = async (req: Request, res: Response) => {
  try {
    const { email, password, role } = req.body as {
      email?: string;
      password?: string;
      role?: Role;
    };

    if (!email || !password || !role) {
      return res.status(400).json({ message: 'Informe e-mail, senha e tipo de conta.' });
    }

    if (!Object.prototype.hasOwnProperty.call(ROLE_TABLE, role)) {
      return res.status(400).json({ message: 'Tipo de conta inválido.' });
    }

    if (!JWT_SECRET) {
      console.error('JWT_SECRET não foi configurado no arquivo .env.');
      return res.status(500).json({ message: 'Configuração de autenticação incompleta no servidor.' });
    }

    const config = ROLE_TABLE[role];
    const photoColumn = role === 'client' ? ', foto_url' : '';
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT ${config.idColumn} AS id, nome AS fullName, email, senha${photoColumn}
      FROM ${config.table}
      WHERE email = ?
      LIMIT 1`,
      [email.trim().toLowerCase()],
    );

    const account = rows[0];
    if (!account) {
      return res.status(401).json({ message: 'E-mail ou senha inválidos.' });
    }

    const passwordMatches = await bcrypt.compare(password, account.senha);
    if (!passwordMatches) {
      return res.status(401).json({ message: 'E-mail ou senha inválidos.' });
    }

   const user = {
  id: account.id,
  fullName: account.fullName,
  email: account.email,
  role,
  photoUri: account.foto_url
    ? `${req.protocol}://${req.get('host')}${account.foto_url}`
    : undefined,
};
    const token = jwt.sign(
      { sub: String(account.id), email: account.email, role },
      JWT_SECRET,
      { expiresIn: '1d' },
    );

    return res.status(200).json({ message: 'Login realizado com sucesso.', user, token });
  } catch (error) {
    console.error('Erro no login:', error);
    return res.status(500).json({ message: 'Não foi possível realizar o login. Verifique a conexão com o banco de dados.' });
  }
};
