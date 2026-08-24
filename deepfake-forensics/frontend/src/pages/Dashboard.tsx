import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Briefcase, 
  Film, 
  ShieldAlert, 
  TrendingUp, 
  Clock, 
  ArrowRight,
  AlertTriangle,
  Sparkles
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  AreaChart, 
  Area,
  Cell
} from 'recharts';
import { caseService, Case } from '../services/api';

export const Dashboard: React.FC = () => {
  const [cases, setCases] = useState<Case[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const data = await caseService.list();
        setCases(data);
      } catch (err: any) {
        console.error(err);
        setError('Failed to fetch dashboard intelligence. Is the API backend running?');
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, []);

  // Compute live aggregates from database records
  const stats = React.useMemo(() => {
    let totalMedia = 0;
    let deepfakesCount = 0;
    let highRiskCount = 0;
    
    cases.forEach(c => {
      totalMedia += c.evidence.length;
      if (c.priority === 'HIGH' || c.priority === 'CRITICAL') {
        highRiskCount++;
      }
      c.evidence.forEach(ev => {
        if (ev.analyses && ev.analyses.length > 0) {
          const latest = ev.analyses[0];
          if (latest.verdict === 'LIKELY_AI_GENERATED') {
            deepfakesCount++;
          }
        }
      });
    });

    return {
      totalCases: cases.length,
      mediaAnalyzed: totalMedia,
      deepfakesDetected: deepfakesCount,
      highRiskCases: highRiskCount
    };
  }, [cases]);

  // Dynamic Chart Data: Status Distributions
  const statusChartData = React.useMemo(() => {
    const counts: Record<string, number> = {
      'OPEN': 0,
      'UNDER REVIEW': 0,
      'CONFIRMED': 0,
      'DISMISSED': 0,
      'CLOSED': 0
    };
    cases.forEach(c => {
      if (c.status in counts) {
        counts[c.status]++;
      }
    });
    return Object.keys(counts).map(key => ({
      name: key,
      count: counts[key]
    }));
  }, [cases]);

  // Dynamic Chart Data: Detection Timeline
  const timelineChartData = React.useMemo(() => {
    const sortedEvidence = cases
      .flatMap(c => c.evidence)
      .filter(ev => ev.analyses && ev.analyses.length > 0)
      .map(ev => {
        const latest = ev.analyses![0];
        return {
          date: new Date(latest.analysis_timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' }),
          score: latest.overall_score * 100
        };
      })
      .slice(-8); // take last 8 analyzed items

    if (sortedEvidence.length === 0) {
      // Dummy baseline if empty to render a nice initial chart line
      return [
        { date: 'Aug 18', score: 20 },
        { date: 'Aug 19', score: 35 },
        { date: 'Aug 20', score: 15 },
        { date: 'Aug 21', score: 92 },
        { date: 'Aug 22', score: 45 },
        { date: 'Aug 23', score: 88 }
      ];
    }
    return sortedEvidence;
  }, [cases]);

  // Live Alerts based on Deepfakes and High Priorities
  const alerts = React.useMemo(() => {
    const list: any[] = [];
    cases.forEach(c => {
      c.evidence.forEach(ev => {
        if (ev.analyses && ev.analyses.length > 0) {
          const latest = ev.analyses[0];
          if (latest.overall_score > 0.8) {
            list.push({
              id: `${c.id}-${ev.id}`,
              caseId: c.id,
              caseNumber: c.case_number,
              title: c.title,
              mediaName: ev.filename,
              score: latest.overall_score,
              timestamp: latest.analysis_timestamp
            });
          }
        }
      });
    });
    // Sort latest first
    return list.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).slice(0, 4);
  }, [cases]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh] gap-4">
        <div className="h-10 w-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-xs font-mono text-cyan-400 uppercase tracking-widest">LOADING FORENSIC INTEL...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh] gap-4 max-w-lg mx-auto text-center">
        <ShieldAlert className="h-12 w-12 text-red-500 animate-pulse" />
        <h3 className="font-bold text-lg text-slate-100">Sandboxed Database Link Error</h3>
        <p className="text-sm text-slate-400 leading-relaxed">{error}</p>
        <button 
          onClick={() => window.location.reload()}
          className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-xs font-semibold font-mono text-cyan-400 mt-2"
        >
          RETRY CONNECTION
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Page Title Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-100">Forensics Intelligence Terminal</h1>
          <p className="text-xs text-slate-400 font-mono mt-1">REAL-TIME MULTI-MODAL SYNTHETIC MEDIA VERIFICATION</p>
        </div>
        
        {/* Quick Seeding Banner if empty */}
        {cases.length === 0 && (
          <div className="bg-amber-950/20 border border-amber-800/40 rounded-lg p-2.5 flex items-center gap-3">
            <Sparkles className="h-4 w-4 text-amber-400" />
            <span className="text-[11px] text-amber-300">Terminal is empty. Seed a demo case using the sidebar button.</span>
          </div>
        )}
      </div>

      {/* Aggregate Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Stats card 1 */}
        <div className="p-6 rounded-xl border border-slate-800 bg-[#090f1d]/50 flex items-center justify-between shadow-lg">
          <div className="space-y-1">
            <span className="text-[11px] font-mono text-slate-400 uppercase tracking-widest">Active Cases</span>
            <h2 className="text-3xl font-bold font-mono text-slate-100">{stats.totalCases}</h2>
          </div>
          <div className="h-12 w-12 rounded-lg bg-blue-950/40 border border-blue-500/20 flex items-center justify-center text-blue-400">
            <Briefcase className="h-6 w-6" />
          </div>
        </div>

        {/* Stats card 2 */}
        <div className="p-6 rounded-xl border border-slate-800 bg-[#090f1d]/50 flex items-center justify-between shadow-lg">
          <div className="space-y-1">
            <span className="text-[11px] font-mono text-slate-400 uppercase tracking-widest">Scanned Media</span>
            <h2 className="text-3xl font-bold font-mono text-slate-100">{stats.mediaAnalyzed}</h2>
          </div>
          <div className="h-12 w-12 rounded-lg bg-cyan-950/40 border border-cyan-500/20 flex items-center justify-center text-cyber-accent">
            <Film className="h-6 w-6" />
          </div>
        </div>

        {/* Stats card 3 */}
        <div className="p-6 rounded-xl border border-slate-800 bg-[#090f1d]/50 flex items-center justify-between shadow-lg">
          <div className="space-y-1">
            <span className="text-[11px] font-mono text-slate-400 uppercase tracking-widest">AI Detections</span>
            <h2 className="text-3xl font-bold font-mono text-red-400">{stats.deepfakesDetected}</h2>
          </div>
          <div className="h-12 w-12 rounded-lg bg-red-950/40 border border-red-500/20 flex items-center justify-center text-red-400">
            <ShieldAlert className="h-6 w-6" />
          </div>
        </div>

        {/* Stats card 4 */}
        <div className="p-6 rounded-xl border border-slate-800 bg-[#090f1d]/50 flex items-center justify-between shadow-lg">
          <div className="space-y-1">
            <span className="text-[11px] font-mono text-slate-400 uppercase tracking-widest">High-Risk Cases</span>
            <h2 className="text-3xl font-bold font-mono text-amber-500">{stats.highRiskCases}</h2>
          </div>
          <div className="h-12 w-12 rounded-lg bg-amber-950/40 border border-amber-500/20 flex items-center justify-center text-amber-500">
            <TrendingUp className="h-6 w-6" />
          </div>
        </div>
      </div>

      {/* Analytics Charts section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Score Over Time */}
        <div className="lg:col-span-2 p-6 rounded-xl border border-slate-800 bg-[#090f1d]/50 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-semibold text-sm uppercase tracking-wider text-slate-200">Deepfake Probability Timeline</h3>
            <span className="text-[10px] font-mono bg-cyan-950/30 text-cyan-400 border border-cyan-800 px-2 py-0.5 rounded">
              LATEST SCAN SCORES
            </span>
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timelineChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="scoreColor" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" stroke="#475569" fontSize={10} fontStyle="italic" />
                <YAxis stroke="#475569" fontSize={10} domain={[0, 100]} unit="%" />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: 8 }}
                  labelStyle={{ color: '#94a3b8', fontSize: 11 }}
                  itemStyle={{ color: '#00d2ff', fontSize: 11 }}
                  formatter={(value: any) => [`${parseFloat(value).toFixed(1)}%`, 'AI Probability']}
                />
                <Area type="monotone" dataKey="score" stroke="#00d2ff" strokeWidth={2} fillOpacity={1} fill="url(#scoreColor)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Case Status Distribution */}
        <div className="p-6 rounded-xl border border-slate-800 bg-[#090f1d]/50 space-y-4">
          <h3 className="font-semibold text-sm uppercase tracking-wider text-slate-200">Investigations Volume</h3>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusChartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <XAxis dataKey="name" stroke="#475569" fontSize={9} />
                <YAxis stroke="#475569" fontSize={10} allowDecimals={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: 8 }}
                  itemStyle={{ color: '#38bdf8', fontSize: 11 }}
                />
                <Bar dataKey="count" fill="#38bdf8" radius={[4, 4, 0, 0]}>
                  {statusChartData.map((entry, index) => {
                    let color = '#3b82f6';
                    if (entry.name === 'CONFIRMED') color = '#ef4444';
                    else if (entry.name === 'UNDER REVIEW') color = '#f59e0b';
                    else if (entry.name === 'CLOSED') color = '#10b981';
                    return <Cell key={`cell-${index}`} fill={color} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Investigations & Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Cases list table */}
        <div className="lg:col-span-2 p-6 rounded-xl border border-slate-800 bg-[#090f1d]/50 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-semibold text-sm uppercase tracking-wider text-slate-200">Recent Investigations</h3>
            <Link to="/cases" className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1">
              VIEW ALL <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-mono">
                  <th className="py-3 px-2 font-normal">Case Ref</th>
                  <th className="py-3 px-2 font-normal">Case Title</th>
                  <th className="py-3 px-2 font-normal">Priority</th>
                  <th className="py-3 px-2 font-normal">Status</th>
                  <th className="py-3 px-2 font-normal">Media Items</th>
                  <th className="py-3 px-2 font-normal">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {cases.slice(0, 5).map(c => {
                  let badgeColor = 'bg-slate-900 border-slate-800 text-slate-400';
                  if (c.priority === 'CRITICAL' || c.priority === 'HIGH') {
                    badgeColor = 'bg-red-950 border-red-500/30 text-red-400';
                  } else if (c.priority === 'MEDIUM') {
                    badgeColor = 'bg-amber-950 border-amber-500/30 text-amber-400';
                  }

                  let statusColor = 'bg-slate-900 border-slate-800 text-slate-400';
                  if (c.status === 'CONFIRMED') statusColor = 'bg-red-950/40 border-red-500/20 text-red-500';
                  else if (c.status === 'UNDER REVIEW') statusColor = 'bg-amber-950/40 border-amber-500/20 text-amber-500';
                  else if (c.status === 'OPEN') statusColor = 'bg-blue-950/40 border-blue-500/20 text-blue-400';

                  return (
                    <tr key={c.id} className="hover:bg-slate-900/30">
                      <td className="py-3 px-2 font-mono text-cyan-400 font-bold">{c.case_number}</td>
                      <td className="py-3 px-2 font-semibold truncate max-w-[200px]">{c.title}</td>
                      <td className="py-3 px-2">
                        <span className={`px-2 py-0.5 border text-[10px] font-bold rounded ${badgeColor}`}>
                          {c.priority}
                        </span>
                      </td>
                      <td className="py-3 px-2">
                        <span className={`px-2 py-0.5 border text-[10px] rounded ${statusColor}`}>
                          {c.status}
                        </span>
                      </td>
                      <td className="py-3 px-2 font-mono">{c.evidence.length} file(s)</td>
                      <td className="py-3 px-2">
                        <Link 
                          to={`/cases/${c.id}`} 
                          className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 hover:border-cyan-500 rounded transition-all"
                        >
                          INSPECT
                        </Link>
                      </td>
                    </tr>
                  );
                })}
                {cases.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500 font-mono">
                      No case records active in sandbox database.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* High Risk Alerts */}
        <div className="p-6 rounded-xl border border-slate-800 bg-[#090f1d]/50 space-y-4">
          <h3 className="font-semibold text-sm uppercase tracking-wider text-slate-200 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-red-500 animate-pulse" />
            Critical Threats
          </h3>
          
          <div className="space-y-4">
            {alerts.map(alert => (
              <div key={alert.id} className="p-3 bg-red-950/20 border border-red-900/40 rounded-lg flex flex-col gap-1 text-xs">
                <div className="flex justify-between items-center font-mono">
                  <span className="text-[10px] text-red-400 font-bold tracking-wider">{alert.caseNumber}</span>
                  <span className="text-[10px] text-slate-500">
                    {new Date(alert.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <h4 className="font-semibold text-slate-200 text-xs truncate">{alert.title}</h4>
                <p className="text-slate-400 truncate text-[11px]">Media: {alert.mediaName}</p>
                <div className="flex justify-between items-center mt-2 border-t border-red-950/50 pt-2 text-[10px] font-mono">
                  <span className="text-slate-400">Deepfake probability:</span>
                  <span className="text-red-400 font-bold font-mono">{(alert.score * 100).toFixed(1)}%</span>
                </div>
              </div>
            ))}

            {alerts.length === 0 && (
              <div className="py-8 text-center text-slate-500 font-mono flex flex-col justify-center items-center gap-2">
                <Clock className="h-5 w-5 text-slate-600" />
                <span className="text-xs">No active high-risk alerts.</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
