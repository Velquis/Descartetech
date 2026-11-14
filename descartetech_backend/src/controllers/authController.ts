import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { RowDataPacket } from 'mysql2';
import { pool } from '../config/database';

type Role = 'client' | 'coop' | 'partner';

const ROLE_TABLE: Record<Role, { table: string; idColumn: string }> = {
  client: { table: 'cliente', idColumn: 'cpf' },
  coop: { table: 'cooperativa', idColumn: 'cnpj' },
  partner: { table: 'ponto_coleta', idColumn: 'cnpj' },
};

const JWT_SECRET = process.env.JWT_SECRET;

export const register = async (_req: Request, res: Response) => {
  return res.status(501).json({
    message: 'O cadastro ainda precisa dos dados obrigatórios do banco. Por enquanto, use um usuário previamente inserido no SQL para testar o login.',
  });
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
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT ${config.idColumn} AS id, nome AS fullName, email, senha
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
      fullName: account.fullName,
      email: account.email,
      role,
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
