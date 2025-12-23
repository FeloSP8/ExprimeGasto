import express from 'express';
import { PrismaClient } from '@prisma/client';

const router = express.Router();
const prisma = new PrismaClient();

// GET /categories - Lista de categorías
router.get('/', async (req, res) => {
  try {
    const categories = await prisma.category.findMany({
      include: {
        _count: {
          select: { expenses: true }
        }
      },
      orderBy: {
        name: 'asc'
      }
    });

    res.json(categories);
  } catch (error: any) {
    console.error('Error al obtener categorías:', error);
    res.status(500).json({ error: 'Error al obtener categorías' });
  }
});

// POST /categories - Crear categoría
router.post('/', async (req, res) => {
  try {
    const { name, icon, color } = req.body;
    
    if (!name) {
      return res.status(400).json({ error: 'El nombre es requerido' });
    }

    const category = await prisma.category.create({
      data: {
        name,
        icon: icon || null,
        color: color || null
      }
    });

    res.status(201).json(category);
  } catch (error: any) {
    console.error('Error al crear categoría:', error);
    if (error.code === 'P2002') {
      return res.status(400).json({ error: 'Ya existe una categoría con ese nombre' });
    }
    res.status(500).json({ error: 'Error al crear categoría' });
  }
});

// PATCH /categories/:id - Actualizar categoría
router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, icon, color } = req.body;

    const category = await prisma.category.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(icon !== undefined && { icon: icon || null }),
        ...(color !== undefined && { color: color || null })
      }
    });

    res.json(category);
  } catch (error: any) {
    console.error('Error al actualizar categoría:', error);
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'Categoría no encontrada' });
    }
    res.status(500).json({ error: 'Error al actualizar categoría' });
  }
});

// POST /categories/update-missing - Actualizar categorías sin icono/color
router.post('/update-missing', async (req, res) => {
  try {
    const defaultCategories: Record<string, { icon: string; color: string }> = {
      'Supermercado': { icon: '🛒', color: '#10b981' },
      'Ropa y complementos': { icon: '👕', color: '#8b5cf6' },
      'Transporte/Parking': { icon: '🚗', color: '#f59e0b' },
      'Transporte': { icon: '🚇', color: '#3b82f6' },
      'Efectivo': { icon: '💵', color: '#14b8a6' },
      'Hogar > Energía': { icon: '⚡', color: '#ef4444' },
      'Suscripciones': { icon: '📱', color: '#ec4899' },
      'Transferencias p2p': { icon: '💸', color: '#6366f1' },
      'Transferencias bancarias': { icon: '🏦', color: '#06b6d4' },
      'Restaurantes': { icon: '🍽️', color: '#f97316' },
      'Ocio': { icon: '🎬', color: '#a855f7' },
      'Salud': { icon: '💊', color: '#22c55e' },
      'Salario Empleada Hogar': { icon: '👷', color: '#f59e0b' },
      'Sin categorizar': { icon: '❓', color: '#6b7280' },
      'Taxi': { icon: '🚕', color: '#f59e0b' }
    };

    const allCategories = await prisma.category.findMany();
    const updated: string[] = [];

    for (const category of allCategories) {
      const needsUpdate = !category.icon || !category.color;
      const defaultData = defaultCategories[category.name];

      if (needsUpdate && defaultData) {
        await prisma.category.update({
          where: { id: category.id },
          data: {
            icon: category.icon || defaultData.icon,
            color: category.color || defaultData.color
          }
        });
        updated.push(category.name);
      } else if (needsUpdate) {
        // Si no hay datos por defecto, usar valores genéricos
        await prisma.category.update({
          where: { id: category.id },
          data: {
            icon: category.icon || '📁',
            color: category.color || '#6b7280'
          }
        });
        updated.push(category.name);
      }
    }

    res.json({
      message: `Actualizadas ${updated.length} categorías`,
      updated
    });
  } catch (error: any) {
    console.error('Error al actualizar categorías:', error);
    res.status(500).json({ error: 'Error al actualizar categorías' });
  }
});

export { router as categoriesRouter };
