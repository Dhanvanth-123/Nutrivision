const express = require('express');
const prisma = require('../db');
const auth = require('../middleware/auth');
const router = express.Router();

// Get all foods
router.get('/', auth, async (req, res) => {
  try {
    const foods = await prisma.food_Items.findMany({
      include: { nutrition: true, category: true }
    });
    res.json(foods);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch foods' });
  }
});

// Add a new food
router.post('/', auth, async (req, res) => {
  const { food_name, category_name, nutrition } = req.body;
  try {
    // Upsert Category
    const category = await prisma.categories.upsert({
      where: { category_name },
      update: {},
      create: { category_name }
    });

    const food = await prisma.food_Items.create({
      data: {
        food_name,
        category_id: category.category_id,
        nutrition: {
          create: nutrition // { calories, protein, carbs, fat, sugar, fiber }
        }
      },
      include: { nutrition: true }
    });
    res.json(food);
  } catch (err) {
    res.status(500).json({ error: 'Failed to add food', details: err.message });
  }
});

module.exports = router;
