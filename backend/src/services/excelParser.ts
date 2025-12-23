import * as XLSX from 'xlsx';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

interface BankRow {
  source: 'pendiente' | 'contabilizado';
  bookingDate: string;
  valueDate?: string;
  description: string;
  amount: number;
  currency: string;
  balance?: number;
  raw?: Record<string, unknown>;
}

interface ProcessResult {
  summary: {
    totalRows: number;
    imported: number;
    skipped: number;
    warnings: number;
    errors: number;
    stoppedAtDuplicate?: boolean;
    duplicateFoundAt?: number;
  };
  imported: BankRow[];
  skipped: Array<{ row: number; reason: string; data: any }>;
  warnings: Array<{ row: number; reason: string; data: any; existing?: any }>;
  errors: Array<{ row: number; error: string; data: any }>;
  duplicate?: { row: number; data: BankRow; existing: any };
}

// Convertir fecha DD/MM/YYYY a ISO YYYY-MM-DD
function parseSpanishDate(dateStr: string): string {
  if (!dateStr || !dateStr.trim()) {
    throw new Error('Fecha vacía');
  }
  
  const parts = dateStr.trim().split('/');
  if (parts.length === 3) {
    const [day, month, year] = parts;
    const dayNum = parseInt(day, 10);
    const monthNum = parseInt(month, 10);
    const yearNum = parseInt(year, 10);
    
    // Validar que sean números válidos
    if (isNaN(dayNum) || isNaN(monthNum) || isNaN(yearNum)) {
      throw new Error(`Fecha inválida: ${dateStr}`);
    }
    
    // Validar rangos básicos
    if (dayNum < 1 || dayNum > 31 || monthNum < 1 || monthNum > 12 || yearNum < 1900 || yearNum > 2100) {
      throw new Error(`Fecha fuera de rango: ${dateStr}`);
    }
    
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  }
  throw new Error(`Formato de fecha inválido: ${dateStr}`);
}

// Normalizar cantidad (manejar comas y espacios)
function parseAmount(value: any): number {
  if (value === null || value === undefined || value === '') {
    return 0;
  }
  
  if (typeof value === 'number') {
    return Math.round(value * 100) / 100;
  }
  
  if (typeof value === 'string') {
    const cleaned = value.trim().replace(/\s/g, '').replace(',', '.');
    const parsed = parseFloat(cleaned);
    if (isNaN(parsed)) {
      return 0;
    }
    return Math.round(parsed * 100) / 100;
  }
  
  return 0;
}

// Categorizar basándose en reglas
async function categorizeDescription(description: string, amount?: number, date?: Date): Promise<string | null> {
  // Regla especial: Salario Empleada Hogar
  // Retiradas de cajero de 900€ cerca del final de mes (días 28-31) o después del día 1
  if (amount !== undefined && date) {
    const dayOfMonth = date.getDate();
    const amountAbs = Math.abs(amount);
    
    // Detectar retiradas de cajero (descripción contiene "euronet" o "cajero")
    const isATMWithdrawal = /euronet|cajero/i.test(description);
    
    // Si es retirada de cajero de aproximadamente 900€ (tolerancia ±10€)
    // y está en días 28-31 o después del día 1
    if (isATMWithdrawal && amountAbs >= 890 && amountAbs <= 910) {
      if (dayOfMonth >= 28 || dayOfMonth <= 3) {
        return 'Salario Empleada Hogar';
      }
    }
  }
  
  // Obtener reglas de la base de datos ordenadas por orden
  const rules = await prisma.categorizationRule.findMany({
    orderBy: { order: 'asc' }
  });

  // Si no hay reglas en BD, usar las reglas por defecto como fallback
  if (rules.length === 0) {
    const defaultRules = [
      { match: '^exp(?!sanbernardino|conde|parkin|ora\\b)[a-z]+', category: 'Supermercado' },
      { match: 'mercadona|carrefour|alcampo|bm\\s', category: 'Supermercado' },
      { match: 'zara|primark|corte\\s?ingles', category: 'Ropa y complementos' },
      { match: 'costco', category: 'Supermercado' },
      { match: 'expsanbernardino|expconde|parkin|ora\\b', category: 'Transporte/Parking' },
      { match: 'licencia\\s+\\d+', category: 'Taxi' },
      { match: 'web\\s?crtm|metro|bus|renfe', category: 'Transporte' },
      { match: 'euronet|cajero', category: 'Efectivo' },
      { match: 'recib\\s?/comercializadora|endesa|iberdrola|naturgy', category: 'Hogar > Energía' },
      { match: 'netflix|spotify|icloud|prime', category: 'Suscripciones' },
      { match: 'bizum', category: 'Transferencias p2p' },
      { match: 'transfer|transf\\s?/', category: 'Transferencias bancarias' }
    ];

    for (const rule of defaultRules) {
      try {
        const regex = new RegExp(rule.match, 'i');
        if (regex.test(description)) {
          return rule.category;
        }
      } catch (e) {
        // Ignorar regex inválidas
      }
    }
    return null;
  }

  // Usar reglas de BD
  for (const rule of rules) {
    try {
      const regex = new RegExp(rule.match, 'i');
      if (regex.test(description)) {
        return rule.category;
      }
    } catch (e) {
      // Ignorar regex inválidas y continuar con la siguiente
      console.warn(`Regex inválida en regla ${rule.id}: ${rule.match}`);
    }
  }

  return null;
}

// Procesar archivo Excel
export async function processExcelFile(filePath: string): Promise<ProcessResult> {
  // Verificar conexión a BD antes de empezar
  try {
    await prisma.$connect();
    console.log('✅ Conexión a BD establecida');
  } catch (dbError: any) {
    console.error('❌ Error conectando a BD:', dbError.message);
    throw new Error(`No se pudo conectar a la base de datos: ${dbError.message}`);
  }

  const workbook = XLSX.readFile(filePath);
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json(sheet, { header: 1 });

  const imported: BankRow[] = [];
  const skipped: Array<{ row: number; reason: string; data: any }> = [];
  const warnings: Array<{ row: number; reason: string; data: any; existing?: any }> = [];
  const errors: Array<{ row: number; error: string; data: any }> = [];

  let currentSection: 'pendiente' | 'contabilizado' | null = null;
  let headers: string[] = [];
  let headerRowFound = false;

  for (let i = 0; i < data.length; i++) {
    const row = data[i] as any[];
    const firstCell = row[0]?.toString().trim() || '';

    // Detectar secciones
    if (firstCell.includes('MOVIMIENTOS PENDIENTES')) {
      currentSection = 'pendiente';
      headerRowFound = false;
      // Buscar la fila de headers (normalmente 2 filas después)
      for (let j = i + 1; j < Math.min(i + 5, data.length); j++) {
        const headerRow = data[j] as any[];
        if (headerRow[0]?.toString().trim().toLowerCase().includes('fecha') && 
            headerRow[1]?.toString().trim().toLowerCase().includes('descripción')) {
          headers = headerRow.map(cell => cell?.toString().trim() || '');
          headerRowFound = true;
          break;
        }
      }
      continue;
    }

    if (firstCell === 'MOVIMIENTOS' || (firstCell.includes('MOVIMIENTOS') && !firstCell.includes('PENDIENTES') && !firstCell.includes('CUENTA'))) {
      currentSection = 'contabilizado';
      headerRowFound = false;
      // Buscar la fila de headers para movimientos contabilizados
      for (let j = i + 1; j < Math.min(i + 10, data.length); j++) {
        const headerRow = data[j] as any[];
        if (headerRow[0]?.toString().trim().toLowerCase().includes('fecha contable') || 
            (headerRow[0]?.toString().trim().toLowerCase().includes('fecha') && 
             headerRow[2]?.toString().trim().toLowerCase().includes('descripción'))) {
          headers = headerRow.map(cell => cell?.toString().trim() || '');
          headerRowFound = true;
          break;
        }
      }
      continue;
    }

    // Saltar filas vacías o de encabezado
    if (!currentSection || !headerRowFound) {
      continue;
    }

    // Saltar filas vacías (todas las celdas vacías o solo espacios)
    const hasData = row.some((cell: any) => cell !== null && cell !== undefined && cell !== '' && String(cell).trim() !== '');
    if (!hasData) {
      continue;
    }

    // Saltar filas que coinciden con headers o tienen formato de header
    if (headers.includes(firstCell) || 
        (firstCell.toLowerCase().includes('fecha') && firstCell.toLowerCase().includes('descripción')) ||
        firstCell.toLowerCase().includes('concepto') ||
        firstCell.toLowerCase().includes('tipo de movimiento') ||
        firstCell.toLowerCase().includes('importe') && firstCell.toLowerCase().includes('desde')) {
      continue;
    }

    try {
      let bankRow: BankRow;

      if (currentSection === 'pendiente') {
        // Mapeo para movimientos pendientes: Fecha (0), Descripción (1), Importe (2), Divisa (3)
        const fecha = row[0]?.toString().trim() || '';
        const descripcion = row[1]?.toString().trim() || '';
        const importe = row[2];
        const divisa = row[3]?.toString().trim() || 'EUR';
        
        // Validar que sea una fila de datos válida
        if (!fecha || !descripcion || fecha === descripcion) {
          continue;
        }

        bankRow = {
          source: 'pendiente',
          bookingDate: parseSpanishDate(fecha),
          description: descripcion,
          amount: parseAmount(importe),
          currency: divisa
        };
      } else {
        // Mapeo para movimientos contabilizados: Fecha contable (0), Fecha valor (1), Descripción (2), Importe (3), Saldo (4), Divisa (5)
        const fechaContable = row[0]?.toString().trim() || '';
        const fechaValor = row[1]?.toString().trim() || '';
        const descripcion = row[2]?.toString().trim() || '';
        const importe = row[3];
        const saldo = row[4];
        const divisa = row[5]?.toString().trim() || 'EUR';
        
        // Validar que sea una fila de datos válida
        if (!fechaContable || !descripcion || fechaContable === descripcion) {
          continue;
        }

        bankRow = {
          source: 'contabilizado',
          bookingDate: parseSpanishDate(fechaContable),
          valueDate: (fechaValor && fechaValor.trim() !== '') ? parseSpanishDate(fechaValor) : undefined,
          description: descripcion,
          amount: parseAmount(importe),
          balance: saldo !== undefined && saldo !== null && saldo !== '' ? parseAmount(saldo) : undefined,
          currency: divisa
        };
      }

      // Validaciones
      if (!bankRow.description) {
        throw new Error('Descripción vacía');
      }

      if (bankRow.currency !== 'EUR') {
        errors.push({
          row: i + 1,
          error: 'Divisa no es EUR',
          data: bankRow
        });
        continue;
      }

      // Detectar duplicados exactos: si encontramos uno, detener la importación
      // Los archivos son incrementales, así que cuando encontramos un duplicado significa
      // que ya hemos llegado a registros que ya estaban importados
      try {
        const expenseDate = new Date(bankRow.bookingDate);
        
        // Normalizar fecha al inicio del día para comparación exacta
        const expenseDateStart = new Date(expenseDate.getFullYear(), expenseDate.getMonth(), expenseDate.getDate());
        const expenseDateEnd = new Date(expenseDate.getFullYear(), expenseDate.getMonth(), expenseDate.getDate(), 23, 59, 59, 999);
        
        // Buscar duplicado EXACTO: misma fecha, misma descripción, mismo importe, misma fuente
        const duplicateExpense = await prisma.expense.findFirst({
          where: {
            date: {
              gte: expenseDateStart,
              lte: expenseDateEnd
            },
            description: bankRow.description,
            amount: bankRow.amount, // Importe exacto (sin tolerancia)
            source: bankRow.source
          }
        });

        // Si encontramos un duplicado exacto, detener la importación
        if (duplicateExpense) {
          console.log(`\n🛑 Duplicado encontrado en fila ${i + 1}. Deteniendo importación...`);
          console.log(`   Registro duplicado: ${bankRow.description} - ${bankRow.amount}€ - ${bankRow.bookingDate}`);
          console.log(`   ✅ Se importaron ${imported.length} registros nuevos antes del duplicado`);
          
          return {
            summary: {
              totalRows: data.length,
              imported: imported.length,
              skipped: skipped.length,
              warnings: warnings.length,
              errors: errors.length,
              stoppedAtDuplicate: true,
              duplicateFoundAt: i + 1
            },
            imported,
            skipped,
            warnings,
            errors,
            duplicate: {
              row: i + 1,
              data: bankRow,
              existing: {
                id: duplicateExpense.id,
                date: duplicateExpense.date,
                description: duplicateExpense.description,
                amount: duplicateExpense.amount,
                source: duplicateExpense.source
              }
            }
          };
        }

        // Advertencia: Buscar registros similares (sospechosos pero no exactos) para información
        // No bloqueamos, solo informamos
        const similarExpense = await prisma.expense.findFirst({
          where: {
            date: {
              gte: new Date(expenseDateStart.getTime() - 24 * 60 * 60 * 1000), // -1 día
              lte: new Date(expenseDateEnd.getTime() + 24 * 60 * 60 * 1000)     // +1 día
            },
            description: bankRow.description,
            amount: {
              gte: bankRow.amount - 0.50, // ±50 céntimos para advertencias
              lte: bankRow.amount + 0.50
            },
            source: bankRow.source
          }
        });

        // Si hay un registro similar, advertir pero seguir importando
        if (similarExpense) {
          warnings.push({
            row: i + 1,
            reason: '⚠️ Registro similar encontrado (revisar si es duplicado)',
            data: bankRow,
            existing: {
              date: similarExpense.date,
              description: similarExpense.description,
              amount: similarExpense.amount
            }
          });
        }

        // No es duplicado, proceder a crear
        const categoryName = await categorizeDescription(bankRow.description, bankRow.amount, expenseDate);
        let categoryId: string | null = null;

        if (categoryName) {
          const category = await prisma.category.upsert({
            where: { name: categoryName },
            update: {},
            create: { name: categoryName }
          });
          categoryId = category.id;
        }

        const expenseData = {
          date: expenseDate,
          valueDate: bankRow.valueDate ? new Date(bankRow.valueDate) : null,
          description: bankRow.description,
          amount: bankRow.amount, // Prisma Decimal acepta number
          currency: bankRow.currency,
          balance: bankRow.balance !== undefined && bankRow.balance !== null ? bankRow.balance : null,
          source: bankRow.source,
          categoryId
        };

        await prisma.expense.create({
          data: expenseData
        });

        // Solo agregar a imported si se guardó exitosamente
        imported.push(bankRow);

        // Log cada 10 registros para no saturar
        if (imported.length % 10 === 0) {
          console.log(`✅ Guardados ${imported.length} registros en BD...`);
        }
      } catch (dbError: any) {
        console.error(`❌ Error BD fila ${i + 1}:`, dbError.message);
        console.error('Datos que fallaron:', JSON.stringify(bankRow, null, 2));
        if (dbError.code) {
          console.error('Código de error:', dbError.code);
        }
        // Agregar el error pero NO agregar a imported
        throw new Error(`Error al guardar en BD: ${dbError.message}`);
      }

    } catch (error: any) {
      errors.push({
        row: i + 1,
        error: error.message,
        data: row
      });
    }
  }

  // Verificar cuántos se guardaron realmente en BD
  let savedCount = 0;
  try {
    savedCount = await prisma.expense.count({
      where: {
        date: {
          gte: new Date(new Date().setDate(new Date().getDate() - 1)) // Últimas 24 horas
        }
      }
    });
  } catch (countError: any) {
    console.warn('⚠️ No se pudo verificar el conteo en BD:', countError.message);
  }

  console.log(`\n📊 Resumen del procesamiento:`);
  console.log(`   Total filas procesadas: ${data.length}`);
  console.log(`   ✅ Registros importados: ${imported.length}`);
  console.log(`   ⚠️  Advertencias (registros similares): ${warnings.length}`);
  console.log(`   ❌ Errores: ${errors.length}`);
  console.log(`   💾 Guardados en BD: ${imported.length}`);
  
  if (warnings.length > 0) {
    console.log(`\n⚠️ ${warnings.length} registros similares encontrados - revisa manualmente si son duplicados`);
  }
  
  if (errors.length > 0) {
    console.log(`\n❌ Algunos registros tuvieron errores y no se guardaron`);
  }
  
  console.log('');

  return {
    summary: {
      totalRows: data.length,
      imported: imported.length,
      skipped: skipped.length,
      warnings: warnings.length,
      errors: errors.length
    },
    imported,
    skipped,
    warnings,
    errors
  };
}
