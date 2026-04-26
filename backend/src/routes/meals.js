const express = require('express');
const prisma = require('../db');
const auth = require('../middleware/auth');
const router = express.Router();

// Log a meal
router.post('/log-meal', auth, async (req, res) => {
  const { food_id, meal_type, quantity } = req.body;
  const user_id = req.user.userId;
  
  try {
    const log = await prisma.meal_Logs.create({
      data: { user_id, food_id, meal_type, quantity, log_date: new Date(), log_time: new Date() },
      include: { food: { include: { nutrition: true } } }
    });

    const { nutrition } = log.food;
    const addedMacros = {
      calories: nutrition.calories * quantity,
      protein: nutrition.protein * quantity,
      carbs: nutrition.carbs * quantity,
      fat: nutrition.fat * quantity
    };

    const io = req.app.get('io');
    io.to(`user_${user_id}`).emit('mealLogged', { log, addedMacros });

    if (nutrition.sugar * quantity > 25) {
       io.to(`user_${user_id}`).emit('healthAlert', {
          title: 'High Sugar Alert', 
          message: `This meal contains ${Math.round(nutrition.sugar * quantity)}g of sugar!`
       });
    }

    res.json(log);
  } catch (err) {
    res.status(500).json({ error: 'Failed to log meal', details: err.message });
  }
});

// Create a new food item on-the-fly (used by AI NLP parser)
router.post('/create-food', auth, async (req, res) => {
  const { food_name, category_name, nutrition } = req.body;
  try {
    // Find or create category
    let category = await prisma.categories.findFirst({ where: { category_name: category_name || 'Other' } });
    if (!category) {
      category = await prisma.categories.create({ data: { category_name: category_name || 'Other' } });
    }

    // Create food item
    const food = await prisma.food_Items.create({
      data: {
        food_name,
        category_id: category.category_id,
        nutrition: {
          create: {
            calories: nutrition.calories || 0,
            protein: nutrition.protein || 0,
            carbs: nutrition.carbs || 0,
            fat: nutrition.fat || 0,
            sugar: nutrition.sugar || 0,
            fiber: nutrition.fiber || 0,
          }
        }
      },
      include: { nutrition: true }
    });

    res.json(food);
  } catch (err) {
    // If food already exists (unique constraint), just find and return it
    try {
      const existing = await prisma.food_Items.findUnique({
        where: { food_name },
        include: { nutrition: true }
      });
      if (existing) return res.json(existing);
    } catch {}
    res.status(500).json({ error: 'Failed to create food', details: err.message });
  }
});

// Delete a meal log entry
router.delete('/:logId', auth, async (req, res) => {
  const { logId } = req.params;
  const user_id = req.user.userId;
  try {
    const log = await prisma.meal_Logs.findUnique({ where: { log_id: parseInt(logId) } });
    if (!log || log.user_id !== user_id) {
      return res.status(403).json({ error: 'Not authorized or not found' });
    }
    await prisma.meal_Logs.delete({ where: { log_id: parseInt(logId) } });
    
    // Real-time update
    const io = req.app.get('io');
    io.to(`user_${user_id}`).emit('mealDeleted', { logId: parseInt(logId) });

    res.json({ message: 'Meal deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete meal', details: err.message });
  }
});

// Update meal quantity
router.patch('/:logId', auth, async (req, res) => {
  const { logId } = req.params;
  const { quantity } = req.body;
  const user_id = req.user.userId;
  try {
    const log = await prisma.meal_Logs.findUnique({ where: { log_id: parseInt(logId) } });
    if (!log || log.user_id !== user_id) {
      return res.status(403).json({ error: 'Not authorized or not found' });
    }
    const updated = await prisma.meal_Logs.update({
      where: { log_id: parseInt(logId) },
      data: { quantity },
      include: { food: { include: { nutrition: true } } }
    });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update meal' });
  }
});

// Get user meals for a specific date
router.get('/user-meals', auth, async (req, res) => {
  const user_id = req.user.userId;
  const { date } = req.query;
  
  try {
    const whereClause = { user_id };
    if (date) {
      const start = new Date(date);
      start.setHours(0,0,0,0);
      const end = new Date(date);
      end.setHours(23,59,59,999);
      whereClause.log_date = { gte: start, lte: end };
    }

    const meals = await prisma.meal_Logs.findMany({
      where: whereClause,
      include: { food: { include: { nutrition: true, category: true } } },
      orderBy: { log_time: 'desc' }
    });
    res.json(meals);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch meals' });
  }
});

module.exports = router;
