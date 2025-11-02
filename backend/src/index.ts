import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { uploadRouter } from './routes/upload';
import { expensesRouter } from './routes/expenses';
import { categoriesRouter } from './routes/categories';
import { analyticsRouter } from './routes/analytics';
import { categorizationRulesRouter } from './routes/categorizationRules';
import { aiAnalysisRouter } from './routes/aiAnalysis';
import { spotifyCheckRouter } from './routes/spotifyCheck';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5175;

// Crear directorio de uploads si no existe
const uploadDir = process.env.UPLOAD_DIR || './uploads';
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rutas
app.get('/', (req, res) => {
  res.json({
    message: '🍋 ExprimeGasto API - Exprimiendo tus gastos desde calle Limón',
    version: '1.0.0'
  });
});

app.use('/upload', uploadRouter);
app.use('/expenses', expensesRouter);
app.use('/categories', categoriesRouter);
app.use('/analytics', analyticsRouter);
app.use('/categorization-rules', categorizationRulesRouter);
app.use('/ai-analysis', aiAnalysisRouter);
app.use('/spotify-check', spotifyCheckRouter);

// Error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({
    error: 'Algo salió mal',
    message: err.message
  });
});

app.listen(PORT, () => {
  console.log(`🍋 ExprimeGasto Backend corriendo en http://localhost:${PORT}`);
});
