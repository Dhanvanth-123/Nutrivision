'use client';
import { useData } from '../context/DataContext';
import { Activity, Flame, Droplet, Brain, Plus, Trash2, Pencil, TrendingUp, Zap } from 'lucide-react';
import { useState, useEffect } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { useToast } from './Toast';
import axios from 'axios';

// ── Motivational quotes pool ──────────────────────────────────────────────────
const QUOTES = [
  "Take care of your body. It's the only place you have to live.",
  "Good nutrition is the foundation of good health. — Eat smart.",
  "Every meal is a chance to nourish yourself.",
  "You don't have to eat less, you just have to eat right.",
  "Health is not about the weight you lose, but the life you gain.",
  "Small changes in diet lead to big changes in life.",
  "Drink water. Eat vegetables. Move your body. Sleep well.",
];

// ── Circular SVG Progress Ring ────────────────────────────────────────────────
function CircularRing({ value, max, size = 90, strokeWidth = 8, color = '#f43f5e', label, sub }) {
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const pct = Math.min(value / max, 1);
  const offset = circ * (1 - pct);
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={strokeWidth} />
          <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={strokeWidth}
            strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(0.34,1.56,0.64,1)' }} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-lg font-bold leading-none">{Math.round(value)}</span>
          {sub && <span className="text-[10px] text-white/40">{sub}</span>}
        </div>
      </div>
      {label && <span className="text-xs text-white/50 text-center leading-tight">{label}</span>}
    </div>
  );
}

// ── Macro bar ─────────────────────────────────────────────────────────────────
function MacroBar({ label, value, goal, color, unit = 'g' }) {
  const pct = Math.min((value / goal) * 100, 100);
  return (
    <div>
      <div className="flex justify-between text-sm mb-1.5">
        <span className="font-medium text-white/80">{label}</span>
        <span className="text-white/50">{Math.round(value)}{unit} <span className="text-white/30">/ {goal}{unit}</span></span>
      </div>
      <div className="h-2.5 w-full bg-white/8 rounded-full overflow-hidden">
        <div className={`h-full rounded-full macro-bar ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default function DashboardView() {
  const { dashboard, logWater, fetchDashboard, deleteMeal } = useData();
  const { addToast } = useToast();
  const [loadingWater, setLoadingWater] = useState(false);
  const [aiInsight, setAiInsight] = useState('');
  const [loadingInsight, setLoadingInsight] = useState(false);
  const [editingMeal, setEditingMeal] = useState(null);
  const [editQty, setEditQty] = useState(1);

  // Load profile goals from localStorage for comparison
  const profile = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('nutriProfile') || '{}') : {};
  const goals = profile.dailyGoals || { calories: 2000, protein: 84, carbs: 250, fat: 56, fiber: 28, water: 2500 };

  // Daily quote
  const quote = QUOTES[new Date().getDate() % QUOTES.length];

  // Fetch AI insight on mount
  useEffect(() => {
    if (dashboard && dashboard.meals.length > 0) fetchInsight();
  }, [dashboard?.meals?.length]);

  const fetchInsight = async () => {
    setLoadingInsight(true);
    try {
      const res = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/ai/chat`, {
        message: 'Give me a 2-3 sentence personalized insight about my nutrition today. Be specific, friendly, and actionable.',
        history: []
      });
      setAiInsight(res.data.reply);
    } catch { setAiInsight('Keep tracking your meals to unlock personalized AI insights!'); }
    setLoadingInsight(false);
  };

  const handleAddWater = async (ml) => {
    setLoadingWater(true);
    await logWater(ml);
    addToast(`+${ml}ml water logged!`, 'info');
    setLoadingWater(false);
  };

  const handleDelete = async (logId) => {
    await deleteMeal(logId);
    addToast('Meal removed', 'warning');
    fetchDashboard();
  };

  const handleEditSave = async (logId) => {
    await axios.patch(`${process.env.NEXT_PUBLIC_API_URL}/api/meals/${logId}`, { quantity: parseFloat(editQty) });
    setEditingMeal(null);
    addToast('Meal updated!', 'success');
    fetchDashboard();
  };

  if (!dashboard) return (
    <div className="space-y-6 animate-pulse">
      {[...Array(3)].map((_, i) => <div key={i} className="glass-card h-32 rounded-2xl bg-white/5" />)}
    </div>
  );

  const { calorieGoal, consumedCalories, macros, healthScore, meals, hydration, bmi, streak } = dashboard;
  const remCalories = Math.max(0, calorieGoal - consumedCalories);
  const waterGoal = hydration.goal || goals.water;

  const scoreColor = healthScore > 80 ? '#22c55e' : healthScore > 50 ? '#f59e0b' : '#ef4444';
  const scoreLabel = healthScore > 80 ? 'Excellent' : healthScore > 50 ? 'Needs Attention' : 'Unhealthy';

  const bmiLabel = bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal' : bmi < 30 ? 'Overweight' : 'Obese';
  const bmiColor = bmi < 18.5 ? '#60a5fa' : bmi < 25 ? '#22c55e' : bmi < 30 ? '#f59e0b' : '#ef4444';

  // Macro donut data
  const donutData = [
    { name: 'Protein', value: Math.round(macros.protein * 4), color: '#06b6d4' },
    { name: 'Carbs',   value: Math.round(macros.carbs * 4),   color: '#f59e0b' },
    { name: 'Fat',     value: Math.round(macros.fat * 9),     color: '#f43f5e' },
  ].filter(d => d.value > 0);

  const mealEmoji = { BREAKFAST: '🌅', LUNCH: '☀️', DINNER: '🌙', SNACK: '🍎' };
  const mealBg = { BREAKFAST: 'bg-amber-500/20 text-amber-300', LUNCH: 'bg-sky-500/20 text-sky-300', DINNER: 'bg-indigo-500/20 text-indigo-300', SNACK: 'bg-emerald-500/20 text-emerald-300' };

  return (
    <div className="space-y-8 animate-slide-up">

      {/* ── TOP 5 STATS ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        
        {/* Health Score */}
        <StatCard title="Health Score" accent="rose">
          <CircularRing value={healthScore} max={100} size={80} color={scoreColor} sub="/100" />
          <div className="mt-2 text-xs px-2 py-1 rounded-full bg-white/5 text-white/60">{scoreLabel}</div>
        </StatCard>

        {/* Remaining Calories */}
        <StatCard title="Remaining Calories" accent="orange">
          <div className="text-3xl font-bold text-orange-400">{remCalories.toLocaleString()}</div>
          <div className="text-xs text-white/40">of {calorieGoal} kcal goal</div>
          <div className="w-full h-1.5 bg-white/8 rounded-full mt-3">
            <div className="h-full rounded-full bg-gradient-to-r from-orange-500 to-yellow-400 transition-all duration-1000"
              style={{ width: `${Math.min((consumedCalories / calorieGoal) * 100, 100)}%` }} />
          </div>
          <div className="text-xs text-white/40 mt-1">{Math.round((consumedCalories / calorieGoal) * 100)}% consumed</div>
        </StatCard>

        {/* Water */}
        <StatCard title="Today's Water" accent="cyan">
          <div className="text-3xl font-bold text-cyan-400">{(hydration.consumed / 1000).toFixed(2)}</div>
          <div className="text-xs text-white/40">/ {(waterGoal / 1000).toFixed(1)} L goal</div>
          <div className="flex gap-2 mt-3 w-full">
            <button disabled={loadingWater} onClick={() => handleAddWater(250)}
              className="flex-1 flex items-center justify-center gap-1 bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-500/30 text-cyan-300 py-1.5 rounded-lg text-xs font-medium transition">
              <Plus className="w-3 h-3" /> 250ml
            </button>
            <button disabled={loadingWater} onClick={() => handleAddWater(500)}
              className="flex-1 flex items-center justify-center gap-1 bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-500/30 text-cyan-300 py-1.5 rounded-lg text-xs font-medium transition">
              <Plus className="w-3 h-3" /> 500ml
            </button>
          </div>
        </StatCard>

        {/* Streak */}
        <StatCard title="Day Streak" accent="amber">
          <div className="flex items-center gap-2">
            <span className="text-3xl">🔥</span>
            <span className="text-4xl font-bold text-amber-400">{streak}</span>
          </div>
          <div className="text-xs text-white/40 mt-1">{streak === 0 ? 'Log today to start!' : streak === 1 ? 'Just getting started!' : 'Keep it up!'}</div>
        </StatCard>

        {/* BMI */}
        <StatCard title="BMI Index" accent="violet">
          <CircularRing value={bmi} max={40} size={80} color={bmiColor} sub="" />
          <div className="text-xs mt-1 text-white/50">{bmiLabel}</div>
        </StatCard>
      </div>

      {/* ── MACROS + DONUT ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Macro bars */}
        <div className="glass-card p-6 md:col-span-2 space-y-5">
          <h2 className="text-lg font-semibold flex items-center gap-2"><Flame className="w-5 h-5 text-orange-400" /> Today's Macros</h2>
          <MacroBar label="Protein" value={macros.protein} goal={goals.protein} color="bg-gradient-to-r from-cyan-500 to-blue-500" />
          <MacroBar label="Carbs"   value={macros.carbs}   goal={goals.carbs}   color="bg-gradient-to-r from-amber-500 to-yellow-400" />
          <MacroBar label="Fat"     value={macros.fat}     goal={goals.fat}     color="bg-gradient-to-r from-rose-500 to-pink-500" />
          <MacroBar label="Fiber"   value={macros.fiber}   goal={goals.fiber}   color="bg-gradient-to-r from-emerald-500 to-teal-400" />
        </div>

        {/* Donut chart */}
        <div className="glass-card p-6 flex flex-col items-center justify-center">
          <h2 className="text-lg font-semibold mb-4 w-full">Macro Split</h2>
          {donutData.length > 0 ? (
            <ResponsiveContainer width="100%" height={160}>
              <PieChart>
                <Pie data={donutData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={3} dataKey="value" stroke="none">
                  {donutData.map((e, i) => <Cell key={i} fill={e.color} />)}
                </Pie>
                <Tooltip formatter={(v) => `${v} kcal`} contentStyle={{ background: '#171717', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, color: '#fff' }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-40 flex items-center justify-center text-white/30 text-sm">Log meals to see macro split</div>
          )}
          <div className="flex flex-wrap gap-3 justify-center">
            {donutData.map((d, i) => (
              <div key={i} className="flex items-center gap-1.5 text-xs text-white/60">
                <div className="w-2.5 h-2.5 rounded-full" style={{ background: d.color }} />
                {d.name}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── DAILY GOALS MINI CARDS ── */}
      <div className="glass-card p-6">
        <h2 className="text-lg font-semibold mb-6 flex items-center gap-2"><TrendingUp className="w-5 h-5 text-violet-400" /> Daily Goals Progress</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          <CircularRing value={consumedCalories} max={goals.calories} size={80} color="#f43f5e" label="Calories" sub="kcal" />
          <CircularRing value={macros.protein} max={goals.protein} size={80} color="#06b6d4" label="Protein" sub="g" />
          <CircularRing value={macros.carbs} max={goals.carbs} size={80} color="#f59e0b" label="Carbs" sub="g" />
          <CircularRing value={macros.fat} max={goals.fat} size={80} color="#f43f5e" label="Fat" sub="g" />
          <CircularRing value={hydration.consumed} max={waterGoal} size={80} color="#22d3ee" label="Water" sub="ml" />
          <CircularRing value={macros.fiber} max={goals.fiber} size={80} color="#22c55e" label="Fiber" sub="g" />
        </div>
      </div>

      {/* ── RECENT MEALS ── */}
      <div className="glass-card p-6">
        <h2 className="text-lg font-semibold mb-6 flex items-center gap-2"><Activity className="w-5 h-5 text-emerald-400" /> Today's Meals</h2>
        {meals.length === 0 && (
          <div className="py-12 text-center text-white/30">
            <div className="text-4xl mb-3">🍽️</div>
            <p>No meals logged today. Head to Log Meal to start!</p>
          </div>
        )}
        <div className="space-y-3">
          {meals.map(m => {
            const n = m.food.nutrition;
            const cals = Math.round(n.calories * m.quantity);
            const time = m.log_time ? new Date(m.log_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
            return (
              <div key={m.log_id} className="flex items-center gap-4 p-4 bg-white/5 hover:bg-white/8 border border-white/5 rounded-xl transition group">
                <div className="text-2xl">{mealEmoji[m.meal_type] || '🍴'}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium truncate">{m.food.food_name}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${mealBg[m.meal_type]}`}>{m.meal_type}</span>
                  </div>
                  <div className="text-xs text-white/40">
                    {Math.round(n.protein * m.quantity)}g protein · {Math.round(n.carbs * m.quantity)}g carbs · {Math.round(n.fat * m.quantity)}g fat
                    {time && <span className="ml-2">· {time}</span>}
                  </div>
                </div>
                <div className="text-right mr-2">
                  {editingMeal === m.log_id ? (
                    <div className="flex items-center gap-2">
                      <input type="number" step="0.5" min="0.5" value={editQty} onChange={e => setEditQty(e.target.value)}
                        className="w-16 bg-white/10 border border-white/20 rounded-lg px-2 py-1 text-sm text-center outline-none" />
                      <button onClick={() => handleEditSave(m.log_id)} className="text-emerald-400 text-xs font-medium hover:text-emerald-300">Save</button>
                      <button onClick={() => setEditingMeal(null)} className="text-white/30 text-xs hover:text-white/60">✕</button>
                    </div>
                  ) : (
                    <>
                      <div className="font-bold text-lg">{cals} <span className="text-xs text-white/40">kcal</span></div>
                      <div className="text-xs text-white/40">{m.quantity} serving</div>
                    </>
                  )}
                </div>
                {editingMeal !== m.log_id && (
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition">
                    <button onClick={() => { setEditingMeal(m.log_id); setEditQty(m.quantity); }}
                      className="p-1.5 rounded-lg hover:bg-white/10 text-white/40 hover:text-white transition"><Pencil className="w-3.5 h-3.5" /></button>
                    <button onClick={() => handleDelete(m.log_id)}
                      className="p-1.5 rounded-lg hover:bg-rose-500/20 text-white/40 hover:text-rose-400 transition"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ── AI INSIGHT ── */}
      <div className="glass-card p-6 border-indigo-500/20 bg-indigo-500/5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold flex items-center gap-2 text-indigo-300"><Brain className="w-5 h-5" /> Today's AI Insight</h2>
          <button onClick={fetchInsight} disabled={loadingInsight} className="text-xs flex items-center gap-1 text-white/40 hover:text-white/70 transition">
            <Zap className="w-3 h-3" /> {loadingInsight ? 'Thinking...' : 'Refresh'}
          </button>
        </div>
        {loadingInsight ? (
          <div className="flex gap-1 items-center">
            {[0,1,2].map(i => <div key={i} className="typing-dot w-2 h-2 rounded-full bg-indigo-400" />)}
          </div>
        ) : (
          <p className="text-white/70 leading-relaxed">{aiInsight || 'Log your first meal to get personalized AI insights!'}</p>
        )}
      </div>

      {/* ── MOTIVATIONAL QUOTE ── */}
      <div className="text-center py-6 px-4">
        <p className="text-white/25 text-sm italic">"{quote}"</p>
      </div>
    </div>
  );
}

function StatCard({ title, accent, children }) {
  const accentBorder = {
    rose: 'border-rose-500/20 hover:border-rose-500/40',
    orange: 'border-orange-500/20 hover:border-orange-500/40',
    cyan: 'border-cyan-500/20 hover:border-cyan-500/40',
    amber: 'border-amber-500/20 hover:border-amber-500/40',
    violet: 'border-violet-500/20 hover:border-violet-500/40',
  };
  return (
    <div className={`glass-card p-5 flex flex-col items-center text-center border ${accentBorder[accent]} transition-all duration-300`}>
      <p className="text-xs text-white/40 mb-3 font-medium uppercase tracking-wide">{title}</p>
      {children}
    </div>
  );
}
