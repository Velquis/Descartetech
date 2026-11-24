import { Request, Response } from 'express';
import { createHash, randomBytes } from 'crypto';
import bcrypt from 'bcryptjs';
import { RowDataPacket } from 'mysql2';
import { pool } from '../config/database';

type Role = 'client' | 'coop' | 'partner';

const ROLE_TABLE: Record<Role, { table: string; idColumn: string }> = {
  client: { table: 'cliente', idColumn: 'id' },
  coop: { table: 'cooperativa', idColumn: 'cnpj' },
  partner: { table: 'ponto_coleta', idColumn: 'cnpj' },
};

function isRole(value: unknown): value is Role {
  return value === 'client' || value === 'coop' || value === 'partner';
}

function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

function resetLink(token: string, role: Role, email: string) {
  const expoGoBase = process.env.EXPO_GO_URL?.trim().replace(/\/+$/, '');

  if (!expoGoBase || !/^exp:\/\//i.test(expoGoBase)) {
    throw new Error('Configure EXPO_GO_URL no .env do backend com o endereço exp:// do Expo Go.');
  }

  const params = new URLSearchParams({ token, role, email });
  return `${expoGoBase}/reset-password?${params.toString()}`;
}

async function sendResetEmail(email: string, link: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;

  if (!apiKey || !from) {
    throw new Error('Configure RESEND_API_KEY e EMAIL_FROM no arquivo .env do backend.');
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [email],
      subject: 'Redefinição de senha — DescarteTech',
      html: `
        <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#263238">
          <h2 style="color:#388e3c">Redefinir sua senha</h2>
          <p>Recebemos uma solicitação para alterar a senha da sua conta DescarteTech.</p>
          <p><a href="${link}" style="display:inline-block;padding:12px 18px;background:#388e3c;color:#fff;text-decoration:none;border-radius:8px">Criar nova senha</a></p>
          <p>Este link expira em 15 minutos e só pode ser utilizado uma vez.</p>
          <p>Se você não solicitou a alteração, ignore este e-mail.</p>
        </div>
      `,
    }),
  });

  if (!response.ok) {
    const detail = await response.text();
    console.error('Falha no envio do e-mail de redefinição:', response.status, detail);
    throw new Error('O serviço de e-mail não conseguiu enviar a mensagem.');
  }
}

export const requestPasswordReset = async (req: Request, res: Response) => {
  try {
    const { email: rawEmail, role } = req.body as { email?: string; role?: Role };

    if (!rawEmail || !isRole(role)) {
      return res.status(400).json({ message: 'Informe um e-mail válido e o tipo de conta.' });
    }

    const email = String(rawEmail).trim().toLowerCase();
    if (!/^\\S+@\\S+\\.\\S+$/.test(email)) {
      return res.status(400).json({ message: 'Informe um e-mail válido.' });
    }

    // A resposta é igual para contas existentes e inexistentes, evitando enumeração de e-mails.
    const config = ROLE_TABLE[role];
    const [accounts] = await pool.execute<RowDataPacket[]>(
      `SELECT ${config.idColumn} AS id FROM ${config.table} WHERE email = ? LIMIT 1`,
      [email],
    );

    if (accounts.length === 0) {
      return res.status(200).json({
        message: 'Se este e-mail estiver cadastrado, você receberá um link para redefinir a senha.',
      });
    }

    const accountId = String(accounts[0].id);
    const token = randomBytes(32).toString('hex');
    const tokenHash = hashToken(token);
    await pool.execute(
      'DELETE FROM password_reset_tokens WHERE role = ? AND account_id = ?',
      [role, accountId],
    );
    await pool.execute(
      'INSERT INTO password_reset_tokens (token_hash, role, account_id, expires_at) VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL 15 MINUTE))',
      [tokenHash, role, accountId],
    );

    try {
      await sendResetEmail(email, resetLink(token, role, email));
    } catch (emailError) {
      await pool.execute('DELETE FROM password_reset_tokens WHERE token_hash = ?', [tokenHash]);
      throw emailError;
    }

    return res.status(200).json({
      message: 'Se este e-mail estiver cadastrado, você receberá um link para redefinir a senha.',
    });
  } catch (error) {
    console.error('Erro ao solicitar redefinição de senha:', error);
    return res.status(500).json({ message: 'Não foi possível enviar o e-mail de recuperação. Confira a configuração do serviço de e-mail.' });
  }
};

export const resetPassword = async (req: Request, res: Response) => {
  const { token, role, password } = req.body as {
    token?: string;
    role?: Role;
    password?: string;
  };

  if (!token || !isRole(role) || typeof password !== 'string') {
    return res.status(400).json({ message: 'Link de recuperação inválido.' });
  }

  if (password.length < 8 || !/[A-Z]/.test(password) || !/\\d/.test(password)) {
    return res.status(400).json({
      message: 'A senha deve ter no mínimo 8 caracteres, uma letra maiúscula e um número.',
    });
  }

  const config = ROLE_TABLE[role];
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [tokens] = await connection.execute<RowDataPacket[]>(
      'SELECT account_id FROM password_reset_tokens WHERE token_hash = ? AND role = ? AND expires_at > NOW() FOR UPDATE',
      [hashToken(token), role],
    );

    if (tokens.length === 0) {
      await connection.rollback();
      return res.status(400).json({ message: 'Este link é inválido ou expirou. Solicite uma nova recuperação.' });
    }

    const accountId = String(tokens[0].account_id);
    const passwordHash = await bcrypt.hash(password, 10);

    await connection.execute(
      `UPDATE ${config.table} SET senha = ? WHERE ${config.idColumn} = ?`,
      [passwordHash, accountId],
    );
    await connection.execute(
      'DELETE FROM password_reset_tokens WHERE role = ? AND account_id = ?',
      [role, accountId],
    );

    await connection.commit();
    return res.status(200).json({ message: 'Senha redefinida com sucesso.' });
  } catch (error) {
    await connection.rollback();
    console.error('Erro ao redefinir senha:', error);
    return res.status(500).json({ message: 'Não foi possível redefinir a senha. Tente novamente.' });
  } finally {
    connection.release();
  }
};
