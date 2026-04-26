'use client';
import { useState, useEffect } from 'react';
import { Save, RefreshCw, User, Activity, Target } from 'lucide-react';
import { useToast } from './Toast';

// Mifflin-St Jeor TDEE
function calcGoals({ age, gender, weight, height, activityLevel, goal }) {
  let bmr = gender === 'male'
    ? 10 * weight + 6.25 * height - 5 * age + 5
    : 10 * weight + 6.25 * height - 5 * age - 161;
  const actMap = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, very_active: 1.9 };
  let tdee = bmr * (actMap[activityLevel] || 1.55);
  if (goal === 'lose') tdee -= 500;
  else if (goal === 'gain') tdee += 300;
  const proteinGoal = goal === 'gain' ? Math.round(weight * 1.6) : Math.round(weight * 1.2);
  const fatGoal = Math.round((tdee * 0.25) / 9);
  const carbGoal = Math.round((tdee - proteinGoal * 4 - fatGoal * 9) / 4);
  return {
    calories: Math.round(tdee),
    protein: proteinGoal,
    carbs: carbGoal,
    fat: fatGoal,
    fiber: 28,
    water: Math.round(weight * 35),
  };
}

export default function ProfileView() {
  const { addToast } = useToast();
  const [profile, setProfile] = useState({
    name: '', age: 25, gender: 'male', height: 170, weight: 70,
    activityLevel: 'moderate', goal: 'maintain',
  });
  const [goals, setGoals] = useState({ calories: 2000, protein: 84, carbs: 250, fat: 56, fiber: 28, water: 2450 });
  const [overrideGoals, setOverrideGoals] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem('nutriProfile');
    if (stored) {
      const p = JSON.parse(stored);
      setProfile(p);
      if (p.dailyGoals) setGoals(p.dailyGoals);
    }
  }, []);

  const setP = (k, v) => setProfile(prev => ({ ...prev, [k]: v }));
  const setG = (k, v) => setGoals(prev => ({ ...prev, [k]: v }));

  const handleRecalculate = () => {
    const computed = calcGoals({ ...profile, age: parseInt(profile.age), height: parseFloat(profile.height), weight: parseFloat(profile.weight) });
    setGoals(computed);
    addToast('Goals recalculated!', 'info');
  };

  const handleSave = () => {
    const fullProfile = { ...profile, age: parseInt(profile.age), height: parseFloat(profile.height), weight: parseFloat(profile.weight), dailyGoals: goals };
    localStorage.setItem('nutriProfile', JSON.stringify(fullProfile));
    addToast('Profile saved successfully!', 'success');
  };

  const bmi = profile.weight && profile.height ? (parseFloat(profile.weight) / Math.pow(parseFloat(profile.height) / 100, 2)).toFixed(1) : '--';
  const bmiLabel = bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal' : bmi < 30 ? 'Overweight' : 'Obese';
  const bmiColor = bmi < 18.5 ? 'text-blue-400' : bmi < 25 ? 'text-emerald-400' : bmi < 30 ? 'text-amber-400' : 'text-rose-400';

  return (
    <div className="space-y-8 animate-slide-up">
      {/* Header */}
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-2xl font-bold shadow-lg shadow-violet-500/25">
          {profile.name ? profile.name[0].toUpperCase() : '?'}
        </div>
        <div>
          <h1 className="text-2xl font-bold">{profile.name || 'Your Profile'}</h1>
          <p className="text-white/50">Personal info & daily goals</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Personal Info */}
        <div className="glass-card p-6 space-y-5">
          <h2 className="font-semibold flex items-center gap-2 text-lg"><User className="w-5 h-5 text-violet-400" /> Personal Info</h2>
          
          <Field label="Name" value={profile.name} onChange={v => setP('name', v)} />
          <Field label="Age" type="number" value={profile.age} onChange={v => setP('age', v)} />
          
          <div>
            <label className="text-sm text-white/50 block mb-2">Gender</label>
            <div className="grid grid-cols-2 gap-2">
              {['male', 'female'].map(g => (
                <button key={g} onClick={() => setP('gender', g)} className={`py-2 rounded-xl text-sm font-medium capitalize border transition ${profile.gender === g ? 'bg-violet-500/20 border-violet-500/50 text-violet-300' : 'bg-white/5 border-white/10 text-white/50 hover:border-white/20'}`}>{g}</button>
              ))}
            </div>
          </div>

          <Field label="Height (cm)" type="number" value={profile.height} onChange={v => setP('height', v)} />
          <Field label="Weight (kg)" type="number" value={profile.weight} onChange={v => setP('weight', v)} />

          <div>
            <label className="text-sm text-white/50 block mb-2">Activity Level</label>
            <select value={profile.activityLevel} onChange={e => setP('activityLevel', e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 outline-none focus:border-violet-500/50 text-sm">
              <option value="sedentary">Sedentary</option>
              <option value="light">Lightly Active</option>
              <option value="moderate">Moderately Active</option>
              <option value="active">Very Active</option>
              <option value="very_active">Extremely Active</option>
            </select>
          </div>

          <div>
            <label className="text-sm text-white/50 block mb-2">Goal</label>
            <div className="grid grid-cols-3 gap-2">
              {[{ v: 'lose', l: '🔥 Lose' }, { v: 'maintain', l: '⚖️ Maintain' }, { v: 'gain', l: '💪 Gain' }].map(g => (
                <button key={g.v} onClick={() => setP('goal', g.v)} className={`py-2 rounded-xl text-xs font-medium border transition ${profile.goal === g.v ? 'bg-violet-500/20 border-violet-500/50 text-violet-300' : 'bg-white/5 border-white/10 text-white/50 hover:border-white/20'}`}>{g.l}</button>
              ))}
            </div>
          </div>

          {/* BMI Display */}
          <div className="p-4 bg-white/5 rounded-xl flex items-center justify-between">
            <div>
              <p className="text-xs text-white/50 mb-1">Your BMI</p>
              <p className={`text-3xl font-bold ${bmiColor}`}>{bmi}</p>
            </div>
            <div className={`px-3 py-1 rounded-full text-xs font-medium border ${bmiColor} bg-white/5`}>{bmiLabel}</div>
          </div>
        </div>

        {/* Daily Goals */}
        <div className="glass-card p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold flex items-center gap-2 text-lg"><Target className="w-5 h-5 text-emerald-400" /> Daily Goals</h2>
            <label className="flex items-center gap-2 text-sm text-white/50 cursor-pointer">
              <input type="checkbox" checked={overrideGoals} onChange={e => setOverrideGoals(e.target.checked)} className="accent-emerald-500" />
              Override
            </label>
          </div>

          {[
            { k: 'calories', label: 'Daily Calories', unit: 'kcal', color: 'text-rose-400' },
            { k: 'protein',  label: 'Protein',        unit: 'g',    color: 'text-blue-400' },
            { k: 'carbs',    label: 'Carbohydrates',  unit: 'g',    color: 'text-amber-400' },
            { k: 'fat',      label: 'Fat',            unit: 'g',    color: 'text-rose-400' },
            { k: 'fiber',    label: 'Fiber',          unit: 'g',    color: 'text-emerald-400' },
            { k: 'water',    label: 'Water',          unit: 'ml',   color: 'text-cyan-400' },
          ].map(({ k, label, unit, color }) => (
            <div key={k} className="flex items-center justify-between gap-4">
              <label className="text-sm text-white/60 flex-1">{label}</label>
              {overrideGoals ? (
                <input type="number" value={goals[k]} onChange={e => setG(k, parseInt(e.target.value))}
                  className="w-28 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-right text-sm outline-none focus:border-emerald-500/50" />
              ) : (
                <span className={`font-bold text-lg ${color}`}>{goals[k]} <span className="text-xs text-white/40">{unit}</span></span>
              )}
            </div>
          ))}

          <button onClick={handleRecalculate} className="w-full py-3 rounded-xl bg-white/5 border border-white/10 hover:border-white/20 transition text-sm font-medium flex items-center justify-center gap-2 text-white/70 hover:text-white mt-4">
            <RefreshCw className="w-4 h-4" /> Recalculate from profile
          </button>
        </div>
      </div>

      <button onClick={handleSave} className="flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-rose-500 to-orange-500 rounded-xl font-semibold shadow-lg shadow-rose-500/25 transition hover:shadow-rose-500/40">
        <Save className="w-4 h-4" /> Save Profile
      </button>
    </div>
  );
}

function Field({ label, value, onChange, type = 'text' }) {
  return (
    <div>
      <label className="text-sm text-white/50 block mb-2">{label}</label>
      <input type={type} value={value} onChange={e => onChange(e.target.value)}
        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 outline-none focus:border-violet-500/50 transition text-sm" />
    </div>
  );
}
