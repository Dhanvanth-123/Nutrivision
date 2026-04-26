'use client';
import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useData } from '../context/DataContext';
import { Brain, Send, Loader2 } from 'lucide-react';

const QUICK_PROMPTS = [
  "What should I eat for dinner?",
  "Am I hitting my protein goal?",
  "Suggest a healthy Indian snack",
  "How many calories in 2 dosas?",
];

const INITIAL_MSG = {
  text: "Hello! I'm NutriVision AI 🌿 Your personal nutrition assistant. Ask me anything about your diet, Indian foods, weight goals, or what to eat next!",
  type: 'ai',
  time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
};

export default function AIChatView() {
  const { dashboard } = useData();
  const [messages, setMessages] = useState([INITIAL_MSG]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async (text = input) => {
    if (!text.trim()) return;
    const userText = text.trim();
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    setMessages(prev => [...prev, { text: userText, type: 'user', time }]);
    setInput('');
    setLoading(true);

    try {
      // Send chat history (excluding initial greeting) so Claude has multi-turn context
      const history = messages.filter(m => m.type !== 'ai' || m !== INITIAL_MSG);
      const res = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/ai/chat`, {
        message: userText,
        history
      });
      const aiTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setMessages(prev => [...prev, { text: res.data.reply, type: 'ai', time: aiTime }]);
    } catch {
      setMessages(prev => [...prev, { text: "Sorry, I couldn't process that right now. Please try again!", type: 'ai', time }]);
    }
    setLoading(false);
  };

  return (
    <div className="glass-card flex flex-col animate-zoom-in overflow-hidden" style={{ height: 'calc(100vh - 180px)', minHeight: 500 }}>
      
      {/* Header */}
      <div className="p-5 border-b border-white/8 flex items-center gap-3 flex-shrink-0">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/25">
          <Brain className="w-5 h-5 text-white" />
        </div>
        <div>
          <h2 className="font-semibold">NutriVision AI Assistant</h2>
          <p className="text-xs text-emerald-400 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" /> Online
          </p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {messages.map((m, i) => <ChatMessage key={i} {...m} />)}
        
        {/* Typing indicator */}
        {loading && (
          <div className="flex justify-start">
            <div className="max-w-[70%] p-4 rounded-2xl rounded-tl-none bg-white/8 border border-white/8">
              <div className="flex gap-1 items-center h-5">
                {[0,1,2].map(i => <div key={i} className="typing-dot w-2 h-2 rounded-full bg-indigo-400" />)}
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick prompts */}
      <div className="px-5 pb-3 flex gap-2 flex-wrap flex-shrink-0 border-t border-white/5 pt-3">
        {QUICK_PROMPTS.map((p, i) => (
          <button key={i} onClick={() => sendMessage(p)} disabled={loading}
            className="text-xs px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-white/50 hover:text-white hover:border-indigo-500/50 hover:bg-indigo-500/10 transition whitespace-nowrap">
            {p}
          </button>
        ))}
      </div>

      {/* Input bar */}
      <div className="p-4 border-t border-white/8 flex gap-3 flex-shrink-0">
        <input
          type="text"
          placeholder="Ask about your diet, calories, Indian foods..."
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && !loading && sendMessage()}
          className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 outline-none focus:border-indigo-500/50 transition text-sm"
        />
        <button onClick={() => sendMessage()} disabled={loading || !input.trim()}
          className="p-3 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white disabled:opacity-40 transition shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 min-w-[48px] flex items-center justify-center">
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
        </button>
      </div>
    </div>
  );
}

function ChatMessage({ text, type, time }) {
  const isAI = type === 'ai';
  return (
    <div className={`flex flex-col gap-1 ${isAI ? 'items-start' : 'items-end'} animate-fade-in`}>
      <div className={`max-w-[78%] p-4 rounded-2xl text-sm leading-relaxed ${
        isAI
          ? 'bg-white/8 border border-white/8 rounded-tl-none text-white/90'
          : 'bg-gradient-to-br from-indigo-500 to-violet-600 text-white rounded-tr-none shadow-lg shadow-indigo-500/20'
      }`}>
        {text}
      </div>
      {time && <span className="text-[10px] text-white/20 px-1">{time}</span>}
    </div>
  );
}
