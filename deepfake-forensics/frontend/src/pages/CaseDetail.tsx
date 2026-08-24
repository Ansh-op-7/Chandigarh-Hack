import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  FileUp, 
  MapPin, 
  FileSignature, 
  FileDown, 
  Activity, 
  User, 
  Tag, 
  Layers,
  Database,
  Plus,
  AlertTriangle,
  FolderOpen
} from 'lucide-react';
import { 
  caseService, 
  mediaService, 
  propagationService, 
  auditService, 
  reportService,
  Case, 
  Evidence, 
  PropagationNode, 
  AuditLog 
} from '../services/api';
import { PropagationGraph } from '../components/PropagationGraph';
import { EvidenceTimeline } from '../components/EvidenceTimeline';

export const CaseDetail: React.FC = () => {
  const { caseId } = useParams<{ caseId: string }>();
  
  const [caseData, setCaseData] = useState<Case | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Status & Priority Editing State
  const [updating, setUpdating] = useState(false);

  // New Node Form State
  const [showNodeModal, setShowNodeModal] = useState(false);
  const [nodePlatform, setNodePlatform] = useState('Telegram');
  const [nodeUrl, setNodeUrl] = useState('');
  const [nodeSimilarity, setNodeSimilarity] = useState('0.95');
  const [nodeType, setNodeType] = useState('RE-UPLOAD');
  const [addingNode, setAddingNode] = useState(false);

  // New Upload State
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadPercent, setUploadPercent] = useState(0);

  const fetchCaseDetails = async () => {
    if (!caseId) return;
    try {
      setLoading(true);
      const data = await caseService.get(Number(caseId));
      setCaseData(data);
      
      const logs = await auditService.list(Number(caseId));
      setAuditLogs(logs);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch case file details. API server offline?');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCaseDetails();
  }, [caseId]);

  // Update Status
  const handleUpdateStatus = async (status: Case['status']) => {
    if (!caseData) return;
    try {
      setUpdating(true);
      const updated = await caseService.update(caseData.id, { ...caseData, status });
      setCaseData(updated);
      // Reload logs
      const logs = await auditService.list(caseData.id);
      setAuditLogs(logs);
    } catch (err) {
      alert('Failed to update case status.');
    } finally {
      setUpdating(false);
    }
  };

  // Update Priority
  const handleUpdatePriority = async (priority: Case['priority']) => {
    if (!caseData) return;
    try {
      setUpdating(true);
      const updated = await caseService.update(caseData.id, { ...caseData, priority });
      setCaseData(updated);
      const logs = await auditService.list(caseData.id);
      setAuditLogs(logs);
    } catch (err) {
      alert('Failed to update case priority.');
    } finally {
      setUpdating(false);
    }
  };

  // Add Source Propagation Node
  const handleAddNode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!caseData || !nodeUrl.trim()) return;

    try {
      setAddingNode(true);
      await propagationService.add({
        case_id: caseData.id,
        platform: nodePlatform,
        url: nodeUrl,
        similarity_score: parseFloat(nodeSimilarity),
        source_type: nodeType
      });
      
      setShowNodeModal(false);
      setNodeUrl('');
      
      // Reload case details and timeline
      const updated = await caseService.get(caseData.id);
      setCaseData(updated);
      const logs = await auditService.list(caseData.id);
      setAuditLogs(logs);
      
    } catch (err) {
      alert('Failed to register propagation source.');
    } finally {
      setAddingNode(false);
    }
  };

  // File Upload Context Handler
  const handleDirectUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0 && caseData) {
      const selectedFile = e.target.files[0];
      try {
        setUploading(true);
        setUploadPercent(0);
        await mediaService.upload(caseData.id, selectedFile, (p) => {
          setUploadPercent(p);
        });
        
        // Refresh details
        const updated = await caseService.get(caseData.id);
        setCaseData(updated);
        const logs = await auditService.list(caseData.id);
        setAuditLogs(logs);
      } catch (err) {
        alert('Evidence registration failed.');
      } finally {
        setUploading(false);
      }
    }
  };

  // Trigger PDF Download
  const handleExportPDF = () => {
    if (!caseData) return;
    // Set target URL of iframe/window to download reports endpoint
    const downloadUrl = reportService.getReportDownloadUrl(caseData.id);
    window.open(downloadUrl, '_blank');
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh] gap-4">
        <div className="h-10 w-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-xs font-mono text-cyan-400">LOADING DIGITAL FILE ENVELOPE...</p>
      </div>
    );
  }

  if (error || !caseData) {
    return (
      <div className="p-6 text-center max-w-md mx-auto space-y-4">
        <AlertTriangle className="h-12 w-12 text-red-500 mx-auto animate-pulse" />
        <h3 className="text-lg font-bold text-slate-100 font-sans">Investigation File Locked</h3>
        <p className="text-sm text-slate-400 font-sans">{error || 'Case records missing.'}</p>
        <Link 
          to="/cases"
          className="inline-block px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-xs font-semibold text-cyan-400 font-mono"
        >
          RETURN TO DIRECTORY
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Top Breadcrumb & Report Actions */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[10px] font-mono text-slate-500 uppercase tracking-widest">
            <Link to="/cases" className="hover:text-cyan-400 transition-colors">Case Directory</Link>
            <span>/</span>
            <span className="text-cyan-400">{caseData.case_number}</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-100">{caseData.title}</h1>
        </div>

        {/* Generate Report Button */}
        <button 
          onClick={handleExportPDF}
          className="flex items-center gap-2 py-2.5 px-4 bg-purple-600 hover:bg-purple-500 text-slate-100 font-bold rounded-lg text-xs font-mono tracking-wide transition-all shadow-md hover:shadow-purple-500/10"
        >
          <FileDown className="h-4 w-4" />
          EXPORT FORENSIC REPORT (PDF)
        </button>
      </div>

      {/* Case Overview Controls (Priority/Status Indicators) */}
      <div className="p-5 bg-cyber-card border border-slate-800 rounded-xl grid grid-cols-1 md:grid-cols-4 gap-6 shadow-lg">
        <div className="space-y-1">
          <span className="text-[10px] font-mono text-slate-500 uppercase flex items-center gap-1">
            <User className="h-3.5 w-3.5" /> Investigator
          </span>
          <p className="text-xs font-bold text-slate-200">{caseData.investigator}</p>
        </div>
        
        <div className="space-y-1">
          <span className="text-[10px] font-mono text-slate-500 uppercase flex items-center gap-1">
            <Tag className="h-3.5 w-3.5" /> Threat Priority
          </span>
          <select 
            disabled={updating}
            value={caseData.priority}
            onChange={(e) => handleUpdatePriority(e.target.value as Case['priority'])}
            className="bg-slate-950 border border-slate-800 hover:border-slate-700 rounded px-2.5 py-1 text-xs text-amber-500 font-semibold font-mono focus:outline-none"
          >
            <option value="LOW">LOW</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="HIGH">HIGH</option>
            <option value="CRITICAL">CRITICAL</option>
          </select>
        </div>

        <div className="space-y-1">
          <span className="text-[10px] font-mono text-slate-500 uppercase flex items-center gap-1">
            <Activity className="h-3.5 w-3.5" /> File Status
          </span>
          <select 
            disabled={updating}
            value={caseData.status}
            onChange={(e) => handleUpdateStatus(e.target.value as Case['status'])}
            className="bg-slate-950 border border-slate-800 hover:border-slate-700 rounded px-2.5 py-1 text-xs text-cyan-400 font-semibold font-mono focus:outline-none"
          >
            <option value="OPEN">OPEN</option>
            <option value="UNDER REVIEW">UNDER REVIEW</option>
            <option value="CONFIRMED">CONFIRMED (DEEPFAKE)</option>
            <option value="DISMISSED">DISMISSED (AUTHENTIC)</option>
            <option value="CLOSED">CLOSED</option>
          </select>
        </div>

        <div className="space-y-1">
          <span className="text-[10px] font-mono text-slate-500 uppercase flex items-center gap-1">
            <Database className="h-3.5 w-3.5" /> Scanned Date
          </span>
          <p className="text-xs text-slate-300">{new Date(caseData.created_at).toLocaleString()}</p>
        </div>
      </div>

      {/* Case Brief description */}
      <div className="p-5 bg-cyber-card border border-slate-800 rounded-xl space-y-2">
        <h3 className="font-semibold text-xs text-slate-300 uppercase font-mono">Investigation Brief</h3>
        <p className="text-xs text-slate-400 leading-relaxed font-sans">{caseData.description || 'No descriptive details recorded for this investigation.'}</p>
      </div>

      {/* Grid: Media Evidence Inventory vs Chain of Custody */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Side: Media Inventory List (7 Cols) */}
        <div className="lg:col-span-7 space-y-6">
          
          <div className="p-6 bg-cyber-card border border-slate-800 rounded-xl space-y-6 shadow-lg">
            <div className="flex justify-between items-center border-b border-slate-800/60 pb-3">
              <h3 className="font-semibold text-xs text-slate-200 uppercase font-mono flex items-center gap-1.5">
                <Layers className="h-4 w-4 text-cyan-400" />
                Evidence File Inventory ({caseData.evidence.length})
              </h3>
              
              {/* Direct file upload trigger inside case context */}
              <div className="relative">
                <input 
                  type="file"
                  onChange={handleDirectUpload}
                  disabled={uploading}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
                <button 
                  disabled={uploading}
                  className="flex items-center gap-1 py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-cyan-400 font-semibold border border-slate-700 hover:border-cyan-500 rounded text-[11px] font-mono transition-all"
                >
                  <FileUp className="h-3 w-3" />
                  {uploading ? `UPLOADING ${uploadPercent}%` : 'ADD FILE'}
                </button>
              </div>
            </div>

            {/* List */}
            <div className="space-y-4">
              {caseData.evidence.map(ev => {
                const latestAnalysis = ev.analyses && ev.analyses.length > 0 
                  ? sortedLatestAnalysis(ev.analyses) 
                  : null;

                let scoreBadge = 'text-slate-500 border-slate-800 bg-slate-900/10';
                if (latestAnalysis) {
                  if (latestAnalysis.verdict === 'LIKELY_AI_GENERATED') scoreBadge = 'text-red-400 border-red-950 bg-red-950/20';
                  else if (latestAnalysis.verdict === 'SUSPICIOUS') scoreBadge = 'text-amber-400 border-amber-950 bg-amber-950/20';
                  else if (latestAnalysis.verdict === 'LIKELY_AUTHENTIC') scoreBadge = 'text-emerald-400 border-emerald-950 bg-emerald-950/20';
                }

                return (
                  <div key={ev.id} className="p-4 bg-slate-950/40 border border-slate-850 rounded-lg flex items-center justify-between gap-4">
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 uppercase border border-slate-800 text-slate-400 rounded bg-slate-950">
                          {ev.media_type}
                        </span>
                        <h4 className="font-bold text-xs text-slate-200 truncate">{ev.filename}</h4>
                      </div>
                      <p className="text-[10px] text-slate-500 font-mono truncate">SHA-256: {ev.sha256.substring(0, 16)}...</p>
                    </div>

                    <div className="flex items-center gap-4">
                      {latestAnalysis ? (
                        <div className={`px-2 py-0.5 border text-[10px] font-mono rounded font-bold ${scoreBadge}`}>
                          {Math.round(latestAnalysis.overall_score * 100)}% AI
                        </div>
                      ) : (
                        <span className="text-[10px] font-mono text-slate-500">Unanalyzed</span>
                      )}

                      <Link 
                        to={`/cases/${caseData.id}/evidence/${ev.id}`}
                        className="px-2.5 py-1.5 bg-slate-900 border border-slate-800 hover:border-cyan-500/50 hover:bg-slate-800 text-slate-300 hover:text-cyan-400 text-xs font-semibold rounded font-mono transition-all flex items-center gap-1"
                      >
                        <FolderOpen className="h-3.5 w-3.5" />
                        INSPECT
                      </Link>
                    </div>
                  </div>
                );
              })}

              {caseData.evidence.length === 0 && (
                <p className="text-xs text-slate-500 font-mono text-center py-6">No evidence assets registered. Upload a file above.</p>
              )}
            </div>
          </div>
          
        </div>

        {/* Right Side: Chain of Custody / Audit Trail (5 Cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="p-6 bg-cyber-card border border-slate-800 rounded-xl space-y-4 shadow-lg">
            <h3 className="font-semibold text-xs text-slate-200 uppercase font-mono flex items-center gap-1.5 border-b border-slate-800/60 pb-3">
              <Activity className="h-4 w-4 text-cyan-400" />
              Evidence Chain of Custody
            </h3>
            
            <EvidenceTimeline logs={auditLogs} />
          </div>
        </div>

      </div>

      {/* Media Origin / Propagation Graph Block */}
      <div className="p-6 bg-cyber-card border border-slate-800 rounded-xl space-y-6 shadow-lg">
        <div className="flex justify-between items-center border-b border-slate-800/60 pb-3">
          <div>
            <h3 className="font-semibold text-xs text-slate-200 uppercase font-mono flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-cyan-400" />
              Propagation Network Map
            </h3>
            <p className="text-[10px] text-slate-500 font-mono mt-0.5">CHRONOLOGICAL SPREAD OF DUPLICATED MEDIA SHIFT TIMELINES</p>
          </div>
          
          <button 
            onClick={() => setShowNodeModal(true)}
            className="flex items-center gap-1 py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-cyan-400 font-semibold border border-slate-700 hover:border-cyan-500 rounded text-[11px] font-mono transition-all animate-pulse"
          >
            <Plus className="h-3 w-3" />
            REGISTER SOURCE
          </button>
        </div>

        <PropagationGraph nodes={caseData.propagation_nodes} />
      </div>

      {/* REGISTER PROPAGATION NODE MODAL */}
      {showNodeModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-filter backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn">
          <div className="w-full max-w-md bg-cyber-card border border-slate-800 rounded-xl overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-800 flex justify-between items-center bg-slate-900/50">
              <h3 className="font-bold text-slate-200 text-sm tracking-wide">REGISTER PROPAGATION RECORD</h3>
              <button 
                onClick={() => setShowNodeModal(false)}
                className="text-slate-400 hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddNode} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-mono text-slate-400 uppercase">Platform:</label>
                  <select 
                    value={nodePlatform}
                    onChange={(e) => setNodePlatform(e.target.value)}
                    className="w-full px-2 py-2 bg-slate-950 border border-slate-800 focus:border-cyan-500 focus:outline-none rounded-lg text-xs text-slate-200 font-sans"
                  >
                    <option value="Telegram">Telegram</option>
                    <option value="Twitter/X">Twitter/X</option>
                    <option value="TikTok">TikTok</option>
                    <option value="YouTube">YouTube</option>
                    <option value="Reddit">Reddit</option>
                    <option value="Facebook">Facebook</option>
                    <option value="Web Forum">Web Forum</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-mono text-slate-400 uppercase">Node Spread Role:</label>
                  <select 
                    value={nodeType}
                    onChange={(e) => setNodeType(e.target.value)}
                    className="w-full px-2 py-2 bg-slate-950 border border-slate-800 focus:border-cyan-500 focus:outline-none rounded-lg text-xs text-slate-200 font-sans"
                  >
                    <option value="SOURCE">SOURCE ORIGIN</option>
                    <option value="RE-UPLOAD">RE-UPLOAD</option>
                    <option value="AMPLIFIER">AMPLIFIER</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-mono text-slate-400 uppercase">Target URL:</label>
                <input 
                  type="url"
                  required
                  placeholder="https://platform.com/leak/file_902.mp4"
                  value={nodeUrl}
                  onChange={(e) => setNodeUrl(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 focus:border-cyan-500 focus:outline-none rounded-lg text-xs text-slate-200 font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-mono text-slate-400 uppercase">Perceptual similarity match score:</label>
                <input 
                  type="number"
                  min="0.10"
                  max="1.00"
                  step="0.01"
                  required
                  value={nodeSimilarity}
                  onChange={(e) => setNodeSimilarity(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 focus:border-cyan-500 focus:outline-none rounded-lg text-xs text-slate-200 font-mono"
                />
              </div>

              <div className="flex gap-3 justify-end pt-3 border-t border-slate-800">
                <button 
                  type="button"
                  onClick={() => setShowNodeModal(false)}
                  className="px-4 py-2 border border-slate-800 hover:bg-slate-900 rounded-lg text-xs font-semibold text-slate-400 transition-all"
                >
                  CANCEL
                </button>
                <button 
                  type="submit"
                  disabled={addingNode}
                  className="px-4 py-2 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-slate-950 font-bold rounded-lg text-xs transition-all disabled:opacity-50"
                >
                  {addingNode ? 'CREATING...' : 'ADD NODE'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

// Helper sorting analyses array for latest entry
function sortedLatestAnalysis(analyses: any[]): any {
  if (!analyses || analyses.length === 0) return null;
  return [...analyses].sort((a, b) => 
    new Date(b.analysis_timestamp).getTime() - new Date(a.analysis_timestamp).getTime()
  )[0];
}

interface XProps {
  className?: string;
  onClick?: () => void;
}
const X: React.FC<XProps> = ({ className, onClick }) => {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      className={className} 
      onClick={onClick}
    >
      <line x1="18" y1="6" x2="6" y2="18"></line>
      <line x1="6" y1="6" x2="18" y2="18"></line>
    </svg>
  );
};
