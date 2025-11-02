import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🍋 Sembrando categorías iniciales...');

  const categories = [
    { name: 'Supermercado', icon: '🛒', color: '#10b981' },
    { name: 'Ropa y complementos', icon: '👕', color: '#8b5cf6' },
    { name: 'Transporte/Parking', icon: '🚗', color: '#f59e0b' },
    { name: 'Transporte', icon: '🚇', color: '#3b82f6' },
    { name: 'Efectivo', icon: '💵', color: '#14b8a6' },
    { name: 'Hogar > Energía', icon: '⚡', color: '#ef4444' },
    { name: 'Suscripciones', icon: '📱', color: '#ec4899' },
    { name: 'Transferencias p2p', icon: '💸', color: '#6366f1' },
    { name: 'Transferencias bancarias', icon: '🏦', color: '#06b6d4' },
    { name: 'Restaurantes', icon: '🍽️', color: '#f97316' },
    { name: 'Ocio', icon: '🎬', color: '#a855f7' },
    { name: 'Salud', icon: '💊', color: '#22c55e' },
    { name: 'Salario Empleada Hogar', icon: '👷', color: '#f59e0b' },
    { name: 'Sin categorizar', icon: '❓', color: '#6b7280' }
  ];

  for (const category of categories) {
    await prisma.category.upsert({
      where: { name: category.name },
      update: {
        // Actualizar icono y color si no existen o si están vacíos
        icon: category.icon,
        color: category.color
      },
      create: category
    });
  }

  // Actualizar categorías existentes que no tienen icono o color
  const allCategories = await prisma.category.findMany();
  for (const dbCategory of allCategories) {
    const defaultCategory = categories.find(c => c.name === dbCategory.name);
    if (defaultCategory && (!dbCategory.icon || !dbCategory.color)) {
      await prisma.category.update({
        where: { id: dbCategory.id },
        data: {
          icon: dbCategory.icon || defaultCategory.icon,
          color: dbCategory.color || defaultCategory.color
        }
      });
      console.log(`✅ Actualizada categoría: ${dbCategory.name}`);
    } else if (!defaultCategory && (!dbCategory.icon || !dbCategory.color)) {
      // Para categorías que no están en la lista por defecto, usar valores genéricos
      await prisma.category.update({
        where: { id: dbCategory.id },
        data: {
          icon: dbCategory.icon || '📁',
          color: dbCategory.color || '#6b7280'
        }
      });
      console.log(`✅ Actualizada categoría genérica: ${dbCategory.name}`);
    }
  }

  console.log('✅ Categorías creadas correctamente');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
