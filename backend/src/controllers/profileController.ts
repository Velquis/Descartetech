
import { Request, Response } from 'express';
import { pool } from '../config/database';
import { ResultSetHeader } from 'mysql2';
import multer from 'multer';

export const uploadProfilePhoto = async (req: Request, res: Response) => {
  try {
    const usuario = (req as any).usuario;
    const clienteId = Number(usuario?.sub);

    if (usuario?.role !== 'client' || !Number.isInteger(clienteId) || clienteId <= 0) {
      return res.status(403).json({
        message: 'Apenas clientes podem atualizar a foto de perfil.',
      });
    }

    if (!req.file) {
      return res.status(400).json({
        message: 'Nenhuma imagem foi enviada.',
      });
    }

    const fotoUrl = `/uploads/profiles/${req.file.filename}`;

    await pool.execute<ResultSetHeader>(
      'UPDATE cliente SET foto_url = ? WHERE id = ?',
      [fotoUrl, clienteId],
    );

    return res.status(200).json({
      message: 'Foto de perfil atualizada com sucesso.',
      photoUri: fotoUrl,
    });
  } catch (error) {
    console.error('Erro ao atualizar foto:', error);

    return res.status(500).json({
      message: 'Não foi possível atualizar a foto de perfil.',
    });
  }
};
