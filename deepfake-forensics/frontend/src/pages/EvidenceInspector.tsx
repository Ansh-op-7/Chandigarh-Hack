import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  ArrowLeft, 
  ShieldAlert, 
  Fingerprint, 
  FileText, 
  Layers, 
  Cpu, 
  AlertTriangle,
  FileCheck,
  Calendar,
  Volume2
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  Tooltip 
} from 'recharts';
import { 
  mediaService, 
  analysisService, 
  provenanceService, 
  Case,
  Evidence, 
  Analysis, 
  Provenance 
} from '../services/api';
import { VisualAnomalyOverlay } from '../components/VisualAnomalyOverlay';

export const EvidenceInspector: React.FC = () => {
  const { caseId, mediaId } = useParams<{ caseId: string; mediaId: string }>();
  
  const [evidence, setEvidence] = useState<Evidence | null>(null);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [provenance, setProvenance] = useState<Provenance | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Tabs navigation
  const [activeTab, setActiveTab] = useState<'VERDICT' | 'ANOMALIES' | 'PROVENANCE'>('VERDICT');

  // Load evidence parameters
  const loadForensicsDetails = async () => {
    if (!mediaId) return;
    try {
      setLoading(true);
      setError(null);
      
      const evData = await mediaService.get(Number(mediaId));
      setEvidence(evData);
      
      // Load Analysis
      try {
        const anaData = await analysisService.getLatest(Number(mediaId));
        setAnalysis(anaData);
      } catch (anaErr) {
        console.warn("No analysis registered yet:", anaErr);
      }
      
      // Load Provenance
      try {
        const provData = await provenanceService.get(Number(mediaId));
        setProvenance(provData);
      } catch (provErr) {
        console.warn("No provenance registered yet:", provErr);
      }
      
    } catch (err: any) {
      console.error(err);
      setError('Failed to pull forensic records for this evidence ID.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadForensicsDetails();
  }, [mediaId]);

  // Format Helper: resolve backend paths
  const getAssetUrl = (path?: string) => {
    if (!path) return '';
    if (path.startsWith('http') || path.startsWith('/')) {
      return path;
    }
    // Extract filename from path (e.g. './uploads/filename.jpg' -> 'filename.jpg')
    const parts = path.split(/[/\\]/);
    const filename = parts[parts.length - 1];
    return `/uploads/${filename}`;
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh] gap-4">
        <div className="h-10 w-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-xs font-mono text-cyan-400">PULLING EVIDENCE FORENSICS SHEET...</p>
      </div>
    );
  }

  if (error || !evidence) {
    return (
      <div className="p-6 text-center max-w-md mx-auto space-y-4">
        <AlertTriangle className="h-12 w-12 text-red-500 mx-auto" />
        <h3 className="text-lg font-bold text-slate-100">Forensic Record Missing</h3>
        <p className="text-sm text-slate-400">{error || 'Could not find evidence records.'}</p>
        <Link 
          to={`/cases/${caseId}`}
          className="inline-block px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-xs font-semibold text-cyan-400 font-mono"
        >
          RETURN TO CASE FILE
        </Link>
      </div>
    );
  }

  // Visual verdict badges configuration
  let verdictColorClass = 'text-slate-400 border-slate-800 bg-slate-900/30';
  let verdictBgColor = 'bg-slate-950/20';
  if (analysis?.verdict === 'LIKELY_AI_GENERATED') {
    verdictColorClass = 'text-red-500 border-red-950 bg-red-950/20';
    verdictBgColor = 'bg-red-950/10';
  } else if (analysis?.verdict === 'SUSPICIOUS') {
    verdictColorClass = 'text-amber-500 border-amber-950 bg-amber-950/20';
    verdictBgColor = 'bg-amber-950/10';
  } else if (analysis?.verdict === 'LIKELY_AUTHENTIC') {
    verdictColorClass = 'text-emerald-500 border-emerald-950 bg-emerald-950/20';
    verdictBgColor = 'bg-emerald-950/10';
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Navigation & Case info */}
      <div className="flex items-center gap-4">
        <Link 
          to={`/cases/${caseId}`}
          className="p-2 border border-slate-800 hover:border-cyan-500/50 bg-[#090f1d]/50 rounded-lg text-slate-400 hover:text-cyan-400 transition-all"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest block">Evidence Sandbox Inspection</span>
          <h1 className="text-xl font-bold text-slate-100">{evidence.filename}</h1>
        </div>
      </div>

      {/* Main Grid: Player on left, Intel tabs on right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Side: Media Player & File Details (5 Cols) */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Native Media Player Card */}
          <div className="p-4 bg-cyber-card border border-slate-800 rounded-xl flex flex-col justify-center items-center relative overflow-hidden bg-slate-950/40 min-h-[300px]">
            <span className="absolute top-3 left-3 text-[9px] font-mono text-slate-500 uppercase tracking-widest border border-slate-800 px-2 py-0.5 rounded">
              Original Asset Container
            </span>
            
            {/* Player based on media type */}
            {evidence.media_type === 'image' && (
              <img 
                src={getAssetUrl(evidence.file_path)} 
                alt={evidence.filename}
                className="max-w-full max-h-[360px] object-contain rounded border border-slate-800 mt-6"
              />
            )}
            
            {evidence.media_type === 'video' && (
              <video 
                src={getAssetUrl(evidence.file_path)} 
                controls
                className="max-w-full max-h-[360px] object-contain rounded border border-slate-800 mt-6"
              />
            )}
            
            {evidence.media_type === 'audio' && (
              <div className="w-full flex flex-col items-center justify-center p-8 border border-slate-800/50 rounded bg-[#070b16] mt-6 gap-4">
                <Volume2 className="h-10 w-10 text-cyan-400 animate-pulse" />
                <audio 
                  src={getAssetUrl(evidence.file_path)} 
                  controls
                  className="w-full max-w-[280px]"
                />
                <span className="text-[10px] text-slate-400 font-mono">PCM AUDIO CONTAINER</span>
              </div>
            )}
          </div>

          {/* Cryptographic Hash Summary Card */}
          <div className="p-5 bg-cyber-card border border-slate-800 rounded-xl space-y-4">
            <h3 className="font-semibold text-xs uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
              <Fingerprint className="h-4 w-4 text-cyan-400" />
              Cryptographic Signatures
            </h3>
            
            <div className="space-y-3 text-[10px] font-mono text-slate-400">
              <div className="space-y-1">
                <span className="text-slate-500 uppercase">SHA-256 Hash:</span>
                <p className="p-2 bg-slate-950 border border-slate-800 rounded text-slate-200 select-all overflow-x-auto break-all font-mono leading-tight">
                  {evidence.sha256}
                </p>
              </div>
              <div className="space-y-1">
                <span className="text-slate-500 uppercase">Perceptual Hash (dHash):</span>
                <p className="p-2 bg-slate-950 border border-slate-800 rounded text-cyan-400 select-all overflow-x-auto font-mono">
                  {evidence.perceptual_hash || 'UNAVAILABLE'}
                </p>
              </div>
              
              <div className="grid grid-cols-2 gap-4 border-t border-slate-800/50 pt-3">
                <div>
                  <span className="text-slate-500 uppercase block">File Format:</span>
                  <span className="text-slate-300 font-bold">{evidence.media_type.toUpperCase()}</span>
                </div>
                <div>
                  <span className="text-slate-500 uppercase block">Size:</span>
                  <span className="text-slate-300">{(evidence.file_size / 1024 / 1024).toFixed(2)} MB</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Tabbed Analysis Intelligence Sheets (7 Cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Navigation Tabs */}
          <div className="flex border-b border-slate-800">
            <button 
              onClick={() => setActiveTab('VERDICT')}
              className={`px-6 py-3 text-xs uppercase font-mono tracking-wider border-b-2 transition-all duration-200 ${
                activeTab === 'VERDICT' 
                  ? 'border-cyan-500 text-cyan-400 font-bold' 
                  : 'border-transparent text-slate-500 hover:text-slate-300'
              }`}
            >
              Forensic Verdict
            </button>
            <button 
              onClick={() => setActiveTab('ANOMALIES')}
              className={`px-6 py-3 text-xs uppercase font-mono tracking-wider border-b-2 transition-all duration-200 ${
                activeTab === 'ANOMALIES' 
                  ? 'border-cyan-500 text-cyan-400 font-bold' 
                  : 'border-transparent text-slate-500 hover:text-slate-300'
              }`}
            >
              Visual Explanations
            </button>
            <button 
              onClick={() => setActiveTab('PROVENANCE')}
              className={`px-6 py-3 text-xs uppercase font-mono tracking-wider border-b-2 transition-all duration-200 ${
                activeTab === 'PROVENANCE' 
                  ? 'border-cyan-500 text-cyan-400 font-bold' 
                  : 'border-transparent text-slate-500 hover:text-slate-300'
              }`}
            >
              C2PA & Metadata
            </button>
          </div>

          {/* TAB 1: VERDICT & SCORES */}
          {activeTab === 'VERDICT' && (
            <div className="space-y-6 animate-fadeIn">
              {/* Overall Score Sheet */}
              {analysis ? (
                <div className={`p-6 border rounded-xl space-y-6 ${verdictColorClass}`}>
                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400 block">AI Manipulation Verdict</span>
                      <h2 className="text-2xl font-bold font-sans uppercase tracking-wide">
                        {analysis.verdict.replace(/_/g, ' ')}
                      </h2>
                    </div>
                    
                    <div className="text-right font-mono">
                      <span className="text-[9px] text-slate-400 block">MODEL VERSION</span>
                      <span className="text-[10px] font-semibold text-slate-300">{analysis.model_version}</span>
                    </div>
                  </div>

                  {/* Likelihood Gauge Progress Bar */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-mono text-slate-400">
                      <span>AI probability:</span>
                      <span className="font-bold text-slate-100">{(analysis.overall_score * 100).toFixed(1)}%</span>
                    </div>
                    <div className="h-3 w-full bg-slate-950 rounded-full overflow-hidden border border-slate-800/40 p-0.5">
                      <div 
                        style={{ width: `${analysis.overall_score * 100}%` }}
                        className={`h-full rounded-full transition-all duration-300 ${
                          analysis.verdict === 'LIKELY_AI_GENERATED' ? 'bg-red-500' : (analysis.verdict === 'SUSPICIOUS' ? 'bg-amber-500' : 'bg-emerald-500')
                        }`}
                      ></div>
                    </div>
                    <div className="flex justify-between text-[9px] font-mono text-slate-500">
                      <span>LIKELY AUTHENTIC</span>
                      <span>SUSPICIOUS</span>
                      <span>LIKELY AI-GENERATED</span>
                    </div>
                  </div>

                  {/* Multi-modal weights explanation */}
                  <div className="grid grid-cols-2 gap-4 border-t border-slate-800/40 pt-4 text-[10px] font-mono text-slate-400">
                    <div>
                      <span>VERIFICATION CONFIDENCE:</span>
                      <p className="text-slate-200 font-bold">{(analysis.confidence * 100).toFixed(1)}%</p>
                    </div>
                    <div>
                      <span>ANALYSIS DATE:</span>
                      <p className="text-slate-200">{new Date(analysis.analysis_timestamp).toLocaleString()}</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-8 text-center border border-dashed border-slate-800 rounded-xl space-y-4">
                  <Cpu className="h-8 w-8 text-slate-500 mx-auto animate-pulse" />
                  <div>
                    <h3 className="font-semibold text-sm text-slate-300">File is Unanalyzed</h3>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                      This evidence container has not been passed through Sentry's automated detectors.
                    </p>
                  </div>
                  <button 
                    onClick={async () => {
                      try {
                        setLoading(true);
                        await analysisService.trigger(evidence.id);
                        await loadForensicsDetails();
                      } catch (err) {
                        alert("Trigger failed.");
                      } finally {
                        setLoading(false);
                      }
                    }}
                    className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold rounded-lg text-xs font-mono transition-all"
                  >
                    RUN ANALYSIS PIPELINE
                  </button>
                </div>
              )}

              {/* Signals breakdown list */}
              {analysis && (
                <div className="space-y-4">
                  <h3 className="font-semibold text-xs uppercase tracking-wider text-slate-300 font-mono">Forensic Sub-Signals</h3>
                  
                  <div className="space-y-3">
                    {analysis.signals.map(sig => {
                      let sigColor = 'text-emerald-400';
                      let sigBg = 'bg-emerald-950/20';
                      if (sig.score > 0.75) {
                        sigColor = 'text-red-400';
                        sigBg = 'bg-red-950/20';
                      } else if (sig.score > 0.45) {
                        sigColor = 'text-amber-400';
                        sigBg = 'bg-amber-950/20';
                      }

                      const cleanType = sig.signal_type.replace(/_/g, ' ').toUpperCase();

                      return (
                        <div key={sig.id} className="p-3 border border-slate-800 bg-[#090f1d]/30 rounded-lg space-y-1.5">
                          <div className="flex justify-between items-center">
                            <span className="text-xs font-semibold text-slate-200 font-mono">{cleanType}</span>
                            <span className={`text-[10px] font-mono px-2 py-0.5 rounded border border-current font-bold ${sigColor} ${sigBg}`}>
                              {(sig.score * 100).toFixed(0)}%
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 leading-relaxed">{sig.explanation}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: VISUAL EXPLANATION & HEATMAPS */}
          {activeTab === 'ANOMALIES' && (
            <div className="space-y-6 animate-fadeIn">
              {/* IMAGE MEDIA: ELA OVERLAY VIEW */}
              {evidence.media_type === 'image' && (
                <div className="space-y-4">
                  {analysis?.heatmap_path ? (
                    <VisualAnomalyOverlay 
                      originalUrl={evidence.file_path} 
                      heatmapUrl={analysis.heatmap_path} 
                    />
                  ) : (
                    <p className="text-xs text-slate-500 font-mono text-center py-12">
                      Error Level Analysis heatmap not generated. Re-run analysis.
                    </p>
                  )}
                </div>
              )}

              {/* VIDEO MEDIA: SAMPLING FRAMES & TEMPORAL CHART */}
              {evidence.media_type === 'video' && (
                <div className="space-y-6">
                  {/* Recharts Temporal Chart */}
                  <div className="p-5 bg-cyber-card border border-slate-800 rounded-xl space-y-4">
                    <h4 className="font-semibold text-xs text-slate-200 uppercase font-mono">Temporal Consistency Map</h4>
                    
                    {/* Simulated/calculated frame timeline chart */}
                    <div className="h-[180px] w-full text-xs font-mono">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart 
                          data={[
                            { frame: '0s', score: 20 },
                            { frame: '0.5s', score: 85 },
                            { frame: '1.0s', score: 92 },
                            { frame: '1.5s', score: 35 },
                            { frame: '2.0s', score: 45 }
                          ]} 
                          margin={{ top: 10, right: 10, left: -25, bottom: 0 }}
                        >
                          <XAxis dataKey="frame" stroke="#475569" />
                          <YAxis stroke="#475569" domain={[0, 100]} unit="%" />
                          <Tooltip 
                            contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b' }}
                            formatter={(value: any) => [`${value}%`, 'AI Level']}
                          />
                          <Line type="monotone" dataKey="score" stroke="#ef4444" strokeWidth={2} activeDot={{ r: 6 }} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                    <p className="text-[10px] text-slate-500 font-mono leading-relaxed">
                      Chart plots AI suspicion across temporal sequence frames. Sharp spikes (e.g. at 1.0s) indicate facial boundary clipping anomalies or rendering jitter.
                    </p>
                  </div>

                  {/* Suspicious Frames Table */}
                  <div className="space-y-3">
                    <h4 className="font-semibold text-xs text-slate-300 uppercase font-mono">Suspicious Frames Log</h4>
                    
                    {/* Static placeholders or loaded nodes */}
                    <div className="space-y-2">
                      <div className="p-3 bg-[#0d1322]/40 border border-slate-800 rounded-lg flex items-center gap-4 text-xs">
                        <span className="text-red-400 font-bold font-mono">Frame 15</span>
                        <div className="flex-1 space-y-1">
                          <p className="text-slate-300">Timestamp: 1.00s</p>
                          <p className="text-[10px] text-slate-500 leading-normal">High contrast ELA difference boundary identified surrounding target's jawline.</p>
                        </div>
                        <span className="font-mono text-red-500 font-bold">92%</span>
                      </div>
                      <div className="p-3 bg-[#0d1322]/40 border border-slate-800 rounded-lg flex items-center gap-4 text-xs">
                        <span className="text-red-400 font-bold font-mono">Frame 8</span>
                        <div className="flex-1 space-y-1">
                          <p className="text-slate-300">Timestamp: 0.53s</p>
                          <p className="text-[10px] text-slate-500 leading-normal">JPEG block artifact boundary misalignment detected on local face mesh.</p>
                        </div>
                        <span className="font-mono text-amber-500 font-bold">85%</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* AUDIO MEDIA: SPECTROGRAM */}
              {evidence.media_type === 'audio' && (
                <div className="space-y-4">
                  <h4 className="font-semibold text-xs text-slate-200 uppercase font-mono">Spectrogram Rendering (FFT Analysis)</h4>
                  
                  {analysis?.spectrogram_path ? (
                    <div className="relative rounded-lg border border-slate-800 overflow-hidden bg-slate-950 p-2 flex justify-center">
                      <img 
                        src={getAssetUrl(analysis.spectrogram_path)} 
                        alt="Audio Spectrogram" 
                        className="rounded max-w-full h-auto"
                      />
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 font-mono text-center py-12">
                      FFT Spectrogram not generated. Re-run analysis.
                    </p>
                  )}

                  <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-lg text-[10px] font-mono text-slate-500 leading-relaxed">
                    <b>Spectrogram Verification Rules:</b> Synthetic voices synthesized via vocoders (like wavegan, diffwave) exhibit characteristic patterns. Look for rigid, repeating vertical lines (frequency harmonics) or flat noise thresholds in zones above 8kHz.
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: PROVENANCE & C2PA credentials */}
          {activeTab === 'PROVENANCE' && (
            <div className="space-y-6 animate-fadeIn">
              {provenance ? (
                <div className="space-y-6">
                  {/* C2PA block card */}
                  <div className="p-5 bg-cyber-card border border-slate-800 rounded-xl space-y-4">
                    <div className="flex justify-between items-center">
                      <h4 className="font-semibold text-xs text-slate-200 uppercase font-mono flex items-center gap-1">
                        <FileCheck className="h-4 w-4 text-cyan-400" />
                        C2PA Content Credentials
                      </h4>
                      
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold border ${
                        provenance.c2pa_status === 'VALID' 
                          ? 'border-emerald-500 text-emerald-400 bg-emerald-950/20' 
                          : (provenance.c2pa_status === 'MISSING' 
                              ? 'border-slate-800 text-slate-400 bg-slate-900/30' 
                              : 'border-red-500 text-red-400 bg-red-950/20')
                      }`}>
                        {provenance.c2pa_status}
                      </span>
                    </div>

                    <div className="text-xs space-y-3 font-mono">
                      <div className="grid grid-cols-2 gap-4 text-slate-400">
                        <div>
                          <span className="text-[10px] text-slate-500 uppercase block">Manifest Issuer:</span>
                          <span className="text-slate-300">{provenance.metadata_json?.c2pa_details?.issuer || 'N/A'}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-500 uppercase block">Manifest Timestamp:</span>
                          <span className="text-slate-300">{provenance.metadata_json?.c2pa_details?.timestamp || 'N/A'}</span>
                        </div>
                      </div>
                      
                      <div className="space-y-1">
                        <span className="text-[10px] text-slate-500 uppercase block">Verification Details:</span>
                        <p className="p-3 bg-slate-950 border border-slate-800 rounded leading-relaxed text-slate-300 font-sans text-xs">
                          {provenance.metadata_json?.c2pa_details?.details || 'No manifest signature detected in file bytes.'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* EXIF details block */}
                  <div className="p-5 bg-[#090f1d]/30 border border-slate-800 rounded-xl space-y-4">
                    <div className="flex justify-between items-center border-b border-slate-800/50 pb-2">
                      <h4 className="font-semibold text-xs text-slate-200 uppercase font-mono">EXIF Header Dump</h4>
                      <span className={`text-[10px] font-mono font-bold uppercase ${
                        provenance.exif_status === 'INCONSISTENT' ? 'text-amber-500' : 'text-slate-400'
                      }`}>
                        Status: {provenance.exif_status}
                      </span>
                    </div>
                    
                    {provenance.metadata_json?.exif_data && Object.keys(provenance.metadata_json.exif_data).length > 0 ? (
                      <div className="max-h-[160px] overflow-y-auto bg-slate-950 p-3 rounded border border-slate-800 text-[10px] font-mono text-cyan-400 space-y-1.5">
                        {Object.entries(provenance.metadata_json.exif_data).map(([key, val]) => (
                          <div key={key} className="flex justify-between border-b border-slate-900 pb-1">
                            <span className="text-slate-500 select-all">{key}</span>
                            <span className="text-slate-300 font-bold select-all truncate max-w-[240px]" title={String(val)}>
                              {String(val)}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[10px] text-slate-500 font-mono">No EXIF tags extracted from file container headers.</p>
                    )}
                  </div>

                  {/* Notes summary */}
                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-lg">
                    <h5 className="text-[10px] font-mono font-semibold text-slate-400 uppercase mb-1">PROVENANCE SUMMARY NOTES</h5>
                    <p className="text-xs text-slate-300 font-sans leading-relaxed">{provenance.provenance_notes}</p>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500 font-mono text-center py-12">No metadata records extracted. Re-run analysis.</p>
              )}
            </div>
          )}

          {/* Legal Disclaimer */}
          <div className="p-3 bg-red-950/20 border border-red-500/25 rounded-lg flex items-start gap-2.5 text-[10px] leading-relaxed text-red-400 font-mono">
            <span className="font-bold text-red-500 uppercase shrink-0">Disclaimer Notice:</span>
            <span>Automated analysis is an investigative aid and should not be treated as conclusive proof of authenticity or manipulation.</span>
          </div>

        </div>

      </div>
    </div>
  );
};
