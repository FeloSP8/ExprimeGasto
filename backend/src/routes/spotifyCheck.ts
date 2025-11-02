import express from 'express';
import { PrismaClient } from '@prisma/client';

const router = express.Router();
const prisma = new PrismaClient();

// Personas que deben pagar Spotify
const SPOTIFY_PAYERS = [
  'RUIZ GUALDA FRANCISCO',
  'ANGEL MARCOS GIL',
  'MARIA ANGELES RUIZ RODE',
  'LOPEZ ALVAREZ NURIA'
];

interface SpotifyPayment {
  month: string;
  monthName: string;
  spotifyCharge: number | null;
  expectedPayment: number | null;
  payments: Array<{
    payer: string;
    amount: number;
    date: string;
    found: boolean;
  }>;
  status: 'ok' | 'missing' | 'no-spotify-charge';
}

// GET /spotify-check - Verificar pagos de Spotify
router.get('/', async (req, res) => {
  try {
    const { months = 12 } = req.query;
    const monthsNum = parseInt(months as string) || 12;

    // Obtener todos los gastos e ingresos
    const expenses = await prisma.expense.findMany({
      orderBy: { date: 'asc' },
      where: {
        date: {
          gte: new Date(Date.now() - monthsNum * 30 * 24 * 60 * 60 * 1000)
        }
      }
    });

    // Función para convertir Decimal a number
    const toNumber = (value: any): number => {
      if (value === null || value === undefined) return 0;
      return typeof value === 'object' && 'toNumber' in value
        ? (value as any).toNumber()
        : Number(value);
    };

    // Agrupar por mes
    const monthlyMap = new Map<string, {
      spotifyCharge: number | null;
      payments: Map<string, Array<{ amount: number; date: Date }>>;
    }>();

    expenses.forEach(expense => {
      const date = new Date(expense.date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const amount = toNumber(expense.amount);

      // Si no existe el mes, inicializarlo
      if (!monthlyMap.has(monthKey)) {
        monthlyMap.set(monthKey, {
          spotifyCharge: null,
          payments: new Map()
        });
      }

      const monthData = monthlyMap.get(monthKey)!;

      // Buscar cobro de Spotify (gasto negativo, descripción contiene spotify)
      if (amount < 0 && expense.description.toLowerCase().includes('spotify')) {
        monthData.spotifyCharge = Math.abs(amount);
      }

      // Buscar pagos de las personas (ingresos positivos entre el 20-22)
      if (amount > 0) {
        const day = date.getDate();
        if (day >= 20 && day <= 22) {
          // Verificar si la descripción contiene algún nombre de pagador
          // Normalizar nombres para comparación flexible
          const descriptionUpper = expense.description.toUpperCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, ''); // Quitar acentos
          
          for (const payer of SPOTIFY_PAYERS) {
            const payerNormalized = payer.toUpperCase()
              .normalize('NFD')
              .replace(/[\u0300-\u036f]/g, ''); // Quitar acentos
            
            // Buscar coincidencias flexibles: nombre completo o partes importantes
            const payerParts = payerNormalized.split(' ').filter(p => p.length > 3); // Partes de más de 3 letras
            
            let matches = false;
            if (descriptionUpper.includes(payerNormalized)) {
              matches = true; // Coincidencia exacta del nombre completo
            } else if (payerParts.length > 0) {
              // Verificar si coinciden al menos 2 partes importantes del nombre
              const matchingParts = payerParts.filter(part => descriptionUpper.includes(part));
              if (matchingParts.length >= 2) {
                matches = true;
              }
            }
            
            if (matches) {
              if (!monthData.payments.has(payer)) {
                monthData.payments.set(payer, []);
              }
              monthData.payments.get(payer)!.push({
                amount: amount,
                date: date
              });
              break; // Solo asignar a un pagador
            }
          }
        }
      }
    });

    // Construir resultado
    const result: SpotifyPayment[] = Array.from(monthlyMap.entries())
      .map(([monthKey, data]) => {
        const [year, month] = monthKey.split('-');
        const date = new Date(parseInt(year), parseInt(month) - 1, 1);
        const monthName = date.toLocaleDateString('es-ES', { 
          month: 'long', 
          year: 'numeric',
          timeZone: 'Europe/Madrid'
        });

        const spotifyCharge = data.spotifyCharge;
        const expectedPayment = spotifyCharge ? spotifyCharge / 6 : null; // Dividir entre 6 personas

        // Verificar pagos de cada persona
        const payments = SPOTIFY_PAYERS.map(payer => {
          const payerPayments = data.payments.get(payer) || [];
          
          // Buscar el pago que cuadre con lo esperado
          let found = false;
          let matchedAmount = 0;
          let matchedDate = '';

          if (expectedPayment) {
            for (const payment of payerPayments) {
              const diff = payment.amount - expectedPayment;
              // Tolerancia: ±1 céntimo a favor nuestro (no notificar si falta 1 céntimo o sobra)
              // Notificar solo si falta más de 1 céntimo
              if (diff >= -0.01 && diff <= 0.01) {
                found = true;
                matchedAmount = payment.amount;
                matchedDate = payment.date.toISOString().split('T')[0];
                break;
              }
            }
          }

          // Si no se encontró un pago que cuadre, usar el primero si existe
          if (!found && payerPayments.length > 0) {
            matchedAmount = payerPayments[0].amount;
            matchedDate = payerPayments[0].date.toISOString().split('T')[0];
          }

          return {
            payer,
            amount: matchedAmount,
            date: matchedDate,
            found
          };
        });

        // Determinar estado del mes
        let status: 'ok' | 'missing' | 'no-spotify-charge';
        if (!spotifyCharge) {
          status = 'no-spotify-charge';
        } else {
          const allPaid = payments.every(p => p.found);
          status = allPaid ? 'ok' : 'missing';
        }

        return {
          month: monthKey,
          monthName,
          spotifyCharge,
          expectedPayment,
          payments,
          status
        };
      })
      .sort((a, b) => a.month.localeCompare(b.month));

    res.json(result);
  } catch (error: any) {
    console.error('Error al verificar pagos de Spotify:', error);
    res.status(500).json({ error: 'Error al verificar pagos de Spotify' });
  }
});

export { router as spotifyCheckRouter };

