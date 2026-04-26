const express = require('express');
const { PrismaClient } = require('@prisma/client');
const authMiddleware = require('../middleware/auth');
const axios = require('axios');
const router = express.Router();
const prisma = new PrismaClient();

// ── NLP FOOD PARSER ──────────────────────────────────────────────────────────
// Calls Claude API to intelligently parse free-text meal descriptions.
router.post('/parse-food', authMiddleware, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) return res.status(400).json({ error: 'Text required' });

    const apiKey = process.env.ANTHROPIC_API_KEY;
    
    if (apiKey && apiKey.startsWith('sk-ant-')) {
      // Call real Claude API
      const response = await axios.post(
        'https://api.anthropic.com/v1/messages',
        {
          model: 'claude-3-5-sonnet-latest',
          max_tokens: 1024,
          system: `You are a nutrition expert. Parse the meal description and return ONLY a valid JSON array. 
Each item must have: { "name": string, "calories": number, "protein_g": number, "carbs_g": number, "fat_g": number, "fiber_g": number, "serving_size": string, "meal_type": "BREAKFAST"|"LUNCH"|"DINNER"|"SNACK" }.
Use standard nutritional databases. For Indian foods (dosa, idli, dal, vada, etc.) use authentic Indian nutritional values.
Return ONLY the JSON array, no other text.`,
          messages: [{ role: 'user', content: text }]
        },
        {
          headers: {
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
            'Content-Type': 'application/json'
          }
        }
      );
      
      const content = response.data.content[0].text.trim();
      // Extract JSON cleanly even if model wraps in markdown
      const jsonMatch = content.match(/\[[\s\S]*\]/);
      const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : [];
      return res.json({ items: parsed });
    }
    
    // ── LOCAL FALLBACK (no API key) ──────────────────────────────────────────
    const allFoods = await prisma.food_Items.findMany({ include: { nutrition: true } });
    const words = text.toLowerCase().replace(/[^a-z0-9 ]/g, '').split(' ');
    const results = [];
    let quantity = 1;

    for (let i = 0; i < words.length; i++) {
      const num = parseFloat(words[i]);
      if (!isNaN(num)) { quantity = num; continue; }
      
      const match = allFoods.find(f =>
        f.food_name.toLowerCase().includes(words[i]) ||
        words[i].includes(f.food_name.toLowerCase().split(' ')[0])
      );
      if (match) {
        results.push({
          name: match.food_name,
          calories: match.nutrition.calories * quantity,
          protein_g: match.nutrition.protein * quantity,
          carbs_g: match.nutrition.carbs * quantity,
          fat_g: match.nutrition.fat * quantity,
          fiber_g: match.nutrition.fiber * quantity,
          serving_size: `${quantity} serving`,
          meal_type: 'SNACK',
          _food_id: match.food_id
        });
        quantity = 1;
      }
    }

    if (results.length === 0) {
      return res.json({
        items: [{
          name: text.split(' ').slice(0, 3).join(' '),
          calories: 200, protein_g: 8, carbs_g: 30, fat_g: 6, fiber_g: 2,
          serving_size: '1 serving', meal_type: 'SNACK'
        }]
      });
    }
    res.json({ items: results });
  } catch (err) {
    console.error('AI Parse Error:', err.response?.data || err.message);
    res.status(500).json({ error: 'AI Parse failed', details: err.message });
  }
});

// ── AI CHAT ──────────────────────────────────────────────────────────────────
// Multi-turn Claude chat with user's meal context injected into system prompt.
router.post('/chat', authMiddleware, async (req, res) => {
  try {
    const { message, history } = req.body;
    const user = await prisma.users.findUnique({ where: { user_id: req.user.userId } });
    const todayStr = new Date().toISOString().split('T')[0];
    const meals = await prisma.meal_Logs.findMany({ 
      where: { user_id: user.user_id, log_date: new Date(todayStr) },
      include: { food: { include: { nutrition: true } } }
    });

    // Build today's meal summary for AI context
    let totalCals = 0, totalPro = 0, totalCarbs = 0, totalFat = 0;
    const mealSummary = meals.map(m => {
      totalCals += m.food.nutrition.calories * m.quantity;
      totalPro += m.food.nutrition.protein * m.quantity;
      totalCarbs += m.food.nutrition.carbs * m.quantity;
      totalFat += m.food.nutrition.fat * m.quantity;
      return `${m.food.food_name} (${m.meal_type}, ${m.quantity}x serving)`;
    }).join(', ');

    const systemPrompt = `You are NutriVision AI, a friendly and knowledgeable personal nutrition assistant.
Today's meals for the user: ${mealSummary || 'No meals logged yet'}.
Today's totals: ${Math.round(totalCals)} kcal, ${Math.round(totalPro)}g protein, ${Math.round(totalCarbs)}g carbs, ${Math.round(totalFat)}g fat.
User profile: Name=${user.name}, Weight=${user.weight}kg, Height=${user.height}cm, Age=${user.age}.
Help with: calorie questions, meal suggestions, Indian food nutrition, weight management, portion guidance. 
Be concise, warm, and specific. Never recommend medical treatment.`;

    const apiKey = process.env.ANTHROPIC_API_KEY;
    
    if (apiKey && apiKey.startsWith('sk-ant-')) {
      // Build multi-turn message history
      const messages = (history || []).map(h => ({
        role: h.type === 'user' ? 'user' : 'assistant',
        content: h.text
      }));
      messages.push({ role: 'user', content: message });

      const response = await axios.post(
        'https://api.anthropic.com/v1/messages',
        {
          model: 'claude-3-5-sonnet-latest',
          max_tokens: 512,
          system: systemPrompt,
          messages
        },
        {
          headers: {
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
            'Content-Type': 'application/json'
          }
        }
      );

      const reply = response.data.content[0].text;
      return res.json({ reply });
    }

    // ── LOCAL FALLBACK ───────────────────────────────────────────────────────
    let reply = "I'm your NutriVision Health AI. ";
    const lower = message.toLowerCase();
    if (lower.includes('protein')) {
      reply += totalPro < 50 
        ? `You've had ${Math.round(totalPro)}g protein today — that's quite low! Try adding eggs, chicken, or paneer.`
        : `Great job! You've consumed ${Math.round(totalPro)}g protein today.`;
    } else if (lower.includes('calorie') || lower.includes('how am i')) {
      reply += `You've consumed ${Math.round(totalCals)} kcal today${meals.length === 0 ? '. You haven\'t logged any meals yet!' : ' across ' + meals.length + ' meals.'}`;
    } else if (lower.includes('dinner') || lower.includes('eat')) {
      reply += 'For dinner, I recommend a balanced meal with protein (chicken/dal/paneer), complex carbs (brown rice/roti), and veggies.';
    } else if (lower.includes('snack')) {
      reply += 'Healthy Indian snacks: handful of almonds, sprouts chaat, roasted chana, or a banana. All under 200 kcal!';
    } else if (lower.includes('dosa') || lower.includes('idli')) {
      reply += 'A plain dosa has ~133 kcal with 3g protein. Idli (1 piece) has ~39 kcal. Both are great low-fat options!';
    } else {
      reply += `Today you've had ${Math.round(totalCals)} kcal and ${Math.round(totalPro)}g protein. Ask me about specific foods, your goals, or what to eat next!`;
    }

    res.json({ reply });
  } catch (e) {
    console.error('Chat error:', e.response?.data || e.message);
    res.status(500).json({ error: 'AI request failed', details: e.message });
  }
});

module.exports = router;
