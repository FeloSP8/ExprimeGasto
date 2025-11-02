import express from 'express';
import { PrismaClient } from '@prisma/client';
import OpenAI from 'openai';

const router = express.Router();
const prisma = new PrismaClient();

// Función para obtener el cliente de OpenAI (inicialización lazy)
function getOpenAIClient(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY no está configurada en las variables de entorno');
  }
  return new OpenAI({
    apiKey: apiKey
  });
}

// POST /ai-analysis - Analizar gastos con ChatGPT
router.post('/', async (req, res) => {
  try {
    // Verificar que la API key esté configurada
    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({ 
        error: 'API key de OpenAI no configurada',
        message: 'Por favor, añade OPENAI_API_KEY al archivo .env'
      });
    }

    const { query } = req.body;

    if (!query || typeof query !== 'string' || !query.trim()) {
      return res.status(400).json({ error: 'La consulta es requerida' });
    }

    // Inicializar cliente solo cuando se necesita
    const openai = getOpenAIClient();

    // Obtener todos los gastos de la base de datos
    const expenses = await prisma.expense.findMany({
      orderBy: { date: 'desc' },
      include: { category: true },
      take: 1000 // Limitar a 1000 para no sobrecargar el contexto
    });

    // Formatear gastos para el JSON
    const formattedExpenses = expenses.map((expense: any) => {
      const amount = typeof expense.amount === 'object' && 'toNumber' in expense.amount
        ? (expense.amount as any).toNumber()
        : Number(expense.amount);
      
      const balance = expense.balance && typeof expense.balance === 'object' && 'toNumber' in expense.balance
        ? (expense.balance as any).toNumber()
        : expense.balance ? Number(expense.balance) : null;
      
      // Determinar tipo de movimiento: ingreso (positivo) o gasto (negativo)
      const movementType = amount > 0 ? 'ingreso' : 'gasto';
      const amountAbs = Math.abs(amount);
      
      return {
        id: expense.id,
        date: expense.date.toISOString().split('T')[0],
        valueDate: expense.valueDate ? expense.valueDate.toISOString().split('T')[0] : null,
        description: expense.description,
        amount: amount, // Mantener signo para análisis
        amountAbs: amountAbs, // Valor absoluto
        movementType: movementType, // 'ingreso' o 'gasto'
        currency: expense.currency || 'EUR',
        method: expense.method || null,
        balance: balance,
        category: expense.category?.name || 'Sin categoría',
        categoryId: expense.categoryId || null,
        source: expense.source, // 'pendiente' o 'contabilizado'
        expenseType: expense.expenseType || null, // 'obligatorio', 'capricho' o null
        notes: expense.notes || null,
        isAdjusted: expense.isAdjusted,
        adjustedById: expense.adjustedById || null,
        createdAt: expense.createdAt.toISOString(),
        updatedAt: expense.updatedAt.toISOString()
      };
    });

    // Crear el prompt para ChatGPT
    const systemPrompt = `Eres un asistente financiero experto que analiza datos de gastos e ingresos personales.

IMPORTANTE: Distingue claramente entre:
- INGRESOS: Movimientos con amount > 0 (movementType: "ingreso"). Son dinero que entra.
- GASTOS: Movimientos con amount < 0 (movementType: "gasto"). Son dinero que sale.

Cada registro tiene:
- amount: Importe con signo (positivo=ingreso, negativo=gasto)
- amountAbs: Valor absoluto del importe
- movementType: "ingreso" o "gasto"
- expenseType: "obligatorio" (gastos recurrentes/inevitables), "capricho" (discrecionales) o null
- category: Categoría asignada
- source: "pendiente" (provisional) o "contabilizado" (definitivo)
- notes: Notas adicionales del usuario
- isAdjusted: Si está anulado/compensado

Analiza los datos proporcionados y responde a la consulta del usuario de manera clara, concisa y útil.
Puedes hacer análisis estadísticos, identificar patrones, dar recomendaciones y responder preguntas específicas sobre los gastos e ingresos.
Responde siempre en español y usa formato markdown cuando sea apropiado para mejorar la legibilidad.
NUNCA confundas ingresos con gastos. Los ingresos aumentan el balance, los gastos lo disminuyen.`;

    const userPrompt = `Consulta del usuario: ${query.trim()}

Datos de movimientos (gastos e ingresos) en formato JSON:
${JSON.stringify(formattedExpenses, null, 2)}

IMPORTANTE:
- Los registros con amount positivo son INGRESOS (dinero que entra)
- Los registros con amount negativo son GASTOS (dinero que sale)
- El campo movementType indica claramente si es "ingreso" o "gasto"
- expenseType puede ser "obligatorio" (recurrentes/inevitables), "capricho" (discrecionales) o null

Por favor, analiza estos datos y responde a la consulta del usuario, distinguiendo claramente entre ingresos y gastos.`;

    // Llamar a la API de OpenAI
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini', // Modelo más económico pero capaz
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.7,
      max_tokens: 2000
    });

    const analysis = completion.choices[0]?.message?.content || 'No se pudo generar el análisis';

    res.json({
      analysis,
      expensesCount: formattedExpenses.length,
      model: 'gpt-4o-mini'
    });

  } catch (error: any) {
    console.error('Error en análisis de IA:', error);
    
    if (error.status === 401) {
      return res.status(401).json({ error: 'API key de OpenAI inválida o no configurada' });
    }
    
    if (error.status === 429) {
      return res.status(429).json({ error: 'Límite de rate de OpenAI alcanzado. Intenta más tarde.' });
    }

    res.status(500).json({ 
      error: 'Error al analizar con IA',
      message: error.message 
    });
  }
});

export { router as aiAnalysisRouter };

