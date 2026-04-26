'use client';
import { useState } from 'react';
import { ChevronRight, User, Ruler, Target, Zap } from 'lucide-react';

// Mifflin-St Jeor TDEE calculator
function calcGoals(profile) {
  const { age, gender, weight, height, activityLevel, goal } = profile;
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
  const waterGoal = Math.round(weight * 35);

  return {
    calories: Math.round(tdee),
    protein: proteinGoal,
    carbs: carbGoal,
    fat: fatGoal,
    fiber: 28,
    water: waterGoal,
  };
}

const STEPS = [
  { title: 'Welcome to NutriVision', subtitle: "Let's set up your profile", icon: User },
  { title: 'Body Measurements', subtitle: 'For accurate calorie calculations', icon: Ruler },
  { title: 'Your Goals', subtitle: 'We\'ll personalize your plan', icon: Target },
];

export default function OnboardingWizard({ onComplete }) {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    name: '', age: '', gender: 'male',
    height: '', weight: '',
    activityLevel: 'moderate', goal: 'maintain',
  });

  const set = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

  const handleFinish = () => {
    const profile = {
      ...form,
      age: parseInt(form.age),
      height: parseFloat(form.height),
      weight: parseFloat(form.weight),
    };
    const goals = calcGoals(profile);
    const fullProfile = { ...profile, dailyGoals: goals };
    localStorage.setItem('nutriProfile', JSON.stringify(fullProfile));
    onComplete(fullProfile);
  };

  const canNext = () => {
    if (step === 0) return form.name && form.age && form.gender;
    if (step === 1) return form.height && form.weight;
    return true;
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
      <div className="bg-neutral-900 border border-white/10 rounded-3xl shadow-2xl w-full max-w-lg animate-zoom-in overflow-hidden">
        
        {/* Progress bar */}
        <div className="h-1 bg-white/10">
          <div
            className="h-full bg-gradient-to-r from-rose-500 to-orange-400 transition-all duration-500"
            style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
          />
        </div>

        <div className="p-8">
          {/* Header */}
          <div className="flex items-center gap-3 mb-8">
            <div className="p-3 bg-rose-500/20 rounded-xl">
              {(() => { const Icon = STEPS[step].icon; return <Icon className="w-6 h-6 text-rose-400" />; })()}
            </div>
            <div>
              <h2 className="text-xl font-bold">{STEPS[step].title}</h2>
              <p className="text-sm text-white/50">{STEPS[step].subtitle}</p>
            </div>
          </div>

          {/* Step indicators */}
          <div className="flex gap-2 mb-8">
            {STEPS.map((_, i) => (
              <div key={i} className={`h-1 flex-1 rounded-full transition-all ${i <= step ? 'bg-rose-500' : 'bg-white/10'}`} />
            ))}
          </div>

          {/* Step content */}
          {step === 0 && (
            <div className="space-y-4">
              <InputField label="Your name" value={form.name} onChange={v => set('name', v)} placeholder="e.g. Dhan" />
              <InputField label="Age" type="number" value={form.age} onChange={v => set('age', v)} placeholder="25" />
              <div>
                <label className="text-sm text-white/60 block mb-2">Gender</label>
                <div className="grid grid-cols-2 gap-3">
                  {['male', 'female'].map(g => (
                    <button key={g} onClick={() => set('gender', g)}
                      className={`p-3 rounded-xl border text-sm font-medium capitalize transition ${form.gender === g ? 'bg-rose-500/20 border-rose-500/60 text-rose-300' : 'bg-white/5 border-white/10 text-white/60 hover:border-white/20'}`}>
                      {g}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <InputField label="Height (cm)" type="number" value={form.height} onChange={v => set('height', v)} placeholder="170" />
              <InputField label="Weight (kg)" type="number" value={form.weight} onChange={v => set('weight', v)} placeholder="70" />
              <div>
                <label className="text-sm text-white/60 block mb-2">Activity Level</label>
                <select value={form.activityLevel} onChange={e => set('activityLevel', e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 outline-none focus:border-rose-500/50">
                  <option value="sedentary">Sedentary (office job, no exercise)</option>
                  <option value="light">Lightly Active (1-2 days/week)</option>
                  <option value="moderate">Moderately Active (3-5 days/week)</option>
                  <option value="active">Very Active (6-7 days/week)</option>
                  <option value="very_active">Extremely Active (athlete)</option>
                </select>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className="text-sm text-white/60 block mb-2">Your Primary Goal</label>
                {[
                  { val: 'lose', label: '🔥 Lose Weight', desc: '-500 kcal/day deficit' },
                  { val: 'maintain', label: '⚖️ Maintain Weight', desc: 'Stay at TDEE' },
                  { val: 'gain', label: '💪 Gain Muscle', desc: '+300 kcal/day surplus' },
                ].map(g => (
                  <button key={g.val} onClick={() => set('goal', g.val)}
                    className={`w-full flex items-center justify-between p-4 rounded-xl border mb-2 text-left transition ${form.goal === g.val ? 'bg-rose-500/20 border-rose-500/60' : 'bg-white/5 border-white/10 hover:border-white/20'}`}>
                    <div>
                      <div className="font-medium">{g.label}</div>
                      <div className="text-xs text-white/50 mt-0.5">{g.desc}</div>
                    </div>
                    {form.goal === g.val && <div className="w-2 h-2 rounded-full bg-rose-500" />}
                  </button>
                ))}
              </div>
              {form.height && form.weight && form.age && (
                <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
                  <p className="text-sm font-medium text-emerald-300 mb-1">Your estimated daily goal</p>
                  <p className="text-2xl font-bold">{calcGoals({ ...form, age: parseInt(form.age), height: parseFloat(form.height), weight: parseFloat(form.weight) }).calories} <span className="text-sm font-normal text-white/50">kcal / day</span></p>
                </div>
              )}
            </div>
          )}

          {/* Navigation */}
          <div className="flex gap-3 mt-8">
            {step > 0 && (
              <button onClick={() => setStep(s => s - 1)}
                className="flex-1 py-3 rounded-xl border border-white/10 text-white/60 hover:text-white hover:border-white/20 transition font-medium">
                Back
              </button>
            )}
            {step < STEPS.length - 1 ? (
              <button onClick={() => setStep(s => s + 1)} disabled={!canNext()}
                className="flex-1 py-3 rounded-xl bg-gradient-to-r from-rose-500 to-orange-500 font-semibold text-white disabled:opacity-40 transition flex items-center justify-center gap-2 shadow-lg shadow-rose-500/25">
                Continue <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button onClick={handleFinish}
                className="flex-1 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 font-semibold text-white transition flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25">
                <Zap className="w-4 h-4" /> Start Tracking!
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function InputField({ label, value, onChange, placeholder, type = 'text' }) {
  return (
    <div>
      <label className="text-sm text-white/60 block mb-2">{label}</label>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 outline-none focus:border-rose-500/50 transition placeholder:text-white/20"
      />
    </div>
  );
}
