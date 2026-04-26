'use client';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Activity } from 'lucide-react';

export default function Login() {
  const { login, register } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [form, setForm] = useState({
    email: '', password: '', name: '', age: 25, gender: 'MALE', weight: 70, height: 175
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (isLogin) {
        await login(form.email, form.password);
      } else {
        await register(form);
      }
    } catch(err) {
      alert(err.response?.data?.error || "Error occurred");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-neutral-900 via-neutral-800 to-black text-white p-4">
      <div className="glass-card max-w-md w-full p-8 border border-white/20">
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-rose-500 to-orange-400 flex items-center justify-center mb-4">
             <Activity className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-2xl font-bold">{isLogin ? 'Welcome Back' : 'Create Account'}</h2>
          <p className="text-white/60 text-sm mt-2">{isLogin ? 'Enter your details to track your health' : 'Join NutriVision AI today'}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <>
              <input type="text" placeholder="Full Name" required value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 outline-none" />
              <div className="grid grid-cols-2 gap-4">
                <input type="number" placeholder="Age" required value={form.age} onChange={e => setForm({...form, age: parseInt(e.target.value)})} className="bg-white/5 border border-white/10 rounded-xl px-4 py-3 outline-none" />
                <select value={form.gender} onChange={e => setForm({...form, gender: e.target.value})} className="bg-[#2a2a2a] border border-white/10 rounded-xl px-4 py-3 outline-none">
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                </select>
                <input type="number" placeholder="Weight (kg)" required value={form.weight} onChange={e => setForm({...form, weight: parseFloat(e.target.value)})} className="bg-white/5 border border-white/10 rounded-xl px-4 py-3 outline-none" />
                <input type="number" placeholder="Height (cm)" required value={form.height} onChange={e => setForm({...form, height: parseFloat(e.target.value)})} className="bg-white/5 border border-white/10 rounded-xl px-4 py-3 outline-none" />
              </div>
            </>
          )}
          <input type="email" placeholder="Email" required value={form.email} onChange={e => setForm({...form, email: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 outline-none" />
          <input type="password" placeholder="Password" required value={form.password} onChange={e => setForm({...form, password: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 outline-none" />
          
          <button type="submit" className="w-full bg-gradient-to-r from-rose-500 to-orange-500 hover:from-rose-600 hover:to-orange-600 text-white font-semibold py-3 rounded-xl transition shadow-lg shadow-rose-500/20">
            {isLogin ? 'Sign In' : 'Register'}
          </button>
        </form>

        <p className="text-center mt-6 text-white/50 text-sm cursor-pointer hover:text-white" onClick={() => setIsLogin(!isLogin)}>
          {isLogin ? "Don't have an account? Sign up" : "Already have an account? Log in"}
        </p>
      </div>
    </div>
  );
}
