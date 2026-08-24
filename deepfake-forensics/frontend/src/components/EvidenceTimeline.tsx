import React from 'react';
import { 
  FileUp, 
  Cpu, 
  Fingerprint, 
  MapPin, 
  FileSignature, 
  BookOpen,
  CheckCircle,
  HelpCircle
} from 'lucide-react';
import { AuditLog } from '../services/api';

interface EvidenceTimelineProps {
  logs: AuditLog[];
}

export const EvidenceTimeline: React.FC<EvidenceTimelineProps> = ({ logs }) => {
  const getEventIcon = (action: string) => {
    switch (action) {
      case 'UPLOAD':
        return <FileUp className="h-4 w-4 text-emerald-400" />;
      case 'ANALYSIS_STARTED':
        return <Cpu className="h-4 w-4 text-cyan-400 animate-spin" />;
      case 'ANALYSIS_COMPLETED':
        return <CheckCircle className="h-4 w-4 text-cyan-400" />;
      case 'PROVENANCE_CHECKED':
        return <Fingerprint className="h-4 w-4 text-teal-400" />;
      case 'SOURCE_ADDED':
        return <MapPin className="h-4 w-4 text-amber-400" />;
      case 'REPORT_GENERATED':
        return <FileSignature className="h-4 w-4 text-purple-400" />;
      case 'CASE_CREATED':
      case 'CASE_UPDATED':
        return <BookOpen className="h-4 w-4 text-blue-400" />;
      default:
        return <HelpCircle className="h-4 w-4 text-slate-400" />;
    }
  };

  const getEventColorClass = (action: string) => {
    switch (action) {
      case 'UPLOAD':
        return 'border-emerald-500/30 bg-emerald-950/20 text-emerald-300';
      case 'ANALYSIS_STARTED':
      case 'ANALYSIS_COMPLETED':
        return 'border-cyan-500/30 bg-cyan-950/20 text-cyan-300';
      case 'PROVENANCE_CHECKED':
        return 'border-teal-500/30 bg-teal-950/20 text-teal-300';
      case 'SOURCE_ADDED':
        return 'border-amber-500/30 bg-amber-950/20 text-amber-300';
      case 'REPORT_GENERATED':
        return 'border-purple-500/30 bg-purple-950/20 text-purple-300';
      default:
        return 'border-slate-800 bg-slate-900 text-slate-300';
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="relative border-l border-slate-800 ml-4 py-2 space-y-6">
      {logs.length === 0 ? (
        <p className="text-xs text-slate-500 font-mono pl-6">No custody logs registered for this case.</p>
      ) : (
        logs.map((log) => (
          <div key={log.id} className="relative pl-6">
            {/* Dot Node Indicator */}
            <div className="absolute -left-3 top-0 h-6 w-6 rounded-full border border-slate-800 bg-slate-950 flex items-center justify-center shadow-lg">
              {getEventIcon(log.action)}
            </div>

            {/* Event Description Card */}
            <div className={`p-3 rounded-lg border flex flex-col gap-1 ${getEventColorClass(log.action)}`}>
              <div className="flex justify-between items-center text-[10px] font-mono tracking-wide opacity-80">
                <span className="font-semibold uppercase">{log.action.replace('_', ' ')}</span>
                <span>{formatDate(log.timestamp)}</span>
              </div>
              <p className="text-xs">{log.details}</p>
              <div className="text-[10px] font-mono text-slate-400 mt-1">
                OPERATOR: <span className="text-cyan-400 font-semibold">{log.user}</span>
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
};
