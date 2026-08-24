import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  AlertTriangle, 
  ShieldAlert, 
  Check, 
  Layers, 
  Fingerprint, 
  Calendar,
  ExternalLink
} from 'lucide-react';
import { caseService, Case } from '../services/api';

interface ForensicAlert {
  id: string;
  caseId: number;
  caseNumber: string;
  caseTitle: string;
  evidenceId: number;
  mediaName: string;
  score: number;
  verdict: string;
  c2paStatus: string;
  reason: string;
  timestamp: string;
  reviewed: boolean;
}

export const Alerts: React.FC = () => {
  const [cases, setCases] = useState<Case[]>([]);
  const [alerts, setAlerts] = useState<ForensicAlert[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Local reviewed tracking to make button action fully functional
  const [reviewedAlertIds, setReviewedAlertIds] = useState<Set<string>>(new Set());

  const fetchAlertData = async () => {
    try {
      setLoading(true);
      const data = await caseService.list();
      setCases(data);
      
      const alertList: ForensicAlert[] = [];
      data.forEach(c => {
        c.evidence.forEach(ev => {
          if (ev.analyses && ev.analyses.length > 0) {
            const latest = ev.analyses[0];
            const hasC2pa = ev.provenance ? ev.provenance.c2pa_status : 'UNKNOWN';
            
            // Trigger 1: High AI Score
            if (latest.overall_score > 0.8) {
              alertList.push({
                id: `ai-${c.id}-${ev.id}`,
                caseId: c.id,
                caseNumber: c.case_number,
                caseTitle: c.title,
                evidenceId: ev.id,
                mediaName: ev.filename,
                score: latest.overall_score,
                verdict: latest.verdict,
                c2paStatus: hasC2pa,
                reason: 'AI-Generated likelihood exceeds critical baseline threshold (80%).',
                timestamp: latest.analysis_timestamp,
                reviewed: false
              });
            }

            // Trigger 2: Provenance Inconsistency
            if (hasC2pa === 'INCONSISTENT' || (hasC2pa === 'MISSING' && latest.overall_score > 0.6)) {
              alertList.push({
                id: `prov-${c.id}-${ev.id}`,
                caseId: c.id,
                caseNumber: c.case_number,
                caseTitle: c.title,
                evidenceId: ev.id,
                mediaName: ev.filename,
                score: latest.overall_score,
                verdict: latest.verdict,
                c2paStatus: hasC2pa,
                reason: hasC2pa === 'INCONSISTENT' 
                  ? 'C2PA/EXIF record mismatch detected. File container has editing software headers.' 
                  : 'C2PA credentials missing on an active suspicious asset.',
                timestamp: latest.analysis_timestamp,
                reviewed: false
              });
            }
          }
        });
      });
      
      // Sort newest first
      setAlerts(alertList.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlertData();
  }, []);

  const handleMarkReviewed = (alertId: string) => {
    setReviewedAlertIds(prev => {
      const next = new Set(prev);
      if (next.has(alertId)) {
        next.delete(alertId);
      } else {
        next.add(alertId);
      }
      return next;
    });
  };

  const activeAlerts = alerts.filter(a => !reviewedAlertIds.has(a.id));
  const resolvedAlerts = alerts.filter(a => reviewedAlertIds.has(a.id));

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Title */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-100 flex items-center gap-2">
          <AlertTriangle className="h-6 w-6 text-red-500 animate-pulse" />
          Threat Alerts Center
        </h1>
        <p className="text-xs text-slate-400 font-mono mt-1">HIGH-RISK DETECTIONS & EXIF PROVENANCE CONFLICTS</p>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <div className="h-8 w-8 border-3 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-xs font-mono text-cyan-400">SCANNING DB ALERTS...</span>
        </div>
      ) : alerts.length === 0 ? (
        <div className="p-8 text-center bg-[#090f1d]/20 border border-slate-800 rounded-xl">
          <p className="text-xs text-slate-500 font-mono">No active high-risk alerts detected in sandboxed case files.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Active Alerts List (2 Cols) */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="font-semibold text-xs text-slate-300 uppercase font-mono flex items-center gap-2">
              <ShieldAlert className="h-4.5 w-4.5 text-red-500" />
              Active Critical Triggers ({activeAlerts.length})
            </h3>

            <div className="space-y-4">
              {activeAlerts.map(alert => (
                <div 
                  key={alert.id} 
                  className="p-5 bg-red-950/10 border border-red-500/30 rounded-xl flex flex-col gap-3 shadow-lg hover:border-red-500/50 transition-all duration-200"
                >
                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-[10px] font-mono text-red-400">
                        <span className="font-bold uppercase bg-red-950/50 px-2 py-0.5 rounded border border-red-500/20">
                          CRITICAL
                        </span>
                        <span>[{alert.caseNumber}] {alert.caseTitle}</span>
                      </div>
                      <h4 className="font-bold text-slate-100 text-sm mt-1">Suspicious asset: {alert.mediaName}</h4>
                    </div>

                    <div className="text-right font-mono text-xs text-red-400 font-bold">
                      {Math.round(alert.score * 100)}% AI
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 bg-black/30 p-2.5 rounded border border-slate-800/40">
                    {alert.reason}
                  </p>

                  <div className="flex justify-between items-center pt-2 border-t border-slate-800/60 text-[10px] font-mono text-slate-400">
                    <div className="flex items-center gap-4">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3 text-slate-500" /> 
                        {new Date(alert.timestamp).toLocaleString()}
                      </span>
                      <span className="flex items-center gap-1">
                        <Fingerprint className="h-3 w-3 text-slate-500" /> 
                        C2PA: {alert.c2paStatus}
                      </span>
                    </div>

                    <div className="flex gap-2">
                      <Link 
                        to={`/cases/${alert.caseId}/evidence/${alert.evidenceId}`}
                        className="px-2.5 py-1.5 bg-slate-900 border border-slate-800 hover:border-cyan-500/50 hover:bg-slate-800 text-slate-300 hover:text-cyan-400 rounded text-[10px] font-bold tracking-wide transition-all flex items-center gap-1"
                      >
                        INSPECT <ExternalLink className="h-3 w-3" />
                      </Link>
                      <button 
                        onClick={() => handleMarkReviewed(alert.id)}
                        className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold rounded text-[10px] tracking-wide transition-all flex items-center gap-1"
                      >
                        <Check className="h-3 w-3 stroke-[3]" />
                        ACKNOWLEDGE
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {activeAlerts.length === 0 && (
                <div className="p-8 text-center bg-slate-950/20 border border-slate-800 rounded-xl">
                  <p className="text-xs text-slate-500 font-mono">All active alerts have been acknowledged.</p>
                </div>
              )}
            </div>
          </div>

          {/* Acknowledged / Resolved List (1 Col) */}
          <div className="space-y-4">
            <h3 className="font-semibold text-xs text-slate-300 uppercase font-mono flex items-center gap-2">
              <Check className="h-4.5 w-4.5 text-emerald-500" />
              Reviewed Timeline ({resolvedAlerts.length})
            </h3>

            <div className="space-y-3">
              {resolvedAlerts.map(alert => (
                <div key={alert.id} className="p-3 bg-slate-950/40 border border-slate-900 rounded-lg flex flex-col gap-1.5 opacity-60">
                  <div className="flex justify-between items-center text-[9px] font-mono text-slate-500">
                    <span>{alert.caseNumber}</span>
                    <span>Reviewed</span>
                  </div>
                  <h4 className="font-semibold text-xs text-slate-400 truncate">{alert.mediaName}</h4>
                  <div className="flex justify-between items-center mt-1 border-t border-slate-900 pt-1 text-[9px] font-mono text-slate-500">
                    <span>AI Score: {Math.round(alert.score * 100)}%</span>
                    <button 
                      onClick={() => handleMarkReviewed(alert.id)}
                      className="text-cyan-400 hover:text-cyan-300 font-semibold"
                    >
                      RE-OPEN
                    </button>
                  </div>
                </div>
              ))}

              {resolvedAlerts.length === 0 && (
                <p className="text-xs text-slate-600 font-mono text-center py-6">No resolved alert logs in session.</p>
              )}
            </div>
          </div>

        </div>
      )}
    </div>
  );
};
