const express = require('express');
const { PrismaClient } = require('@prisma/client');
const authMiddleware = require('../middleware/auth');
const router = express.Router();
const prisma = new PrismaClient();

// Add Water
router.post('/log-water', authMiddleware, async (req, res) => {
  try {
    const { amount_ml } = req.body;
    const log = await prisma.water_Log.create({
      data: {
        user_id: req.user.userId,
        amount_ml,
      }
    });

    const io = req.app.get('io');
    io.to(`user_${req.user.userId}`).emit('hydrationUpdated', log);
    
    res.json({ message: 'Water logged successfully', log });
  } catch (err) {
    res.status(500).json({ error: 'Server run error' });
  }
});

// Get Today Water
router.get('/today', authMiddleware, async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const logs = await prisma.water_Log.findMany({
      where: {
        user_id: req.user.userId,
        timestamp: {
          gte: today
        }
      }
    });

    const total = logs.reduce((sum, current) => sum + current.amount_ml, 0);
    res.json({ total, logs });
  } catch (err) {
    res.status(500).json({ error: 'Server run error' });
  }
});

module.exports = router;
