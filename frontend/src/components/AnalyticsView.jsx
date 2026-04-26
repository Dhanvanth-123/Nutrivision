'use client';
import { useState, useEffect } from 'react';
import { useData } from '../context/DataContext';
import {
  AreaChart, Area, LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, ReferenceLine, CartesianGrid
} from 'recharts';
import { Download, TrendingUp, Flame, Droplet, Activity, Calendar } from 'lucide-react';

const MACRO_COLORS = { protein: '#06b6d4', carbs: '#f59e0b', fat: '#f43f5e', fiber: '#22c55e' };
const MEAL_COLORS = { BREAKFAST: '#f59e0b', LUNCH: '#06b6d4', DINNER: '#818cf8', SNACK: '#22c55e' };

const tooltipStyle = {
  contentStyle: { backgroundColor: '#141414', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff' },
  itemStyle: { color: '#ccc' }
};

function ChartCard({ title, icon, children }) {
  return (
    <div className="glass-card p-6">
      <h3 className="text-base font-semibold mb-5 flex items-center gap-2 text-white/80">{icon}{title}</h3>
      {children}
    </div>
  );
}

export default function AnalyticsView() {
  const { trends, fetchTrends } = useData();
  const [range, setRange] = useState('7');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    fetchTrends?.();
  }, []);

  if (!mounted) return null;

  // Normalise trend data — handle both {days, mealFrequency} and legacy flat array
  const rawDays = Array.isArray(trends) ? trends : (trends?.days || []);
  const mealFrequency = trends?.mealFrequency || {};

  if (rawDays.length === 0) {
    return (
      <div className="glass-card p-16 text-center text-white/30">
        <div className="text-4xl mb-3">📊</div>
        <p>Not enough data yet. Log some meals to see your analytics!</p>
      </div>
    );
  }

  // Profile goals from localStorage
  const profile = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('nutriProfile') || '{}') : {};
  const calorieGoal = profile.dailyGoals?.calories || 2000;
  const waterGoal = profile.dailyGoals?.water || 2500;

  // Summary stats
  const avgCals = Math.round(rawDays.reduce((a, d) => a + d.calories, 0) / rawDays.length);
  const bestDay = rawDays.reduce((best, d) => d.healthScore > (best.healthScore || 0) ? d : best, rawDays[0]);
  const totalMeals = Object.values(mealFrequency).reduce((a, v) => a + v, 0);
  const streak = rawDays.filter(d => d.calories > 0).length;

  // Pie chart data
  const pieData = Object.entries(mealFrequency)
    .filter(([, v]) => v > 0)
    .map(([k, v]) => ({ name: k, value: v, color: MEAL_COLORS[k] }));

  // Format date labels
  const fmtDate = (str) => {
    const d = new Date(str);
    return d.toLocaleDateString('en-US', { weekday: 'short' });
  };

  // CSV export
  const exportCSV = () => {
    const headers = ['Date', 'Calories', 'Protein_g', 'Carbs_g', 'Fat_g', 'Fiber_g', 'Water_ml', 'HealthScore'];
    const rows = rawDays.map(d => [d.date, d.calories, d.protein, d.carbs, d.fat, d.fiber || 0, d.water || 0, d.healthScore || 0]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'nutrivision_log.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8 animate-slide-up">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold flex items-center gap-3"><TrendingUp className="text-violet-400" /> Analytics</h1>
        <div className="flex items-center gap-3">
          {/* Time range */}
          <div className="flex bg-white/5 border border-white/10 rounded-xl p-1 gap-1">
            {[{ l: '7D', v: '7' }, { l: '30D', v: '30' }, { l: 'All', v: 'all' }].map(r => (
              <button key={r.v} onClick={() => setRange(r.v)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${range === r.v ? 'bg-violet-500 text-white shadow' : 'text-white/50 hover:text-white'}`}>
                {r.l}
              </button>
            ))}
          </div>
          <button onClick={exportCSV}
            className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-sm text-white/60 hover:text-white hover:border-white/25 transition">
            <Download className="w-4 h-4" /> Export CSV
          </button>
        </div>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Avg Daily Calories', value: `${avgCals} kcal`, icon: <Flame className="w-5 h-5 text-orange-400" />, color: 'border-orange-500/20' },
          { label: 'Best Day Score', value: `${bestDay?.healthScore || 0}/100`, icon: <Activity className="w-5 h-5 text-emerald-400" />, color: 'border-emerald-500/20' },
          { label: 'Total Meals Logged', value: totalMeals, icon: <Calendar className="w-5 h-5 text-violet-400" />, color: 'border-violet-500/20' },
          { label: 'Active Days', value: `${streak} days`, icon: <TrendingUp className="w-5 h-5 text-cyan-400" />, color: 'border-cyan-500/20' },
        ].map(({ label, value, icon, color }) => (
          <div key={label} className={`glass-card p-5 border ${color}`}>
            <div className="flex items-center gap-2 mb-2">{icon}<span className="text-xs text-white/50 font-medium">{label}</span></div>
            <div className="text-2xl font-bold">{value}</div>
          </div>
        ))}
      </div>

      {/* Charts grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* 1. Weekly Caloric Trend */}
        <ChartCard title="Caloric Trend" icon={<Flame className="w-4 h-4 text-rose-400" />}>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={rawDays}>
              <defs>
                <linearGradient id="calGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#f43f5e" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="date" tickFormatter={fmtDate} stroke="rgba(255,255,255,0.2)" tick={{ fontSize: 11 }} />
              <YAxis stroke="rgba(255,255,255,0.2)" tick={{ fontSize: 11 }} />
              <Tooltip {...tooltipStyle} formatter={(v) => [`${v} kcal`, 'Calories']} labelFormatter={fmtDate} />
              <ReferenceLine y={calorieGoal} stroke="#f43f5e" strokeDasharray="6 3" strokeOpacity={0.5} label={{ value: 'Goal', fill: '#f43f5e', fontSize: 10 }} />
              <Area type="monotone" dataKey="calories" stroke="#f43f5e" strokeWidth={2.5} fill="url(#calGrad)" dot={{ fill: '#f43f5e', r: 3 }} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* 2. Macros Over Time */}
        <ChartCard title="Macros Over Time" icon={<Activity className="w-4 h-4 text-cyan-400" />}>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={rawDays}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="date" tickFormatter={fmtDate} stroke="rgba(255,255,255,0.2)" tick={{ fontSize: 11 }} />
              <YAxis stroke="rgba(255,255,255,0.2)" tick={{ fontSize: 11 }} />
              <Tooltip {...tooltipStyle} formatter={(v, n) => [`${v}g`, n]} labelFormatter={fmtDate} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, color: 'rgba(255,255,255,0.5)' }} />
              <Bar dataKey="protein" stackId="a" fill={MACRO_COLORS.protein} name="Protein" />
              <Bar dataKey="carbs"   stackId="a" fill={MACRO_COLORS.carbs}   name="Carbs" />
              <Bar dataKey="fat"     stackId="a" fill={MACRO_COLORS.fat}     name="Fat" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* 3. Meal Frequency Pie */}
        <ChartCard title="Meal Type Frequency" icon={<Calendar className="w-4 h-4 text-amber-400" />}>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" outerRadius={80} paddingAngle={3} dataKey="value" stroke="none"
                  label={({ name, percent }) => `${name} ${Math.round(percent * 100)}%`}
                  labelLine={false}>
                  {pieData.map((e, i) => <Cell key={i} fill={e.color} />)}
                </Pie>
                <Tooltip {...tooltipStyle} formatter={(v) => [v, 'meals']} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[220px] flex items-center justify-center text-white/25 text-sm">Log meals to see frequency</div>
          )}
        </ChartCard>

        {/* 4. Water Intake */}
        <ChartCard title="Water Intake (ml)" icon={<Droplet className="w-4 h-4 text-cyan-400" />}>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={rawDays}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="date" tickFormatter={fmtDate} stroke="rgba(255,255,255,0.2)" tick={{ fontSize: 11 }} />
              <YAxis stroke="rgba(255,255,255,0.2)" tick={{ fontSize: 11 }} />
              <Tooltip {...tooltipStyle} formatter={(v) => [`${v} ml`, 'Water']} labelFormatter={fmtDate} />
              <ReferenceLine y={waterGoal} stroke="#22d3ee" strokeDasharray="6 3" strokeOpacity={0.5} label={{ value: 'Goal', fill: '#22d3ee', fontSize: 10 }} />
              <Bar dataKey="water" fill="#22d3ee" fillOpacity={0.8} radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* 5. Health Score Trend — full width */}
      <ChartCard title="Health Score Trend" icon={<Activity className="w-4 h-4 text-emerald-400" />}>
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={rawDays}>
            <defs>
              <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#22c55e" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
            <XAxis dataKey="date" tickFormatter={fmtDate} stroke="rgba(255,255,255,0.2)" tick={{ fontSize: 11 }} />
            <YAxis domain={[0, 100]} stroke="rgba(255,255,255,0.2)" tick={{ fontSize: 11 }} />
            <Tooltip {...tooltipStyle} formatter={(v) => [`${v}/100`, 'Health Score']} labelFormatter={fmtDate} />
            <ReferenceLine y={80} stroke="#22c55e" strokeDasharray="6 3" strokeOpacity={0.4} />
            <Line type="monotone" dataKey="healthScore" stroke="#22c55e" strokeWidth={2.5} dot={{ fill: '#22c55e', r: 4 }} activeDot={{ r: 6 }} />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}
