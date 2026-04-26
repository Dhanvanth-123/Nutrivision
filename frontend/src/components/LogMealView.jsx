'use client';
import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useData } from '../context/DataContext';
import { useToast } from './Toast';
import { Apple, MessageSquare, Check, Loader2, Mic, MicOff, Camera, Search, ChevronDown, ChevronUp, Trash2, Pencil, X } from 'lucide-react';
import foodsData from '../data/foods.json';

const MEAL_TYPES = ['BREAKFAST', 'LUNCH', 'DINNER', 'SNACK'];

export default function LogMealView() {
  const { logMeal, fetchDashboard } = useData();
  const { addToast } = useToast();

  // Retrieve last-used meal type from localStorage
  const [mealType, setMealType] = useState(() => {
    if (typeof window !== 'undefined') return localStorage.getItem('lastMealType') || 'LUNCH';
    return 'LUNCH';
  });
  const setMealTypeAndPersist = (t) => { setMealType(t); localStorage.setItem('lastMealType', t); };

  // ── NLP State ──────────────────────────────────────────────────────────────
  const [aiText, setAiText] = useState('');
  const [parsedItems, setParsedItems] = useState([]);
  const [nlpLoading, setNlpLoading] = useState(false);
  const [nlpError, setNlpError] = useState('');

  // ── Voice ─────────────────────────────────────────────────────────────────
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);

  // ── Manual Entry ──────────────────────────────────────────────────────────
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFood, setSelectedFood] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [showDropdown, setShowDropdown] = useState(false);

  // ── Today's Log ───────────────────────────────────────────────────────────
  const [todayMeals, setTodayMeals] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadTodayMeals();
    // Setup speech recognition
    if (typeof window !== 'undefined') {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SR) {
        recognitionRef.current = new SR();
        recognitionRef.current.continuous = false;
        recognitionRef.current.interimResults = false;
        recognitionRef.current.lang = 'en-US';
        recognitionRef.current.onresult = (e) => {
          setAiText(e.results[0][0].transcript);
          setIsListening(false);
        };
        recognitionRef.current.onend = () => setIsListening(false);
        recognitionRef.current.onerror = () => setIsListening(false);
      }
    }
  }, []);

  const loadTodayMeals = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const res = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/meals/user-meals?date=${today}`);
      setTodayMeals(res.data);
    } catch {}
  };

  // ── Voice toggle ──────────────────────────────────────────────────────────
  const toggleListen = () => {
    if (!recognitionRef.current) { addToast('Voice recognition not supported in your browser', 'error'); return; }
    if (isListening) { recognitionRef.current.stop(); setIsListening(false); }
    else { recognitionRef.current.start(); setIsListening(true); }
  };

  // ── NLP Parse via Claude API ──────────────────────────────────────────────
  const handleNLPSubmit = async () => {
    if (!aiText.trim()) return;
    setNlpLoading(true);
    setNlpError('');
    setParsedItems([]);
    try {
      const res = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/ai/parse-food`, { text: aiText });
      setParsedItems(res.data.items.map((item, i) => ({ ...item, _key: i, _edited: false })));
    } catch (e) {
      setNlpError('Could not parse this. Try manual entry below.');
      addToast('AI parsing failed. Try manual entry.', 'error');
    }
    setNlpLoading(false);
  };

  const updateParsedItem = (key, field, val) => {
    setParsedItems(prev => prev.map(p => p._key === key ? { ...p, [field]: val, _edited: true } : p));
  };

  const confirmAll = async () => {
    setLoading(true);
    let logged = 0;
    for (const item of parsedItems) {
      try {
        // Check if food exists in local DB by name match
        const localMatch = foodsData.find(f => f.name.toLowerCase() === item.name.toLowerCase());
        let food_id = item._food_id;

        if (!food_id && !localMatch) {
          // Create new food on backend
          const foodRes = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/meals/create-food`, {
            food_name: item.name,
            category_name: 'Other',
            nutrition: { calories: item.calories, protein: item.protein_g, carbs: item.carbs_g, fat: item.fat_g, sugar: 0, fiber: item.fiber_g || 0 }
          });
          food_id = foodRes.data.food_id;
        } else if (localMatch && !food_id) {
          // Try to find by name in backend
          const found = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/foods?name=${encodeURIComponent(item.name)}`).catch(() => null);
          food_id = found?.data?.[0]?.food_id;
          if (!food_id) {
            const foodRes = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/meals/create-food`, {
              food_name: item.name,
              category_name: 'Other',
              nutrition: { calories: localMatch.calories, protein: localMatch.protein, carbs: localMatch.carbs, fat: localMatch.fat, sugar: 0, fiber: localMatch.fiber || 0 }
            });
            food_id = foodRes.data.food_id;
          }
        }

        if (food_id) {
          await logMeal(food_id, 1, item.meal_type || mealType);
          logged++;
        }
      } catch {}
    }
    setLoading(false);
    if (logged > 0) {
      addToast(`${logged} item${logged > 1 ? 's' : ''} logged successfully! 🎉`, 'success');
      setParsedItems([]);
      setAiText('');
      fetchDashboard();
      loadTodayMeals();
    }
  };

  // ── Manual search typeahead ───────────────────────────────────────────────
  const filteredFoods = searchTerm.length > 0
    ? foodsData.filter(f => f.name.toLowerCase().includes(searchTerm.toLowerCase())).slice(0, 12)
    : [];

  const handleManualLog = async () => {
    if (!selectedFood) return;
    setLoading(true);
    try {
      // upsert food in backend
      const foodRes = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/meals/create-food`, {
        food_name: selectedFood.name,
        category_name: selectedFood.category || 'Other',
        nutrition: { calories: selectedFood.calories, protein: selectedFood.protein, carbs: selectedFood.carbs, fat: selectedFood.fat, sugar: 0, fiber: selectedFood.fiber || 0 }
      });
      await logMeal(foodRes.data.food_id, parseFloat(quantity), mealType);
      addToast(`${selectedFood.name} logged!`, 'success');
      setSelectedFood(null);
      setSearchTerm('');
      setQuantity(1);
      fetchDashboard();
      loadTodayMeals();
    } catch (e) {
      addToast('Failed to log meal', 'error');
    }
    setLoading(false);
  };

  // ── Delete from meal history ───────────────────────────────────────────────
  const handleDelete = async (logId) => {
    await axios.delete(`${process.env.NEXT_PUBLIC_API_URL}/api/meals/${logId}`);
    addToast('Meal removed', 'warning');
    loadTodayMeals();
    fetchDashboard();
  };

  // ── Barcode scanner stub ──────────────────────────────────────────────────
  const handleBarcodeClick = () => {
    addToast('Barcode scanner requires camera access. Feature coming soon!', 'info');
  };

  const mealBg = { BREAKFAST: 'bg-amber-500/20 text-amber-300', LUNCH: 'bg-sky-500/20 text-sky-300', DINNER: 'bg-indigo-500/20 text-indigo-300', SNACK: 'bg-emerald-500/20 text-emerald-300' };

  return (
    <div className="space-y-8 animate-slide-up">

      {/* ── SMART NLP + VOICE ── */}
      <div className="glass-card p-6">
        <h2 className="text-xl font-semibold mb-1 flex items-center gap-3">
          <MessageSquare className="text-indigo-400" /> Smart Meal Parser
        </h2>
        <p className="text-sm text-white/40 mb-6">Describe your meal naturally, or use voice. Claude AI will parse it.</p>

        {/* Input row */}
        <div className="flex gap-3 mb-4">
          <button onClick={toggleListen}
            className={`flex-none p-3 rounded-xl border transition ${isListening ? 'bg-rose-500 border-rose-500 text-white animate-pulse' : 'bg-white/5 border-white/10 text-white/60 hover:border-white/25 hover:text-white'}`}>
            {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>
          <input
            type="text"
            placeholder='Try: "I had 2 idli with sambar and a cup of chai" ...'
            className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 outline-none focus:border-indigo-500/50 transition"
            value={aiText}
            onChange={e => setAiText(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleNLPSubmit()}
          />
          <button onClick={handleBarcodeClick} className="flex-none p-3 rounded-xl bg-white/5 border border-white/10 text-white/40 hover:text-white hover:border-white/25 transition">
            <Camera className="w-5 h-5" />
          </button>
          <button onClick={handleNLPSubmit} disabled={nlpLoading || !aiText.trim()}
            className="flex-none px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 font-semibold text-white disabled:opacity-40 transition min-w-[110px] flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/25">
            {nlpLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Parse →'}
          </button>
        </div>

        {/* Listening indicator */}
        {isListening && (
          <div className="flex items-center gap-2 text-rose-400 text-sm mb-3">
            <div className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
            Listening... speak now
          </div>
        )}

        {/* Error */}
        {nlpError && <p className="text-rose-400 text-sm mb-4">{nlpError}</p>}

        {/* Parsed item cards */}
        {parsedItems.length > 0 && (
          <div className="space-y-3 mt-4">
            <p className="text-sm text-white/50 font-medium">{parsedItems.length} item{parsedItems.length > 1 ? 's' : ''} parsed — review and confirm:</p>
            {parsedItems.map(item => (
              <div key={item._key} className="p-4 bg-white/5 border border-white/10 rounded-xl grid grid-cols-2 md:grid-cols-6 gap-3 items-center">
                <div className="col-span-2 font-medium">{item.name}</div>
                {[
                  { label: 'Calories', field: 'calories' },
                  { label: 'Protein (g)', field: 'protein_g' },
                  { label: 'Carbs (g)', field: 'carbs_g' },
                  { label: 'Fat (g)', field: 'fat_g' },
                ].map(({ label, field }) => (
                  <div key={field} className="flex flex-col gap-1">
                    <label className="text-[10px] text-white/40">{label}</label>
                    <input type="number" value={item[field] || 0}
                      onChange={e => updateParsedItem(item._key, field, parseFloat(e.target.value))}
                      className="w-full bg-white/10 border border-white/10 rounded-lg px-2 py-1.5 text-sm outline-none focus:border-indigo-500/50" />
                  </div>
                ))}
                <button onClick={() => setParsedItems(p => p.filter(x => x._key !== item._key))}
                  className="text-white/30 hover:text-rose-400 transition justify-self-end"><X className="w-4 h-4" /></button>
              </div>
            ))}
            <button onClick={confirmAll} disabled={loading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 font-semibold text-white shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2 disabled:opacity-50 transition">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Check className="w-4 h-4" /> Confirm All & Log</>}
            </button>
          </div>
        )}
      </div>

      {/* ── MANUAL ENTRY ── */}
      <div className="glass-card p-6">
        <h2 className="text-xl font-semibold mb-1 flex items-center gap-3">
          <Apple className="text-emerald-400" /> Manual Entry
        </h2>
        <p className="text-sm text-white/40 mb-6">Search from 120+ foods or enter custom nutrition.</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Food search */}
          <div className="relative">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
              <input type="text" placeholder="Search food database (e.g. Dosa, Chicken, Apple...)"
                className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-3 outline-none focus:border-emerald-500/50 transition"
                value={searchTerm}
                onChange={e => { setSearchTerm(e.target.value); setSelectedFood(null); setShowDropdown(true); }}
                onFocus={() => setShowDropdown(true)}
              />
            </div>
            {showDropdown && filteredFoods.length > 0 && !selectedFood && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-neutral-900 border border-white/10 rounded-xl shadow-2xl z-20 max-h-56 overflow-y-auto">
                {filteredFoods.map(f => (
                  <button key={f.id} onClick={() => { setSelectedFood(f); setSearchTerm(f.name); setShowDropdown(false); }}
                    className="w-full flex items-center justify-between px-4 py-3 hover:bg-white/5 border-b border-white/5 last:border-0 text-left transition">
                    <span className="font-medium text-sm">{f.name}</span>
                    <div className="text-right">
                      <span className="text-emerald-400 font-semibold text-sm">{f.calories} kcal</span>
                      <span className="text-white/30 text-xs ml-2">{f.serving}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Quantity + meal type + log */}
          <div className="flex gap-3">
            <input type="number" step="0.5" min="0.5" value={quantity} onChange={e => setQuantity(e.target.value)}
              className="w-20 bg-white/5 border border-white/10 rounded-xl px-3 py-3 outline-none focus:border-emerald-500/50 text-center" />
            <select value={mealType} onChange={e => setMealTypeAndPersist(e.target.value)}
              className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-3 outline-none focus:border-emerald-500/50 text-sm capitalize">
              {MEAL_TYPES.map(t => <option key={t} value={t}>{t.charAt(0) + t.slice(1).toLowerCase()}</option>)}
            </select>
            <button onClick={handleManualLog} disabled={!selectedFood || loading}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 font-semibold text-white disabled:opacity-40 transition shadow-lg shadow-emerald-500/20 whitespace-nowrap flex items-center gap-2">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Check className="w-4 h-4" /> Log</>}
            </button>
          </div>
        </div>

        {/* Food nutrition preview */}
        {selectedFood && (
          <div className="mt-5 p-4 bg-emerald-500/5 border border-emerald-500/20 rounded-xl animate-slide-up">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-emerald-300">{selectedFood.name}</h3>
              <span className="text-xs text-white/40">{selectedFood.serving}</span>
            </div>
            <div className="grid grid-cols-4 gap-3 text-center">
              {[
                { l: 'Calories', v: Math.round(selectedFood.calories * quantity), u: 'kcal', c: 'text-rose-400' },
                { l: 'Protein',  v: (selectedFood.protein * quantity).toFixed(1),  u: 'g', c: 'text-cyan-400' },
                { l: 'Carbs',    v: (selectedFood.carbs * quantity).toFixed(1),    u: 'g', c: 'text-amber-400' },
                { l: 'Fat',      v: (selectedFood.fat * quantity).toFixed(1),      u: 'g', c: 'text-rose-400' },
              ].map(({ l, v, u, c }) => (
                <div key={l} className="bg-white/5 p-3 rounded-xl">
                  <div className={`text-xl font-bold ${c}`}>{v}</div>
                  <div className="text-[10px] text-white/40">{l} ({u})</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── TODAY'S MEAL HISTORY ── */}
      <div className="glass-card p-6">
        <h2 className="text-xl font-semibold mb-5 flex items-center gap-3">
          <Apple className="text-orange-400" /> Today's Meal History
        </h2>
        {todayMeals.length === 0 ? (
          <p className="text-white/30 text-center py-8">No meals logged yet today.</p>
        ) : (
          <div className="space-y-2">
            {todayMeals.map(m => {
              const n = m.food.nutrition;
              const time = m.log_time ? new Date(m.log_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
              return (
                <div key={m.log_id} className="flex items-center justify-between p-4 bg-white/5 hover:bg-white/8 rounded-xl border border-white/5 transition group">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="font-medium text-sm truncate">{m.food.food_name}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full ${mealBg[m.meal_type]}`}>{m.meal_type}</span>
                    </div>
                    <div className="text-xs text-white/35">
                      {Math.round(n.calories * m.quantity)} kcal · {Math.round(n.protein * m.quantity)}g P · {Math.round(n.carbs * m.quantity)}g C · {Math.round(n.fat * m.quantity)}g F
                      {time && <span className="ml-2">· {time}</span>}
                    </div>
                  </div>
                  <button onClick={() => handleDelete(m.log_id)}
                    className="ml-4 p-2 rounded-lg text-white/20 hover:text-rose-400 hover:bg-rose-500/10 opacity-0 group-hover:opacity-100 transition">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
