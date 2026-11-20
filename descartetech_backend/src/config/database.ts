import 'dotenv/config';
import mysql from 'mysql2/promise';

const databaseName = process.env.DB_NAME || 'descartetech';

export const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: databaseName,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

export async function verifyDatabaseConnection(): Promise<void> {
  const connection = await pool.getConnection();
  try {
    await connection.query('SELECT 1');
    console.log(`MySQL conectado: ${databaseName}`);
  } finally {
    connection.release();
  }
}
