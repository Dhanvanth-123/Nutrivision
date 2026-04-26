const express = require('express');
const { PrismaClient } = require('@prisma/client');
const authMiddleware = require('../middleware/auth');
const router = express.Router();
const prisma = new PrismaClient();

function calculateBMR(user) {
  // Mifflin-St Jeor Formula
  if (user.gender === 'MALE') {
    return 10 * user.weight + 6.25 * user.height - 5 * user.age + 5;
  } else {
    return 10 * user.weight + 6.25 * user.height - 5 * user.age - 161;
  }
}

function calculateBMI(user) {
  const heightM = user.height / 100;
  return user.weight / (heightM * heightM);
}

// ── DASHBOARD ─────────────────────────────────────────────────────────────────
router.get('/dashboard', authMiddleware, async (req, res) => {
  try {
    const user = await prisma.users.findUnique({ where: { user_id: req.user.userId } });
    const bmr = calculateBMR(user);
    const calorieGoal = Math.round(bmr * 1.4); // moderate activity
    const bmi = parseFloat(calculateBMI(user).toFixed(1));

    const todayString = new Date().toISOString().split('T')[0];
    
    // Today's meals
    const meals = await prisma.meal_Logs.findMany({
      where: { user_id: user.user_id, log_date: new Date(todayString) },
      include: { food: { include: { nutrition: true } } },
      orderBy: { log_time: 'desc' }
    });

    let cals = 0, pro = 0, carbs = 0, fat = 0, sugar = 0, fiber = 0;
    meals.forEach(m => {
      const q = m.quantity;
      const n = m.food.nutrition;
      cals += n.calories * q;
      pro += n.protein * q;
      carbs += n.carbs * q;
      fat += n.fat * q;
      sugar += n.sugar * q;
      fiber += (n.fiber || 0) * q;
    });

    // Today's water
    const todayDateTime = new Date();
    todayDateTime.setHours(0, 0, 0, 0);
    const waterLogs = await prisma.water_Log.findMany({
      where: { user_id: user.user_id, timestamp: { gte: todayDateTime } }
    });
    const waterConsumed = waterLogs.reduce((acc, w) => acc + w.amount_ml, 0);

    // Streak calculation — count consecutive days backwards with ≥1 meal
    let streak = 0;
    let checkDate = new Date();
    checkDate.setHours(0, 0, 0, 0);
    for (let i = 0; i < 365; i++) {
      const dateStr = checkDate.toISOString().split('T')[0];
      const dayMeals = await prisma.meal_Logs.count({
        where: { user_id: user.user_id, log_date: new Date(dateStr) }
      });
      if (dayMeals > 0) {
        streak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }

    // Dynamic health score
    let score = 100;
    if (cals > calorieGoal + 300) score -= 15;
    if (pro < 40 && cals > 0) score -= 15;
    if (sugar > 40) score -= 15;
    if (waterConsumed < 1500) score -= 10;
    if (cals === 0 && waterConsumed === 0) score = 100;
    score = Math.max(40, Math.min(100, score));

    res.json({
      calorieGoal,
      consumedCalories: Math.round(cals),
      bmi,
      streak,
      macros: {
        protein: Math.round(pro * 10) / 10,
        carbs: Math.round(carbs * 10) / 10,
        fat: Math.round(fat * 10) / 10,
        sugar: Math.round(sugar * 10) / 10,
        fiber: Math.round(fiber * 10) / 10,
      },
      hydration: { consumed: waterConsumed, goal: Math.round(user.weight * 35) },
      healthScore: score,
      meals: meals.map(m => ({
        log_id: m.log_id,
        meal_type: m.meal_type,
        quantity: m.quantity,
        log_time: m.log_time,
        food: m.food
      }))
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error', details: err.message });
  }
});

// ── 7-DAY NUTRITION SUMMARY ───────────────────────────────────────────────────
router.get('/nutrition-summary', authMiddleware, async (req, res) => {
  try {
    const user = await prisma.users.findUnique({ where: { user_id: req.user.userId } });
    const today = new Date();
    const last7Days = [];
    const mealFrequency = { BREAKFAST: 0, LUNCH: 0, DINNER: 0, SNACK: 0 };

    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const str = d.toISOString().split('T')[0];
      
      const meals = await prisma.meal_Logs.findMany({
        where: { user_id: user.user_id, log_date: new Date(str) },
        include: { food: { include: { nutrition: true } } }
      });
      
      let dayCals = 0, dayPro = 0, dayCarbs = 0, dayFat = 0, dayFiber = 0, dayWater = 0;
      meals.forEach(m => {
        dayCals += m.food.nutrition.calories * m.quantity;
        dayPro += m.food.nutrition.protein * m.quantity;
        dayCarbs += m.food.nutrition.carbs * m.quantity;
        dayFat += m.food.nutrition.fat * m.quantity;
        dayFiber += (m.food.nutrition.fiber || 0) * m.quantity;
        // Tally meal frequency
        if (mealFrequency[m.meal_type] !== undefined) mealFrequency[m.meal_type]++;
      });

      // Water for this day
      const dayStart = new Date(str);
      dayStart.setHours(0,0,0,0);
      const dayEnd = new Date(str);
      dayEnd.setHours(23,59,59,999);
      const waterLogs = await prisma.water_Log.findMany({
        where: { user_id: user.user_id, timestamp: { gte: dayStart, lte: dayEnd } }
      });
      dayWater = waterLogs.reduce((a, w) => a + w.amount_ml, 0);

      // Simple health score per day
      const calorieGoal = Math.round((10 * user.weight + 6.25 * user.height - 5 * user.age + 5) * 1.4);
      let score = 100;
      if (dayCals > calorieGoal + 300) score -= 15;
      if (dayPro < 40 && dayCals > 0) score -= 15;
      if (dayWater < 1500) score -= 10;
      if (dayCals === 0) score = 0;
      score = Math.max(0, Math.min(100, score));

      last7Days.push({
        date: str,
        calories: Math.round(dayCals),
        protein: Math.round(dayPro),
        carbs: Math.round(dayCarbs),
        fat: Math.round(dayFat),
        fiber: Math.round(dayFiber),
        water: dayWater,
        healthScore: score,
      });
    }

    res.json({ days: last7Days, mealFrequency });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
