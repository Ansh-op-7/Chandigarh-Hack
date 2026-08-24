import React, { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { 
  ShieldAlert, 
  LayoutDashboard, 
  Briefcase, 
  FolderPlus, 
  AlertTriangle, 
  FileText,
  User,
  Activity,
  Play,
  LogOut
} from 'lucide-react';
import { demoService } from '../services/api';
import { useAuth } from '../services/authContext';

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [seeding, setSeeding] = useState(false);
  const [seedError, setSeedError] = useState<string | null>(null);

  const handleSeedDemo = async () => {
    try {
      setSeeding(true);
      setSeedError(null);
      const res = await demoService.seed();
      if (res.case_id) {
        // Redirect directly to the seeded case details page
        navigate(`/cases/${res.case_id}`);
      }
    } catch (err: any) {
      console.error(err);
      setSeedError(err.response?.data?.detail || 'Seeding failed. Is the backend running?');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="flex h-screen bg-[#040711] text-slate-100 overflow-hidden font-sans">
      {/* Sidebar */}
      <aside className="w-64 border-r border-slate-800 bg-[#070b16] flex flex-col justify-between">
        <div>
          {/* Brand header */}
          <div className="h-16 flex items-center px-6 border-b border-slate-800 gap-3">
            <ShieldAlert className="h-6 w-6 text-cyber-accent animate-pulse" />
            <span className="font-bold text-lg tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">
              SENTRY
            </span>
            <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 border border-cyan-800 text-cyber-accent bg-cyan-950/20 rounded">
              v1.0
            </span>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1">
            <NavLink 
              to="/" 
              className={({ isActive }) => 
                `flex items-center gap-3 px-4 py-3 rounded-lg text-sm transition-all duration-200 ${
                  isActive 
                    ? 'bg-gradient-to-r from-blue-900/40 to-cyan-900/20 border-l-2 border-cyber-accent text-cyan-400 font-medium' 
                    : 'text-slate-400 hover:bg-slate-900/50 hover:text-slate-200'
                }`
              }
            >
              <LayoutDashboard className="h-4 w-4" />
              <span>Dashboard</span>
            </NavLink>

            <NavLink 
              to="/cases" 
              className={({ isActive }) => 
                `flex items-center gap-3 px-4 py-3 rounded-lg text-sm transition-all duration-200 ${
                  isActive 
                    ? 'bg-gradient-to-r from-blue-900/40 to-cyan-900/20 border-l-2 border-cyber-accent text-cyan-400 font-medium' 
                    : 'text-slate-400 hover:bg-slate-900/50 hover:text-slate-200'
                }`
              }
            >
              <Briefcase className="h-4 w-4" />
              <span>Cases</span>
            </NavLink>

            <NavLink 
              to="/analyze" 
              className={({ isActive }) => 
                `flex items-center gap-3 px-4 py-3 rounded-lg text-sm transition-all duration-200 ${
                  isActive 
                    ? 'bg-gradient-to-r from-blue-900/40 to-cyan-900/20 border-l-2 border-cyber-accent text-cyan-400 font-medium' 
                    : 'text-slate-400 hover:bg-slate-900/50 hover:text-slate-200'
                }`
              }
            >
              <FolderPlus className="h-4 w-4" />
              <span>Analyze Media</span>
            </NavLink>

            <NavLink 
              to="/alerts" 
              className={({ isActive }) => 
                `flex items-center gap-3 px-4 py-3 rounded-lg text-sm transition-all duration-200 ${
                  isActive 
                    ? 'bg-gradient-to-r from-blue-900/40 to-cyan-900/20 border-l-2 border-cyber-accent text-cyan-400 font-medium' 
                    : 'text-slate-400 hover:bg-slate-900/50 hover:text-slate-200'
                }`
              }
            >
              <AlertTriangle className="h-4 w-4" />
              <span className="flex-1">Alerts</span>
              <span className="bg-red-950 border border-red-500 text-red-500 font-mono text-[10px] px-1.5 py-0.2 rounded-full font-bold">
                HIGH
              </span>
            </NavLink>
          </nav>
        </div>

        {/* Sidebar Footer (Demo data triggers) */}
        <div className="p-4 border-t border-slate-800 space-y-3 bg-[#0a0f21]/40">
          <div className="text-[11px] font-mono text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
            <Activity className="h-3 w-3 text-cyan-400" />
            System Control
          </div>
          
          <button 
            onClick={handleSeedDemo}
            disabled={seeding}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-amber-600 hover:bg-amber-500 disabled:bg-slate-800 text-slate-950 rounded-lg text-xs font-semibold tracking-wide transition-all shadow-md hover:shadow-amber-500/10"
          >
            <Play className="h-3 w-3 fill-slate-950" />
            {seeding ? 'SEEDING CASE...' : 'LOAD DEMO CASE'}
          </button>
          
          {seedError && (
            <p className="text-[9px] text-red-400 font-mono leading-tight">{seedError}</p>
          )}

          <p className="text-[10px] text-slate-500 font-mono leading-relaxed">
            * Seeding installs high-risk deepfake sample records.
          </p>
        </div>
      </aside>

      {/* Main Workspace Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-16 border-b border-slate-800 bg-[#070b16] px-8 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping"></span>
            <span className="text-xs font-mono tracking-wider text-slate-400">FORENSIC ENGINE ONLINE</span>
          </div>

          {/* Investigator Profile */}
          <div className="flex items-center gap-4">
            <div className="flex flex-col items-end">
              <span className="text-xs font-semibold text-slate-200">{user?.full_name || 'Agent Jane Doe'}</span>
              <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest">{user?.role || 'Lead Forensic Agent'}</span>
            </div>
            <div className="h-8 w-8 rounded-full border border-slate-700 bg-slate-900 flex items-center justify-center text-slate-300">
              <User className="h-4 w-4" />
            </div>
            <button 
              onClick={() => {
                logout();
                navigate('/login');
              }}
              className="p-1.5 border border-red-950/40 bg-red-950/20 text-red-400 hover:bg-red-500 hover:text-slate-950 rounded-lg transition-all"
              title="Logout session"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Dynamic Page Content */}
        <main className="flex-1 overflow-y-auto p-8 relative">
          {children}
        </main>
      </div>
    </div>
  );
};
