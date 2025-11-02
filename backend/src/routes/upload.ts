import express from 'express';
import multer from 'multer';
import path from 'path';
import { processExcelFile } from '../services/excelParser';

const router = express.Router();

// Configuración de multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, process.env.UPLOAD_DIR || './uploads');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'bank-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: (parseInt(process.env.MAX_FILE_SIZE_MB || '10')) * 1024 * 1024
  },
  fileFilter: (req, file, cb) => {
    const allowedExtensions = ['.xlsx', '.xls', '.csv'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedExtensions.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten archivos Excel (.xlsx, .xls) o CSV'));
    }
  }
});

router.post('/', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No se proporcionó ningún archivo' });
    }

    console.log('📥 Procesando archivo:', req.file.originalname);

    const result = await processExcelFile(req.file.path);

    res.json({
      message: '🍋 Excel exprimido con éxito',
      summary: result.summary,
      imported: result.imported,
      skipped: result.skipped,
      warnings: result.warnings,
      errors: result.errors
    });
  } catch (error: any) {
    console.error('Error al procesar archivo:', error);
    res.status(500).json({
      error: 'Error al procesar el archivo',
      message: error.message
    });
  }
});

export { router as uploadRouter };
