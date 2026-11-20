import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/authRoutes';
import meRoutes from './routes/meRoutes';
import pontosRoutes from './routes/pontosRoutes';
import descartesRoutes from './routes/descartesRoutes';
import operationalRoutes from './routes/operationalRoutes';
import { errorMiddleware } from './middlewares/errorMiddleware';
import { verifyDatabaseConnection } from './config/database';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('upload'));

app.use('/api/auth', authRoutes);
app.use('/api/me', meRoutes);
app.use('/api/pontos', pontosRoutes);
app.use('/api/descartes', descartesRoutes);
app.use('/api', operationalRoutes);
app.use(errorMiddleware);

const PORT = Number(process.env.PORT || 3000);

app.get('/', (_req, res) => {
  res.json({ mensagem: 'API do Descartetech rodando com sucesso!' });
});

async function startServer() {
  try {
    await verifyDatabaseConnection();
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Servidor rodando na porta ${PORT}`);
    });
  } catch (error) {
    console.error('Não foi possível conectar ao MySQL. Confira o XAMPP e o .env:', error);
    process.exit(1);
  }
}

void startServer();
