import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, Key, User, Sparkles } from 'lucide-react';
import { useAuth } from '../services/authContext';

export const Login: React.FC = () => {
  const { login, error } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) return;

    try {
      setSubmitting(true);
      const success = await login(username, password);
      if (success) {
        navigate('/');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickPrefill = async () => {
    setUsername('jane_doe');
    setPassword('password123');
    
    // Automatically submit standard credentials
    try {
      setSubmitting(true);
      const success = await login('jane_doe', 'password123');
      if (success) {
        navigate('/');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#040711] flex items-center justify-center p-4 font-sans relative overflow-hidden">
      {/* Background glow graphics */}
      <div className="absolute top-1/4 left-1/4 h-72 w-72 rounded-full bg-cyan-950/20 blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 h-72 w-72 rounded-full bg-blue-950/20 blur-3xl pointer-events-none"></div>

      <div className="w-full max-w-md bg-[#070b16]/80 border border-slate-800 rounded-2xl shadow-2xl p-8 z-10 backdrop-filter backdrop-blur-md">
        {/* Terminal Header */}
        <div className="flex flex-col items-center text-center gap-2 mb-8">
          <div className="h-12 w-12 rounded-xl bg-gradient-to-r from-blue-900/40 to-cyan-900/40 border border-cyan-500/30 flex items-center justify-center text-cyber-accent">
            <ShieldAlert className="h-6 w-6 animate-pulse" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-wider text-slate-100">SENTRY CONSOLE</h1>
            <p className="text-[10px] text-cyan-400 font-mono tracking-widest uppercase mt-0.5">
              Secure Digital Forensics Login
            </p>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-3 bg-red-950/20 border border-red-500/30 text-red-400 rounded-lg text-xs leading-normal flex items-start gap-2.5 mb-6">
            <ShieldAlert className="h-4 w-4 shrink-0 text-red-500 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-[10px] font-mono text-slate-400 uppercase flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-cyan-400" />
              Username:
            </label>
            <input 
              type="text" 
              required
              placeholder="jane_doe"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 focus:border-cyan-500 focus:outline-none rounded-lg text-xs text-slate-200"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-mono text-slate-400 uppercase flex items-center gap-1.5">
              <Key className="h-3.5 w-3.5 text-cyan-400" />
              Security Password:
            </label>
            <input 
              type="password" 
              required
              placeholder="••••••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 focus:border-cyan-500 focus:outline-none rounded-lg text-xs text-slate-200 font-mono"
            />
          </div>

          <button 
            type="submit"
            disabled={submitting}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-slate-950 font-bold rounded-lg text-xs transition-all disabled:opacity-50 mt-2"
          >
            AUTHORIZE SESSION
          </button>
        </form>

        {/* Separator */}
        <div className="relative my-6 flex items-center justify-center">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-850"></div>
          </div>
          <span className="relative bg-[#070b16] px-3 text-[10px] font-mono text-slate-500 uppercase tracking-widest">
            OR
          </span>
        </div>

        {/* Quick prefill credentials */}
        <button 
          onClick={handleQuickPrefill}
          disabled={submitting}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-[#0d1322] border border-slate-800 hover:border-cyan-500/50 hover:bg-slate-900 text-cyan-400 text-xs font-semibold rounded-lg transition-all"
        >
          <Sparkles className="h-3.5 w-3.5 text-cyan-400 animate-bounce" />
          QUICK BYPASS (AGENT JANE DOE)
        </button>
        
        <p className="text-[10px] text-slate-500 font-mono text-center mt-6">
          * Lead Investigator sandbox profile will auto-seed and login.
        </p>
      </div>
    </div>
  );
};
