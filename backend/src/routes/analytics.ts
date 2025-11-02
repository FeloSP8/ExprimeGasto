import express from 'express';
import { PrismaClient, Prisma } from '@prisma/client';

const router = express.Router();
const prisma = new PrismaClient();

// Helper para convertir Decimal a number
const toNumber = (value: Prisma.Decimal | null | undefined): number => {
  if (value === null || value === undefined) return 0;
  return typeof value === 'object' && 'toNumber' in value 
    ? (value as any).toNumber() 
    : Number(value);
};

// GET /analytics/summary - Resumen general
router.get('/summary', async (req, res) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfYear = new Date(now.getFullYear(), 0, 1);

    const [
      totalExpenses,
      monthExpenses,
      yearExpenses,
      totalIncome,
      monthIncome,
      yearIncome,
      totalCount
    ] = await Promise.all([
      // Total gastos (negativos, excluyendo ajustados)
      prisma.expense.aggregate({
        where: { amount: { lt: 0 }, isAdjusted: false },
        _sum: { amount: true }
      }),
      // Gastos del mes
      prisma.expense.aggregate({
        where: {
          amount: { lt: 0 },
          date: { gte: startOfMonth },
          isAdjusted: false
        },
        _sum: { amount: true }
      }),
      // Gastos del año
      prisma.expense.aggregate({
        where: {
          amount: { lt: 0 },
          date: { gte: startOfYear },
          isAdjusted: false
        },
        _sum: { amount: true }
      }),
      // Total ingresos (positivos, excluyendo ajustados)
      prisma.expense.aggregate({
        where: { amount: { gt: 0 }, isAdjusted: false },
        _sum: { amount: true }
      }),
      // Ingresos del mes
      prisma.expense.aggregate({
        where: {
          amount: { gt: 0 },
          date: { gte: startOfMonth },
          isAdjusted: false
        },
        _sum: { amount: true }
      }),
      // Ingresos del año
      prisma.expense.aggregate({
        where: {
          amount: { gt: 0 },
          date: { gte: startOfYear },
          isAdjusted: false
        },
        _sum: { amount: true }
      }),
      // Total registros
      prisma.expense.count()
    ]);

    const totalExp = toNumber(totalExpenses._sum.amount) || 0;
    const monthExp = toNumber(monthExpenses._sum.amount) || 0;
    const yearExp = toNumber(yearExpenses._sum.amount) || 0;
    const totalInc = toNumber(totalIncome._sum.amount) || 0;
    const monthInc = toNumber(monthIncome._sum.amount) || 0;
    const yearInc = toNumber(yearIncome._sum.amount) || 0;

    res.json({
      totalExpenses: Math.abs(isNaN(totalExp) ? 0 : totalExp),
      monthExpenses: Math.abs(isNaN(monthExp) ? 0 : monthExp),
      yearExpenses: Math.abs(isNaN(yearExp) ? 0 : yearExp),
      totalIncome: isNaN(totalInc) ? 0 : totalInc,
      monthIncome: isNaN(monthInc) ? 0 : monthInc,
      yearIncome: isNaN(yearInc) ? 0 : yearInc,
      totalCount: totalCount || 0,
      balance: (isNaN(totalInc) ? 0 : totalInc) - Math.abs(isNaN(totalExp) ? 0 : totalExp),
      monthBalance: (isNaN(monthInc) ? 0 : monthInc) - Math.abs(isNaN(monthExp) ? 0 : monthExp)
    });
  } catch (error: any) {
    console.error('Error al obtener resumen:', error);
    res.status(500).json({ error: 'Error al obtener resumen' });
  }
});

// GET /analytics/by-category - Gastos por categoría
router.get('/by-category', async (req, res) => {
  try {
    const { period = 'all', month, year } = req.query;
    let dateFilter: any = {};

    if (period === 'month' || (month && year)) {
      // Si se especifica mes y año, usar esos valores
      const targetYear = year ? parseInt(year as string) : new Date().getFullYear();
      const targetMonth = month ? parseInt(month as string) - 1 : new Date().getMonth();
      dateFilter = {
        gte: new Date(targetYear, targetMonth, 1),
        lte: new Date(targetYear, targetMonth + 1, 0, 23, 59, 59, 999)
      };
    } else if (period === 'year') {
      const targetYear = year ? parseInt(year as string) : new Date().getFullYear();
      dateFilter = {
        gte: new Date(targetYear, 0, 1),
        lte: new Date(targetYear, 11, 31, 23, 59, 59, 999)
      };
    }

    const expenses = await prisma.expense.findMany({
      where: {
        amount: { lt: 0 },
        isAdjusted: false,
        date: Object.keys(dateFilter).length > 0 ? dateFilter : undefined
      },
      include: { category: true }
    });

    const categoryMap = new Map<string, number>();

    expenses.forEach(expense => {
      const categoryName = expense.category?.name || 'Sin categoría';
      const current = categoryMap.get(categoryName) || 0;
      const amount = toNumber(expense.amount);
      categoryMap.set(categoryName, current + Math.abs(amount));
    });

    const result = Array.from(categoryMap.entries())
      .map(([name, total]) => ({ name, total: Math.round(total * 100) / 100 }))
      .sort((a, b) => b.total - a.total);

    res.json(result);
  } catch (error: any) {
    console.error('Error al obtener gastos por categoría:', error);
    res.status(500).json({ error: 'Error al obtener gastos por categoría' });
  }
});

// GET /analytics/monthly - Evolución mensual
router.get('/monthly', async (req, res) => {
  try {
    const { months = 12 } = req.query;
    const monthsNum = parseInt(months as string);

    const expenses = await prisma.expense.findMany({
      where: {
        date: {
          gte: new Date(new Date().setMonth(new Date().getMonth() - monthsNum))
        },
        isAdjusted: false
      },
      orderBy: { date: 'asc' }
    });

    const monthlyMap = new Map<string, { expenses: number; income: number }>();

    expenses.forEach(expense => {
      const date = new Date(expense.date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const monthName = date.toLocaleDateString('es-ES', { month: 'short', year: 'numeric' });
      
      if (!monthlyMap.has(monthKey)) {
        monthlyMap.set(monthKey, { expenses: 0, income: 0 });
      }

      const monthData = monthlyMap.get(monthKey)!;
      const amount = toNumber(expense.amount);
      if (amount < 0) {
        monthData.expenses += Math.abs(amount);
      } else {
        monthData.income += amount;
      }
    });

    const result = Array.from(monthlyMap.entries())
      .map(([key, data]) => ({
        month: key,
        monthName: new Date(key + '-01').toLocaleDateString('es-ES', { month: 'short', year: 'numeric' }),
        expenses: Math.round(data.expenses * 100) / 100,
        income: Math.round(data.income * 100) / 100,
        balance: Math.round((data.income - data.expenses) * 100) / 100
      }))
      .sort((a, b) => a.month.localeCompare(b.month));

    res.json(result);
  } catch (error: any) {
    console.error('Error al obtener evolución mensual:', error);
    res.status(500).json({ error: 'Error al obtener evolución mensual' });
  }
});

// GET /analytics/top-expenses - Top gastos
router.get('/top-expenses', async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    const limitNum = parseInt(limit as string);

    const expenses = await prisma.expense.findMany({
      where: { amount: { lt: 0 }, isAdjusted: false },
      orderBy: { amount: 'asc' },
      take: limitNum,
      include: { category: true }
    });

    const result = expenses.map(expense => ({
      id: expense.id,
      description: expense.description,
      amount: Math.abs(toNumber(expense.amount)),
      date: expense.date,
      category: expense.category?.name || 'Sin categoría'
    }));

    res.json(result);
  } catch (error: any) {
    console.error('Error al obtener top gastos:', error);
    res.status(500).json({ error: 'Error al obtener top gastos' });
  }
});

export { router as analyticsRouter };

