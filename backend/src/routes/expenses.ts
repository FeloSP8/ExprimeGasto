import express from 'express';
import { PrismaClient } from '@prisma/client';

const router = express.Router();
const prisma = new PrismaClient();

// GET /expenses - Lista paginada de gastos con filtros
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    const skip = (page - 1) * limit;

    // Construir filtros
    const where: any = {};

    // Filtro por tipo: gastos (amount < 0) o ingresos (amount > 0)
    if (req.query.type === 'gastos') {
      where.amount = { lt: 0 };
    } else if (req.query.type === 'ingresos') {
      where.amount = { gt: 0 };
    }

    // Filtro por fuente: pendiente o contabilizado
    if (req.query.source) {
      where.source = req.query.source as string;
    }

    // Filtro por categoría
    if (req.query.categoryId) {
      if (req.query.categoryId === 'null') {
        // Buscar gastos sin categoría
        where.categoryId = null;
      } else {
        where.categoryId = req.query.categoryId as string;
      }
    }

    // Filtro por mes/año
    if (req.query.month || req.query.year) {
      const year = parseInt(req.query.year as string) || new Date().getFullYear();
      const month = req.query.month ? parseInt(req.query.month as string) - 1 : undefined;
      
      if (month !== undefined) {
        const startDate = new Date(year, month, 1);
        const endDate = new Date(year, month + 1, 0, 23, 59, 59, 999);
        where.date = {
          gte: startDate,
          lte: endDate
        };
      } else {
        // Solo año
        const startDate = new Date(year, 0, 1);
        const endDate = new Date(year, 11, 31, 23, 59, 59, 999);
        where.date = {
          gte: startDate,
          lte: endDate
        };
      }
    } else if (req.query.startDate || req.query.endDate) {
      // Rango de fechas personalizado
      if (req.query.startDate) {
        where.date = {
          ...where.date,
          gte: new Date(req.query.startDate as string)
        };
      }
      if (req.query.endDate) {
        where.date = {
          ...where.date,
          lte: new Date(req.query.endDate as string)
        };
      }
    }

    // Filtro por importe mínimo/máximo
    if (req.query.minAmount || req.query.maxAmount) {
      const amountFilter: any = {};
      if (req.query.minAmount) {
        const minAmount = parseFloat(req.query.minAmount as string);
        if (!isNaN(minAmount)) {
          amountFilter.gte = minAmount;
        }
      }
      if (req.query.maxAmount) {
        const maxAmount = parseFloat(req.query.maxAmount as string);
        if (!isNaN(maxAmount)) {
          amountFilter.lte = maxAmount;
        }
      }
      
      // Si ya existe un filtro de amount (por tipo), combinarlo
      if (where.amount && typeof where.amount === 'object') {
        where.amount = { ...where.amount, ...amountFilter };
      } else if (Object.keys(amountFilter).length > 0) {
        where.amount = amountFilter;
      }
    }

    // Filtro por isAdjusted
    if (req.query.isAdjusted !== undefined) {
      where.isAdjusted = req.query.isAdjusted === 'true';
    }

    // Filtro por expenseType
    if (req.query.expenseType && req.query.expenseType !== 'all') {
      where.expenseType = req.query.expenseType as string;
    }

    // Filtro por búsqueda en descripción
    if (req.query.search) {
      where.description = {
        contains: req.query.search as string,
        mode: 'insensitive'
      };
    }

    const [expenses, total] = await Promise.all([
      prisma.expense.findMany({
        where,
        skip,
        take: limit,
        orderBy: { date: 'desc' },
        include: { category: true }
      }),
      prisma.expense.count({ where })
    ]);

    // Normalizar Decimal a números para evitar problemas de serialización
    const normalizedExpenses = expenses.map((expense: any) => ({
      ...expense,
      amount: typeof expense.amount === 'object' && 'toNumber' in expense.amount
        ? expense.amount.toNumber()
        : Number(expense.amount),
      balance: expense.balance && typeof expense.balance === 'object' && 'toNumber' in expense.balance
        ? expense.balance.toNumber()
        : expense.balance ? Number(expense.balance) : null
    }));

    res.json({
      expenses: normalizedExpenses,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error: any) {
    console.error('Error al obtener gastos:', error);
    res.status(500).json({ error: 'Error al obtener gastos' });
  }
});

// POST /expenses - Crear nuevo gasto
router.post('/', async (req, res) => {
  try {
    const expense = await prisma.expense.create({
      data: req.body,
      include: { category: true }
    });

    res.status(201).json(expense);
  } catch (error: any) {
    console.error('Error al crear gasto:', error);
    res.status(500).json({ error: 'Error al crear gasto' });
  }
});

// PATCH /expenses/:id - Actualizar gasto
router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const expense = await prisma.expense.update({
      where: { id },
      data: req.body,
      include: { category: true }
    });

    res.json(expense);
  } catch (error: any) {
    console.error('Error al actualizar gasto:', error);
    res.status(500).json({ error: 'Error al actualizar gasto' });
  }
});

// DELETE /expenses - Eliminar TODOS los gastos (¡CUIDADO!)
// IMPORTANTE: Esta ruta debe ir ANTES de DELETE /:id
router.delete('/', async (req, res) => {
  try {
    const { confirm } = req.query;
    
    if (confirm !== 'true') {
      return res.status(400).json({ 
        error: 'Se requiere confirmación',
        message: 'Para eliminar todos los gastos, añade ?confirm=true a la URL'
      });
    }

    const deletedCount = await prisma.expense.deleteMany({});
    
    console.log(`⚠️ Se eliminaron ${deletedCount.count} gastos de la base de datos`);

    res.json({ 
      message: 'Todos los gastos han sido eliminados',
      deletedCount: deletedCount.count
    });
  } catch (error: any) {
    console.error('Error al eliminar todos los gastos:', error);
    res.status(500).json({ error: 'Error al eliminar gastos' });
  }
});

// DELETE /expenses/:id - Eliminar gasto
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.expense.delete({
      where: { id }
    });

    res.json({ message: 'Gasto eliminado' });
  } catch (error: any) {
    console.error('Error al eliminar gasto:', error);
    res.status(500).json({ error: 'Error al eliminar gasto' });
  }
});

export { router as expensesRouter };
