import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  FolderPlus, 
  Search, 
  AlertCircle, 
  Filter, 
  Plus, 
  X,
  User,
  Calendar,
  Layers
} from 'lucide-react';
import { caseService, Case } from '../services/api';

export const Cases: React.FC = () => {
  const navigate = useNavigate();
  const [cases, setCases] = useState<Case[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [newCaseTitle, setNewCaseTitle] = useState('');
  const [newCaseInvestigator, setNewCaseInvestigator] = useState('Agent Jane Doe');
  const [newCasePriority, setNewCasePriority] = useState('MEDIUM');
  const [newCaseDesc, setNewCaseDesc] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchCases = async () => {
    try {
      setLoading(true);
      const data = await caseService.list();
      setCases(data);
    } catch (err: any) {
      console.error(err);
      setError('Failed to load case files. API server down?');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCases();
  }, []);

  const handleCreateCase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCaseTitle.trim()) return;

    try {
      setSubmitting(true);
      const newCase = await caseService.create({
        title: newCaseTitle,
        investigator: newCaseInvestigator,
        priority: newCasePriority,
        description: newCaseDesc
      });
      setShowModal(false);
      // Reset Form
      setNewCaseTitle('');
      setNewCasePriority('MEDIUM');
      setNewCaseDesc('');
      
      // Redirect to the newly created case
      navigate(`/cases/${newCase.id}`);
    } catch (err) {
      console.error(err);
      alert('Failed to register new case file.');
    } finally {
      setSubmitting(false);
    }
  };

  // Filter and Search logic
  const filteredCases = React.useMemo(() => {
    return cases.filter(c => {
      const matchesSearch = 
        c.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.case_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.investigator.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesPriority = priorityFilter === 'ALL' || c.priority === priorityFilter;
      const matchesStatus = statusFilter === 'ALL' || c.status === statusFilter;

      return matchesSearch && matchesPriority && matchesStatus;
    });
  }, [cases, searchTerm, priorityFilter, statusFilter]);

  // Aggregate stats
  const stats = React.useMemo(() => {
    let open = 0;
    let review = 0;
    let confirmed = 0;
    
    cases.forEach(c => {
      if (c.status === 'OPEN') open++;
      else if (c.status === 'UNDER REVIEW') review++;
      else if (c.status === 'CONFIRMED') confirmed++;
    });

    return { total: cases.length, open, review, confirmed };
  }, [cases]);

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Title & Actions */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-100">Case Directory</h1>
          <p className="text-xs text-slate-400 font-mono mt-1">SANDBOX DIGITAL CASE FILES & RECORD MANAGEMENT</p>
        </div>

        <button 
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 py-2.5 px-4 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-slate-950 font-bold rounded-lg text-sm transition-all shadow-md shadow-cyan-500/10"
        >
          <Plus className="h-4 w-4 stroke-[3]" />
          NEW INVESTIGATION
        </button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 bg-[#090f1d]/40 border border-slate-800 rounded-xl">
          <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block">Total Cases</span>
          <span className="text-xl font-bold font-mono text-slate-100">{stats.total}</span>
        </div>
        <div className="p-4 bg-[#090f1d]/40 border border-slate-800 rounded-xl">
          <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block">Open</span>
          <span className="text-xl font-bold font-mono text-blue-400">{stats.open}</span>
        </div>
        <div className="p-4 bg-[#090f1d]/40 border border-slate-800 rounded-xl">
          <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block">Under Review</span>
          <span className="text-xl font-bold font-mono text-amber-500">{stats.review}</span>
        </div>
        <div className="p-4 bg-[#090f1d]/40 border border-slate-800 rounded-xl">
          <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block">Confirmed Deepfakes</span>
          <span className="text-xl font-bold font-mono text-red-500">{stats.confirmed}</span>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="p-4 bg-[#090f1d]/50 border border-slate-800 rounded-xl flex flex-col md:flex-row gap-4 items-center justify-between shadow-lg">
        {/* Search */}
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input 
            type="text"
            placeholder="Search by Title, Ref, Investigator..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-cyan-500 focus:outline-none rounded-lg text-xs text-slate-200 placeholder-slate-500 font-sans"
          />
        </div>

        {/* Filter selectors */}
        <div className="flex w-full md:w-auto items-center gap-3 justify-end">
          <div className="flex items-center gap-2">
            <Filter className="h-3.5 w-3.5 text-slate-500" />
            <span className="text-[10px] font-mono text-slate-400 uppercase">Priority:</span>
            <select 
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded px-2.5 py-1 text-xs text-slate-300 font-sans focus:outline-none"
            >
              <option value="ALL">ALL</option>
              <option value="LOW">LOW</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="HIGH">HIGH</option>
              <option value="CRITICAL">CRITICAL</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono text-slate-400 uppercase">Status:</span>
            <select 
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded px-2.5 py-1 text-xs text-slate-300 font-sans focus:outline-none"
            >
              <option value="ALL">ALL</option>
              <option value="OPEN">OPEN</option>
              <option value="UNDER REVIEW">UNDER REVIEW</option>
              <option value="CONFIRMED">CONFIRMED</option>
              <option value="DISMISSED">DISMISSED</option>
              <option value="CLOSED">CLOSED</option>
            </select>
          </div>
        </div>
      </div>

      {/* Grid Cases list */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <div className="h-8 w-8 border-3 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-xs font-mono text-cyan-400">PULLING CASE ARCHIVE...</span>
        </div>
      ) : error ? (
        <div className="p-4 bg-red-950/20 border border-red-500/20 text-red-400 rounded-lg text-xs font-mono text-center flex items-center justify-center gap-2">
          <AlertCircle className="h-4 w-4" />
          {error}
        </div>
      ) : filteredCases.length === 0 ? (
        <div className="p-8 text-center bg-[#090f1d]/20 border border-slate-800 rounded-xl space-y-2">
          <p className="text-xs text-slate-500 font-mono">No matching investigations found in directory.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCases.map(c => {
            let borderClass = 'border-slate-800 hover:border-slate-700';
            if (c.priority === 'CRITICAL') borderClass = 'border-red-500/40 hover:border-red-500/60 shadow-lg shadow-red-950/5';
            else if (c.priority === 'HIGH') borderClass = 'border-amber-500/40 hover:border-amber-500/60';

            let statusTextClass = 'text-blue-400';
            if (c.status === 'CONFIRMED') statusTextClass = 'text-red-500';
            else if (c.status === 'UNDER REVIEW') statusTextClass = 'text-amber-500';
            else if (c.status === 'CLOSED') statusTextClass = 'text-emerald-500';

            return (
              <div 
                key={c.id}
                className={`p-5 bg-[#090f1d]/50 border rounded-xl flex flex-col justify-between gap-4 transition-all duration-300 hover:transform hover:-translate-y-0.5 ${borderClass}`}
              >
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-[10px] font-mono">
                    <span className="text-cyan-400 font-bold">{c.case_number}</span>
                    <span className={statusTextClass}>{c.status}</span>
                  </div>
                  <h3 className="font-bold text-slate-100 group-hover:text-cyan-400 text-sm leading-snug line-clamp-1">
                    {c.title}
                  </h3>
                  <p className="text-xs text-slate-400 line-clamp-2 h-8 leading-relaxed">
                    {c.description || 'No case brief recorded.'}
                  </p>
                </div>

                <div className="space-y-3 pt-3 border-t border-slate-800 text-[10px] font-mono text-slate-400">
                  <div className="flex justify-between items-center">
                    <span className="flex items-center gap-1"><User className="h-3 w-3 text-slate-500" /> Investigator:</span>
                    <span className="text-slate-300 font-semibold">{c.investigator}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="flex items-center gap-1"><Layers className="h-3 w-3 text-slate-500" /> Evidence Count:</span>
                    <span className="text-slate-300 font-semibold">{c.evidence.length} file(s)</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="flex items-center gap-1"><Calendar className="h-3 w-3 text-slate-500" /> Opened Date:</span>
                    <span className="text-slate-300">{new Date(c.created_at).toLocaleDateString()}</span>
                  </div>
                </div>

                <Link 
                  to={`/cases/${c.id}`}
                  className="w-full text-center py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-cyan-500/50 text-slate-200 text-xs font-semibold rounded-lg transition-all"
                >
                  ACCESS SANDBOX
                </Link>
              </div>
            );
          })}
        </div>
      )}

      {/* CREATE CASE MODAL DIALOG */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-filter backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn">
          <div className="w-full max-w-md bg-cyber-card border border-slate-800 rounded-xl overflow-hidden shadow-2xl">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-800 flex justify-between items-center bg-slate-900/50">
              <h3 className="font-bold text-slate-200 text-sm tracking-wide">INITIALIZE INVESTIGATION FILE</h3>
              <button 
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleCreateCase} className="p-6 space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-mono text-slate-400 uppercase">Case Title:</label>
                <input 
                  type="text"
                  required
                  placeholder="e.g. Tampered Media Video Broadcast Audit"
                  value={newCaseTitle}
                  onChange={(e) => setNewCaseTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 focus:border-cyan-500 focus:outline-none rounded-lg text-xs text-slate-200"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-mono text-slate-400 uppercase">Investigator Name:</label>
                  <input 
                    type="text"
                    required
                    value={newCaseInvestigator}
                    onChange={(e) => setNewCaseInvestigator(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 focus:border-cyan-500 focus:outline-none rounded-lg text-xs text-slate-200 font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-mono text-slate-400 uppercase">Threat Priority:</label>
                  <select 
                    value={newCasePriority}
                    onChange={(e) => setNewCasePriority(e.target.value)}
                    className="w-full px-2 py-2 bg-slate-950 border border-slate-800 focus:border-cyan-500 focus:outline-none rounded-lg text-xs text-slate-200"
                  >
                    <option value="LOW">LOW</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HIGH">HIGH</option>
                    <option value="CRITICAL">CRITICAL</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-mono text-slate-400 uppercase">Case Description / Context:</label>
                <textarea 
                  rows={4}
                  placeholder="Enter context, details on target, and anonymous source information..."
                  value={newCaseDesc}
                  onChange={(e) => setNewCaseDesc(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 focus:border-cyan-500 focus:outline-none rounded-lg text-xs text-slate-200 leading-relaxed font-sans"
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex gap-3 justify-end pt-3 border-t border-slate-800">
                <button 
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-slate-800 hover:bg-slate-900 rounded-lg text-xs font-semibold text-slate-400 transition-all"
                >
                  CANCEL
                </button>
                <button 
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-slate-950 font-bold rounded-lg text-xs transition-all disabled:opacity-50"
                >
                  {submitting ? 'CREATING...' : 'OPEN FILE'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
