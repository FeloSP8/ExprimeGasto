import express from 'express';
import { PrismaClient } from '@prisma/client';

const router = express.Router();
const prisma = new PrismaClient();

// Reglas por defecto
const DEFAULT_RULES = [
  { match: '^exp(?!sanbernardino|conde|parkin|ora\\b)[a-z]+', category: 'Supermercado', order: 0 },
  { match: 'mercadona|carrefour|alcampo|bm\\s', category: 'Supermercado', order: 1 },
  { match: 'zara|primark|corte\\s?ingles', category: 'Ropa y complementos', order: 2 },
  { match: 'costco', category: 'Supermercado', order: 3 },
  { match: 'expsanbernardino|expconde|parkin|ora\\b', category: 'Transporte/Parking', order: 4 },
  { match: 'licencia\\s+\\d+', category: 'Taxi', order: 5 },
  { match: 'web\\s?crtm|metro|bus|renfe', category: 'Transporte', order: 6 },
  { match: 'euronet|cajero', category: 'Efectivo', order: 7 },
  { match: 'recib\\s?/comercializadora|endesa|iberdrola|naturgy', category: 'Hogar > Energía', order: 8 },
  { match: 'netflix|spotify|icloud|prime', category: 'Suscripciones', order: 9 },
  { match: 'bizum', category: 'Transferencias p2p', order: 10 },
  { match: 'transfer|transf\\s?/', category: 'Transferencias bancarias', order: 11 }
];

// Inicializar reglas por defecto si no existen
async function initializeDefaultRules() {
  const count = await prisma.categorizationRule.count();
  if (count === 0) {
    console.log('Inicializando reglas de categorización por defecto...');
    await prisma.categorizationRule.createMany({
      data: DEFAULT_RULES
    });
    console.log(`✅ ${DEFAULT_RULES.length} reglas por defecto creadas`);
  }
}

// GET /categorization-rules - Lista todas las reglas
router.get('/', async (req, res) => {
  try {
    await initializeDefaultRules();
    const rules = await prisma.categorizationRule.findMany({
      orderBy: { order: 'asc' }
    });
    res.json(rules);
  } catch (error: any) {
    console.error('Error al obtener reglas:', error);
    res.status(500).json({ error: 'Error al obtener reglas' });
  }
});

// Función para aplicar una regla a gastos existentes
async function applyRuleToExistingExpenses(match: string, categoryName: string) {
  try {
    const regex = new RegExp(match, 'i');
    
    // Obtener o crear la categoría
    const category = await prisma.category.upsert({
      where: { name: categoryName },
      update: {},
      create: { name: categoryName }
    });

    // Obtener todos los gastos (con o sin categoría) en lotes para mejor rendimiento
    const expenses = await prisma.expense.findMany({
      select: {
        id: true,
        description: true,
        categoryId: true
      }
    });

    // Filtrar los gastos que coinciden con la regla
    const matchingExpenseIds = expenses
      .filter(expense => regex.test(expense.description))
      .map(expense => expense.id);

    if (matchingExpenseIds.length === 0) {
      return 0;
    }

    // Actualizar todos los gastos que coinciden en una sola operación
    await prisma.expense.updateMany({
      where: {
        id: { in: matchingExpenseIds }
      },
      data: {
        categoryId: category.id
      }
    });

    return matchingExpenseIds.length;
  } catch (error: any) {
    console.error('Error al aplicar regla a gastos existentes:', error);
    throw error;
  }
}

// POST /categorization-rules - Crear nueva regla
router.post('/', async (req, res) => {
  try {
    const { match, category, order, applyToExisting } = req.body;
    
    if (!match || !category) {
      return res.status(400).json({ error: 'match y category son requeridos' });
    }

    // Validar que la regex sea válida
    let regex: RegExp;
    try {
      regex = new RegExp(match, 'i');
    } catch (regexError) {
      return res.status(400).json({ error: 'Patrón regex inválido' });
    }

    const rule = await prisma.categorizationRule.create({
      data: {
        match,
        category,
        order: order || 0
      }
    });

    // Si se solicita aplicar a gastos existentes
    let updatedExpensesCount = 0;
    if (applyToExisting === true) {
      try {
        updatedExpensesCount = await applyRuleToExistingExpenses(match, category);
        console.log(`✅ Regla aplicada a ${updatedExpensesCount} gastos existentes`);
      } catch (applyError: any) {
        console.error('Error al aplicar regla a gastos existentes:', applyError);
        // No fallar la creación de la regla si falla la aplicación
        // Solo loguear el error
      }
    }

    res.status(201).json({
      ...rule,
      updatedExpensesCount // Incluir cuántos gastos se actualizaron
    });
  } catch (error: any) {
    console.error('Error al crear regla:', error);
    if (error.code === 'P2002') {
      return res.status(400).json({ error: 'Ya existe una regla con ese patrón' });
    }
    res.status(500).json({ error: 'Error al crear regla' });
  }
});

// PATCH /categorization-rules/:id - Actualizar regla
router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { match, category, order } = req.body;

    // Si se actualiza match, validar regex
    if (match) {
      try {
        new RegExp(match, 'i');
      } catch (regexError) {
        return res.status(400).json({ error: 'Patrón regex inválido' });
      }
    }

    const rule = await prisma.categorizationRule.update({
      where: { id },
      data: {
        ...(match && { match }),
        ...(category && { category }),
        ...(order !== undefined && { order })
      }
    });

    res.json(rule);
  } catch (error: any) {
    console.error('Error al actualizar regla:', error);
    res.status(500).json({ error: 'Error al actualizar regla' });
  }
});

// DELETE /categorization-rules/:id - Eliminar regla
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.categorizationRule.delete({
      where: { id }
    });

    res.json({ message: 'Regla eliminada' });
  } catch (error: any) {
    console.error('Error al eliminar regla:', error);
    res.status(500).json({ error: 'Error al eliminar regla' });
  }
});

export { router as categorizationRulesRouter };

