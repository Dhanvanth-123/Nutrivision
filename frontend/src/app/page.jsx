'use client';

import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { Activity, Plus, Flame, Brain, User, Bell, LogOut, X } from 'lucide-react';

import Login from '../components/Login';
import DashboardView from '../components/DashboardView';
import LogMealView from '../components/LogMealView';
import AnalyticsView from '../components/AnalyticsView';
import AIChatView from '../components/AIChatView';
import ProfileView from '../components/ProfileView';
import OnboardingWizard from '../components/OnboardingWizard';
import { ToastProvider } from '../components/Toast';
import { useData } from '../context/DataContext';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: Activity },
  { id: 'log',       label: 'Log Meal',  icon: Plus },
  { id: 'analytics', label: 'Analytics', icon: Flame },
  { id: 'ai',        label: 'AI Chat',   icon: Brain },
  { id: 'profile',   label: 'Profile',   icon: User },
];

function AppShell({ user, logout }) {
  const { dashboard, alerts } = useData();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showBell, setShowBell] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const bellRef = useRef(null);

  // Show onboarding on first visit
  useEffect(() => {
    const profile = localStorage.getItem('nutriProfile');
    if (!profile) setShowOnboarding(true);
  }, []);

  // Collect alerts into persistent notification list
  useEffect(() => {
    if (alerts.length > 0) {
      setNotifications(prev => [
        ...alerts.map(a => ({ ...a, id: Date.now() + Math.random(), time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) })),
        ...prev
      ].slice(0, 20));
    }
  }, [alerts]);

  // Close bell dropdown on outside click
  useEffect(() => {
    const handler = (e) => { if (bellRef.current && !bellRef.current.contains(e.target)) setShowBell(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleOnboardingComplete = (profile) => {
    setShowOnboarding(false);
  };

  const todayCals = dashboard?.consumedCalories || 0;
  const hasNew = notifications.length > 0;

  return (
    <div className="min-h-screen text-white selection:bg-rose-500/30">
      
      {/* Onboarding */}
      {showOnboarding && <OnboardingWizard onComplete={handleOnboardingComplete} />}

      {/* ── TOP NAV ── */}
      <nav className="glass-panel sticky top-0 z-50 flex items-center justify-between px-6 py-4">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-rose-500 to-orange-400 flex items-center justify-center shadow-lg shadow-rose-500/30">
            <Activity className="w-5 h-5 text-white" />
          </div>
          <span className="text-lg font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-white/60 hidden sm:block">
            NutriVision AI
          </span>
        </div>

        <div className="flex items-center gap-4">
          {/* Today's calorie badge */}
          {todayCals > 0 && (
            <div className="hidden md:flex items-center gap-1.5 text-xs bg-orange-500/15 border border-orange-500/25 text-orange-300 px-3 py-1.5 rounded-full">
              <Flame className="w-3 h-3" /> {todayCals} kcal today
            </div>
          )}

          {/* Notification bell */}
          <div className="relative" ref={bellRef}>
            <button onClick={() => setShowBell(b => !b)}
              className="relative w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10 transition">
              <Bell className="w-4 h-4 text-white/60" />
              {hasNew && <span className="absolute top-0.5 right-0.5 w-2 h-2 bg-rose-500 rounded-full" />}
            </button>
            {showBell && (
              <div className="absolute right-0 top-12 w-80 bg-neutral-900 border border-white/10 rounded-2xl shadow-2xl z-50 overflow-hidden">
                <div className="px-4 py-3 border-b border-white/8 flex items-center justify-between">
                  <span className="font-semibold text-sm">Notifications</span>
                  <button onClick={() => setNotifications([])} className="text-xs text-white/30 hover:text-white/60">Clear all</button>
                </div>
                <div className="max-h-72 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-white/25 text-sm">No notifications yet</div>
                  ) : (
                    notifications.map(n => (
                      <div key={n.id} className="px-4 py-3 border-b border-white/5 hover:bg-white/5 transition">
                        <div className="font-medium text-sm text-amber-300">{n.title}</div>
                        <div className="text-xs text-white/50 mt-0.5">{n.message}</div>
                        <div className="text-[10px] text-white/25 mt-1">{n.time}</div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* User + logout */}
          <div className="flex items-center gap-2">
            <button onClick={() => setActiveTab('profile')}
              className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition text-sm">
              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-xs font-bold">
                {user.name?.[0]?.toUpperCase() || 'U'}
              </div>
              <span className="text-white/70 hidden lg:block">{user.name}</span>
            </button>
            <button onClick={logout} className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center hover:bg-rose-500/20 hover:border-rose-500/40 hover:text-rose-400 transition">
              <LogOut className="w-4 h-4 text-white/50" />
            </button>
          </div>
        </div>
      </nav>

      {/* ── Floating alerts ── */}
      <div className="fixed top-20 right-4 z-[100] space-y-2 w-80 pointer-events-none">
        {alerts.map((alert, i) => (
          <div key={i} className="pointer-events-auto animate-slide-up bg-red-500/20 border border-red-500/50 p-4 rounded-xl shadow-2xl backdrop-blur-md">
            <h4 className="font-bold text-red-200 text-sm">{alert.title}</h4>
            <p className="text-xs text-red-100/70 mt-0.5">{alert.message}</p>
          </div>
        ))}
      </div>

      {/* ── MAIN LAYOUT ── */}
      <div className="max-w-7xl mx-auto px-4 pb-24 md:pb-8 pt-8 flex gap-8">
        
        {/* Desktop Sidebar */}
        <aside className="hidden md:flex flex-col gap-2 w-52 flex-shrink-0">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <SidebarButton
              key={id}
              active={activeTab === id}
              icon={<Icon className="w-5 h-5" />}
              label={label}
              badge={id === 'dashboard' && todayCals > 0 ? `${todayCals} kcal` : null}
              onClick={() => setActiveTab(id)}
            />
          ))}
        </aside>

        {/* Content */}
        <main className="flex-1 min-w-0">
          {activeTab === 'dashboard' && <DashboardView />}
          {activeTab === 'log'       && <LogMealView />}
          {activeTab === 'analytics' && <AnalyticsView />}
          {activeTab === 'ai'        && <AIChatView />}
          {activeTab === 'profile'   && <ProfileView />}
        </main>
      </div>

      {/* ── MOBILE BOTTOM TAB BAR ── */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 glass-panel flex border-t border-white/10">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setActiveTab(id)}
            className={`flex-1 flex flex-col items-center gap-0.5 py-3 transition ${activeTab === id ? 'text-rose-400' : 'text-white/35 hover:text-white/60'}`}>
            <Icon className="w-5 h-5" />
            <span className="text-[9px] font-medium">{label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export default function MainApp() {
  const { user, logout, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-950">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-rose-500 to-orange-400 flex items-center justify-center animate-pulse">
            <Activity className="w-7 h-7 text-white" />
          </div>
          <p className="text-white/30 text-sm">Loading NutriVision...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <ToastProvider>
        <Login />
      </ToastProvider>
    );
  }

  return (
    <ToastProvider>
      <AppShell user={user} logout={logout} />
    </ToastProvider>
  );
}

function SidebarButton({ icon, label, active, onClick, badge }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-200 text-left group
        ${active
          ? 'bg-gradient-to-r from-rose-500/20 to-orange-500/10 border border-rose-500/30 text-white shadow-lg'
          : 'hover:bg-white/5 text-white/50 hover:text-white border border-transparent'
        }`}
    >
      <div className="flex items-center gap-3">
        <span className={active ? 'text-rose-400' : 'text-white/40 group-hover:text-white/70 transition'}>{icon}</span>
        <span className="font-medium text-sm">{label}</span>
      </div>
      {badge && (
        <span className="text-[10px] px-2 py-0.5 bg-orange-500/20 border border-orange-500/30 text-orange-300 rounded-full font-medium">
          {badge}
        </span>
      )}
    </button>
  );
}
