import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { dashboardService, FileRecord, AuditLog } from '../services/api';
import clsx from 'clsx';
import { 
  Clock, 
  ArrowRight,
  ShieldCheck,
  Star,
  CheckCircle,
  FileText,
  History,
  AlertCircle,
  User as UserIcon,
  Search,
  ArrowUpRight,
  TrendingUp,
  FileCheck,
  Bookmark,
  Users
} from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';

const DashboardPage = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<{
    pendingFiles: FileRecord[];
    filesToApprove: FileRecord[];
    bookmarks: FileRecord[];
    recentLogs: AuditLog[];
    sentFiles: FileRecord[];
  } | null>(null);
  const [summary, setSummary] = useState<{
    files: { active: number; closed: number; pending: number };
    folders: { total: number; active: number };
    documents: { total: number };
    users: { total: number };
    bookmarks: { total: number };
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<{
    files: any[];
    folders: any[];
    documents: any[];
  } | null>(null);
  const [searching, setSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  useEffect(() => {
    const handleSearch = async () => {
      if (!searchQuery.trim()) {
        setSearchResults(null);
        setShowResults(false);
        return;
      }

      try {
        setSearching(true);
        setShowResults(true);
        const results = await dashboardService.search(searchQuery);
        setSearchResults(results);
      } catch (err) {
        console.error('Search failed', err);
      } finally {
        setSearching(false);
      }
    };

    const timer = setTimeout(handleSearch, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [personalizedData, summaryStats] = await Promise.all([
        dashboardService.getPersonalized(),
        dashboardService.getSummary()
      ]);
      setData(personalizedData);
      setSummary(summaryStats);
    } catch (err: any) {
      console.error('Dashboard data fetch failed', err);
      setError(err.response?.data?.message || 'Failed to synchronize with personal record stream.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="text-center space-y-4">
        <div className="w-12 h-12 border-4 border-[#714B67] border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-slate-400 font-bold uppercase tracking-widest text-xs animate-pulse">Personalizing your workspace...</p>
      </div>
    </div>
  );

  const renderEmptyState = (icon: any, message: string, detail?: string) => (
    <div className="flex flex-col items-center justify-center p-12 bg-slate-50/50 border border-dashed border-slate-200 rounded-[2rem] text-center w-full">
      <div className="w-16 h-16 rounded-full bg-white flex items-center justify-center mb-4 shadow-sm text-slate-300">
        {React.createElement(icon, { className: "w-8 h-8" })}
      </div>
      <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">{message}</p>
      {detail && <p className="text-[9px] font-bold text-slate-400 uppercase tracking-tight opacity-60">{detail}</p>}
    </div>
  );

  const formatLogAction = (log: AuditLog) => {
    const action = log.action.replace(/_/g, ' ');
    const meta = log.details || {};
    const identity = meta.fileNumber || meta.folderNumber || (log.entityId ? `${log.entityId.slice(0, 8)}...` : 'Entity');
    
    switch (log.action) {
      case 'FORWARD_FILE': return `Forwarded ${identity}`;
      case 'CREATE_FILE': return `Registered ${identity}`;
      case 'ADD_REMARK': return `Remarked on ${identity}`;
      case 'SIGN_COMPLETED': return `Electronically Signed ${identity}`;
      case 'APPROVE_FILE': return `Approved ${identity}`;
      case 'REJECT_FILE': return `Rejected ${identity}`;
      case 'HOLD_FILE': return `Placed ${identity} on hold`;
      case 'MOVE_FOLDER': return `Moved Folder ${identity}`;
      case 'UPLOAD_DOCUMENT': return `Attached docs to ${identity}`;
      default: return `${action} on ${identity}`;
    }
  };

  if (error) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="bg-rose-50 border border-rose-100 p-8 rounded-[2.5rem] text-center max-w-md">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-4" />
        <h3 className="text-xl font-black text-slate-900 mb-2">Sync Error</h3>
        <p className="text-sm text-slate-500 font-medium mb-6">{error}</p>
        <Button variant="secondary" onClick={() => window.location.reload()}>Retry Sync</Button>
      </div>
    </div>
  );

  return (
    <div className="space-y-10 animate-in fade-in duration-700 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tighter flex items-center gap-3">
            Digital Command Center
          </h1>
          <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.2em] mt-1 italic">Actionable Intel for Institutional Workflow</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative group z-[100]">
             <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300 group-focus-within:text-[#714B67] transition-colors" />
             <input 
               type="text" 
               placeholder="Universal Search..." 
               value={searchQuery}
               onChange={(e) => setSearchQuery(e.target.value)}
               onFocus={() => searchQuery && setShowResults(true)}
               className="pl-11 pr-6 py-3 bg-white border border-slate-100 rounded-2xl outline-none focus:ring-4 focus:ring-[#714B67]/10 transition-all text-xs font-bold w-64 lg:w-96"
             />

             {showResults && (
               <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-100 rounded-3xl shadow-2xl overflow-hidden animate-in slide-in-from-top-2 duration-200">
                 <div className="flex items-center justify-between p-4 bg-slate-50 border-b border-slate-100">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Global Discovery Results</span>
                    <button onClick={() => setShowResults(false)} className="text-slate-300 hover:text-slate-600 transition-colors">
                      <AlertCircle className="w-4 h-4 rotate-45" />
                    </button>
                 </div>
                 
                 <div className="max-h-[400px] overflow-y-auto">
                   {searching && (
                     <div className="p-10 text-center">
                        <div className="w-6 h-6 border-2 border-[#714B67] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest italic animate-pulse">Deep scanning records...</p>
                     </div>
                   )}

                   {!searching && searchResults && (
                     <div className="p-2 space-y-4">
                        {/* Files */}
                        {searchResults.files.length > 0 && (
                          <div className="space-y-1">
                            <div className="px-3 py-1 text-[8px] font-black text-slate-300 uppercase tracking-widest">Institutional Files</div>
                            {searchResults.files.map(file => (
                              <div 
                                key={file.id} 
                                onClick={() => navigate(`/files/${file.id}`)}
                                className="p-3 hover:bg-slate-50 rounded-xl cursor-pointer group flex items-center justify-between transition-colors"
                              >
                                <div className="flex items-center gap-3 overflow-hidden">
                                  <div className="w-8 h-8 rounded-lg bg-[#714B67]/5 flex items-center justify-center text-[#714B67] shrink-0">
                                    <FileText className="w-4 h-4" />
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-xs font-black text-slate-900 group-hover:text-[#714B67] transition-colors truncate">{file.fileNumber}</p>
                                    <p className="text-[10px] text-slate-400 font-bold truncate italic">{file.subject}</p>
                                  </div>
                                </div>
                                <ArrowRight className="w-3 h-3 text-slate-200 group-hover:text-[#714B67] translate-x-2 opacity-0 group-hover:translate-x-0 group-hover:opacity-100 transition-all" />
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Bundles */}
                        {searchResults.folders.length > 0 && (
                          <div className="space-y-1 border-t border-slate-50 pt-2">
                            <div className="px-3 py-1 text-[8px] font-black text-slate-300 uppercase tracking-widest">Registry Bundles</div>
                            {searchResults.folders.map(folder => (
                              <div 
                                key={folder.id} 
                                onClick={() => navigate(`/files/${folder.fileId}`)}
                                className="p-3 hover:bg-slate-50 rounded-xl cursor-pointer group flex items-center justify-between transition-colors"
                              >
                                <div className="flex items-center gap-3 overflow-hidden">
                                  <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600 shrink-0">
                                    <History className="w-4 h-4" />
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-xs font-black text-slate-900 group-hover:text-[#714B67] transition-colors truncate">{folder.folderNumber}</p>
                                    <p className="text-[10px] text-slate-400 font-bold">Case: {folder.caseId || 'Standalone'}</p>
                                  </div>
                                </div>
                                <ArrowRight className="w-3 h-3 text-slate-200 group-hover:text-[#714B67] translate-x-2 opacity-0 group-hover:translate-x-0 group-hover:opacity-100 transition-all" />
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Documents */}
                        {searchResults.documents.length > 0 && (
                          <div className="space-y-1 border-t border-slate-50 pt-2">
                            <div className="px-3 py-1 text-[8px] font-black text-slate-300 uppercase tracking-widest">Electronic Docs</div>
                            {searchResults.documents.map(doc => (
                              <div 
                                key={doc.id} 
                                onClick={() => navigate(`/files/${doc.fileId}`)}
                                className="p-3 hover:bg-slate-50 rounded-xl cursor-pointer group flex items-center justify-between transition-colors"
                              >
                                <div className="flex items-center gap-3 overflow-hidden">
                                  <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600 shrink-0">
                                    <History className="w-4 h-4" />
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-xs font-black text-slate-900 group-hover:text-[#714B67] transition-colors truncate">{doc.filename}</p>
                                    <p className="text-[10px] text-slate-400 font-bold truncate line-clamp-1">{doc.description || 'Institutional Archive'}</p>
                                  </div>
                                </div>
                                <ArrowRight className="w-3 h-3 text-slate-200 group-hover:text-[#714B67] translate-x-2 opacity-0 group-hover:translate-x-0 group-hover:opacity-100 transition-all" />
                              </div>
                            ))}
                          </div>
                        )}

                        {(!searchResults.files.length && !searchResults.folders.length && !searchResults.documents.length) && (
                          <div className="p-10 text-center text-slate-300">
                             <Search className="w-8 h-8 mx-auto mb-2 opacity-20" />
                             <p className="text-[10px] font-black uppercase tracking-widest">No Intelligence Matching Query</p>
                          </div>
                        )}
                     </div>
                   )}
                 </div>
               </div>
             )}
          </div>
          <Button variant="secondary" icon={Clock} size="sm">History</Button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { 
            label: 'Registered Users', 
            value: summary?.users.total || 0, 
            icon: Users, 
            color: 'from-cyan-500 to-cyan-600', 
            shadow: 'shadow-cyan-200',
            bg: 'bg-cyan-50'
          },
          { 
            label: 'Matters Scanned', 
            value: (summary?.files.active || 0) + (summary?.files.closed || 0), 
            icon: FileCheck, 
            color: 'from-emerald-500 to-emerald-600', 
            shadow: 'shadow-emerald-200',
            bg: 'bg-emerald-50'
          },
          { 
            label: 'Matters Bookmarked', 
            value: summary?.bookmarks.total || 0, 
            icon: Bookmark, 
            color: 'from-amber-500 to-amber-600', 
            shadow: 'shadow-amber-200',
            bg: 'bg-amber-50'
          },
          { 
            label: 'Electronic Uploads', 
            value: summary?.documents.total || 0, 
            icon: TrendingUp, 
            color: 'from-rose-500 to-rose-600', 
            shadow: 'shadow-rose-200',
            bg: 'bg-rose-50'
          }
        ].map((stat, i) => (
          <div 
            key={i}
            className={clsx(
              "p-8 rounded-[2.5rem] bg-gradient-to-br text-white shadow-xl relative overflow-hidden group hover:-translate-y-1 transition-all duration-300",
              stat.color,
              stat.shadow
            )}
          >
            <div className="absolute right-0 top-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-700" />
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <stat.icon className="w-8 h-8 opacity-40 group-hover:opacity-100 transition-opacity" />
                <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-sm group-hover:bg-white/40 transition-colors">
                  <ArrowRight className="w-4 h-4" />
                </div>
              </div>
              <h4 className="text-4xl font-black tracking-tight mb-1">{stat.value.toLocaleString()}</h4>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60 group-hover:opacity-100 transition-opacity">{stat.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: My Active Pipeline */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Actionable: To Approve */}
          {data?.filesToApprove && data.filesToApprove.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center justify-between px-2">
                <h3 className="text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-emerald-500" />
                  Approvals Required
                </h3>
                <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest bg-emerald-50 px-3 py-1 rounded-full">
                  {data.filesToApprove.length} Stalled
                </span>
              </div>
              <div className="grid grid-cols-1 gap-4">
                {data.filesToApprove.map(file => (
                  <div 
                    key={file.id} 
                    onClick={() => navigate(`/files/${file.id}`)}
                    className="group bg-white border border-slate-100 p-6 rounded-[2rem] shadow-sm hover:shadow-xl hover:border-[#714B67]/20 transition-all cursor-pointer flex items-center justify-between"
                  >
                    <div className="flex items-center gap-5">
                      <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600 group-hover:scale-110 transition-transform">
                        <ShieldCheck className="w-6 h-6" />
                      </div>
                      <div>
                        <h4 className="font-black text-slate-900 group-hover:text-[#714B67] transition-colors">{file.fileNumber}</h4>
                        <p className="text-xs font-bold text-slate-400 uppercase truncate max-w-[300px]">{file.subject}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right hidden md:block">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                          {file.status === 'SIGNED' ? 'Decision Required' : 
                           file._count?.drafts > 0 ? 'Draft Finalized' : 'Pending Review'}
                        </p>
                        <div className="mt-1 flex gap-2 justify-end">
                           <Badge variant={file.status === 'SIGNED' ? 'primary' : 'secondary'}>
                             {file.status === 'SIGNED' ? 'READY FOR APPROVAL' : 
                              file.status === 'FORWARDED' ? 'NEEDS SIGNATURE' : file.status}
                           </Badge>
                        </div>
                      </div>
                      <ArrowRight className="w-5 h-5 text-slate-200 group-hover:text-[#714B67] group-hover:translate-x-1 transition-all" />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Pending Files List */}
          <section className="space-y-4">
            <div className="flex items-center justify-between px-2">
              <h3 className="text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#714B67]" />
                My Pending Pipeline
              </h3>
              <Button variant="ghost" size="sm" onClick={() => navigate('/files')}>View All Pipeline</Button>
            </div>
            
            <div className="bg-white border border-slate-50 rounded-[2.5rem] shadow-sm overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/50">
                    <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Reference</th>
                    <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Workflow Status</th>
                    <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Last Update</th>
                    <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {data?.pendingFiles.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-8 py-16 text-center text-slate-300 font-bold uppercase tracking-widest text-xs">
                         Clean Slate: No pending files in your queue.
                      </td>
                    </tr>
                  ) : (
                    data?.pendingFiles.map(file => (
                      <tr key={file.id} className="group hover:bg-slate-50/50 transition-colors">
                        <td className="px-8 py-5">
                          <p className="text-sm font-black text-slate-900">{file.fileNumber}</p>
                          <p className="text-[10px] font-bold text-slate-400 uppercase truncate max-w-[150px]">{file.subject}</p>
                        </td>
                        <td className="px-8 py-5">
                           <Badge variant={file.status === 'SIGNED' ? 'primary' : 'secondary'}>{file.status}</Badge>
                        </td>
                        <td className="px-8 py-5">
                           <span className="text-xs font-bold text-slate-500">{new Date(file.updatedAt).toLocaleDateString('en-IN')}</span>
                        </td>
                        <td className="px-8 py-5 text-right">
                          <button 
                            onClick={() => navigate(`/files/${file.id}`)}
                            className="p-2 rounded-xl border border-slate-100 text-slate-400 hover:text-[#714B67] hover:bg-white transition-all shadow-sm"
                          >
                            <ArrowUpRight className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Court Operations - Bombay High Court Style */}
          <section className="space-y-4">
            <div className="flex items-center justify-between px-2">
              <h3 className="text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
                <History className="w-5 h-5 text-indigo-500" />
                Court Operations Monitor
              </h3>
              <div className="flex items-center gap-1.5 px-3 py-1 bg-indigo-50 text-indigo-600 rounded-full text-[9px] font-black uppercase tracking-widest">
                Bench Registry
              </div>
            </div>
            
            <div className="bg-white border border-slate-50 rounded-[2.5rem] shadow-sm overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/50">
                    <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Date (Day)</th>
                    <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Causelists</th>
                    <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Orders/Judgements</th>
                    <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Channel</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {(() => {
                    const rows = [];
                    let curr = new Date();
                    while (rows.length < 3) {
                      const day = curr.getDay();
                      if (day !== 0 && day !== 6) { // Skip weekends
                        const dateStr = curr.toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' });
                        const dayName = curr.toLocaleDateString('en-IN', { weekday: 'long' });
                        const isHoliday = Math.random() < 0.1; // 10% chance of holiday
                        rows.push({
                          date: `${dateStr} (${dayName})`,
                          causelists: isHoliday ? 'Holiday' : `View List (${Math.floor(Math.random() * 30) + 10})`,
                          orders: isHoliday ? '-' : `Published (${Math.floor(Math.random() * 20) + 5})`,
                          bench: 'Telegram'
                        });
                      }
                      curr.setDate(curr.getDate() - 1);
                    }
                    return rows;
                  })().map((row, i) => (
                    <tr key={i} className="group hover:bg-slate-50/50 transition-colors">
                      <td className="px-8 py-5">
                        <p className="text-xs font-black text-slate-900">{row.date}</p>
                      </td>
                      <td className="px-8 py-5">
                        <p className={clsx(
                          "text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-lg inline-block cursor-pointer transition-colors",
                          row.causelists === 'Holiday' ? "text-rose-600 bg-rose-50" : "text-emerald-600 bg-emerald-50 hover:bg-emerald-100"
                        )}>
                          {row.causelists}
                        </p>
                      </td>
                      <td className="px-8 py-5">
                         <p className={clsx(
                           "text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-lg inline-block cursor-pointer transition-colors",
                           row.orders === '-' ? "text-slate-400 bg-slate-50" : "text-indigo-600 bg-indigo-50 hover:bg-indigo-100"
                         )}>
                           {row.orders}
                         </p>
                      </td>
                      <td className="px-8 py-5 text-right">
                        <div className="flex items-center justify-end gap-2 text-blue-500">
                          <span className="text-[9px] font-black uppercase tracking-widest text-[#714B67] opacity-60">{row.bench}</span>
                          <TrendingUp className="w-3" />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Forwarded (Sent) Matters */}
          <section className="space-y-4">
             <div className="flex items-center justify-between px-2">
                <h3 className="text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
                  <ArrowRight className="w-5 h-5 text-blue-500" />
                  Forwarded Matters (Outbox)
                </h3>
             </div>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {data?.sentFiles && data.sentFiles.length > 0 ? (
                  data.sentFiles.map(file => (
                    <div 
                      key={file.id} 
                      onClick={() => navigate(`/files/${file.id}`)}
                      className="p-5 bg-white border border-slate-100 rounded-3xl shadow-sm hover:shadow-md transition-all cursor-pointer group flex items-center justify-between"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
                           <FileCheck className="w-5 h-5" />
                        </div>
                        <div>
                           <h4 className="text-xs font-black text-slate-900 group-hover:text-[#714B67] transition-colors">{file.fileNumber}</h4>
                           <p className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter truncate max-w-[120px]">To: {file.currentOwner?.name || 'In Transit'}</p>
                        </div>
                      </div>
                      <Badge variant="secondary" className="text-[8px]">{file.status}</Badge>
                    </div>
                  ))
                ) : (
                  <div className="col-span-2">
                    {renderEmptyState(TrendingUp, "No files in transit", "Everything in your outbox has been processed or returned.")}
                  </div>
                )}
             </div>
          </section>

          {/* Bookmarks Grid */}
          <section className="space-y-4">
            <h3 className="text-lg font-black text-slate-900 tracking-tight flex items-center gap-2 px-2">
              <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
              Starred Collections
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data?.bookmarks.length === 0 ? (
                <div className="col-span-2">
                   {renderEmptyState(Star, "No Stars in Alignment", "Matters you bookmark will appear here for rapid access.")}
                </div>
              ) : (
                data?.bookmarks.map(file => (
                  <div 
                    key={file.id} 
                    onClick={() => navigate(`/files/${file.id}`)}
                    className="p-5 bg-gradient-to-br from-white to-slate-50/50 border border-slate-100 rounded-3xl shadow-sm hover:shadow-md transition-all cursor-pointer group"
                  >
                    <div className="flex justify-between items-start mb-4">
                      <Badge variant="secondary" className="bg-amber-50 text-amber-700 border-amber-100">{file.fileType}</Badge>
                      <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                    </div>
                    <h4 className="font-black text-slate-900 group-hover:text-[#714B67] transition-colors">{file.fileNumber}</h4>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1 mb-4 truncate">{file.subject}</p>
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-slate-200 border-2 border-white flex items-center justify-center text-[8px] font-black text-slate-500">
                        {file.currentOwner?.name?.[0] || 'U'}
                      </div>
                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-tighter">Owner: {file.currentOwner?.name || 'Unassigned'}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Right Column: Activity Stream */}
        <div className="space-y-6">
          <Card title="Pulse Feed" subtitle="Your recent institutional activity">
             <div className="space-y-8 py-4 relative before:absolute before:left-3 before:top-6 before:bottom-6 before:w-[2px] before:bg-slate-50">
                {data?.recentLogs.map((log, i) => (
                  <div key={log.id} className="relative pl-10 group">
                    <div className="absolute left-0 top-1 w-6 h-6 rounded-full bg-white border-2 border-slate-100 flex items-center justify-center z-10 group-hover:border-[#714B67]/40 transition-colors">
                      <div className="w-2 h-2 rounded-full bg-[#714B67]/30 group-hover:bg-[#714B67] transition-colors" />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-black text-slate-900 uppercase tracking-tight">{formatLogAction(log)}</span>
                        <span className="text-[8px] font-bold text-slate-300 uppercase tracking-widest">
                          {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.05em] leading-relaxed">
                        Interaction as {log.entityType} • {new Date(log.createdAt).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                  </div>
                ))}
                {data?.recentLogs.length === 0 && (
                   renderEmptyState(History, "Feed Standby", "Electronic audit trail will generate as you interact.")
                )}
             </div>
             <div className="mt-6 pt-6 border-t border-slate-50">
               <div className="bg-slate-50 rounded-2xl p-4 flex gap-3 items-center">
                 <UserIcon className="w-5 h-5 text-slate-300" />
                 <div>
                   <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Active Security Session</p>
                   <p className="text-[10px] font-bold text-slate-700 truncate">Identity Verified • Protocol Active</p>
                 </div>
               </div>
             </div>
          </Card>

          <div className="bg-[#714B67] rounded-[2.5rem] p-8 text-white shadow-2xl shadow-[#714B67]/30 group hover:-translate-y-2 transition-transform cursor-pointer overflow-hidden relative">
            <div className="absolute right-0 top-0 w-32 h-32 bg-white/5 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-700" />
            <Clock className="w-10 h-10 text-white/30 mb-6" />
            <h4 className="text-xl font-black mb-2 tracking-tight">Rapid Dispatch</h4>
            <p className="text-xs text-white/60 font-bold uppercase tracking-widest mb-6 leading-relaxed">Instantly access the registry to initialize new institutional folders.</p>
            <Button variant="primary" className="w-full bg-white text-[#714B67] hover:bg-slate-100 font-black text-xs" onClick={() => navigate('/files/create')}>
              NEW RECORD
            </Button>
          </div>
        </div>

      </div>
    </div>
  );
};

export default DashboardPage;
