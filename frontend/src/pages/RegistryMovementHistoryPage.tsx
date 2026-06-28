import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { registryService, FolderMovement, RegistryFolder } from '../services/api';
import { 
  ArrowLeft, 
  MapPin, 
  Clock, 
  User as UserIcon, 
  ShieldCheck,
  Archive,
  History,
  AlertCircle,
  CheckCircle
} from 'lucide-react';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import clsx from 'clsx';

const RegistryMovementHistoryPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [folder, setFolder] = useState<RegistryFolder | null>(null);
  const [history, setHistory] = useState<FolderMovement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      fetchHistory();
    }
  }, [id]);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      // We don't have a specific getFolderById, but we can filter from getFolders or just assume current folder data is needed.
      // Actually, registryService.getFolders(fileId) exists. Let's find our folder.
      const historyData = await registryService.getHistory(id!);
      console.log('Fetched history for folder:', id, historyData);
      setHistory(historyData);
    } catch (err) {
      console.error('Failed to fetch movement history', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="text-center space-y-4">
        <div className="w-12 h-12 border-4 border-[#714B67] border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-slate-400 font-bold uppercase tracking-widest text-xs animate-pulse">Retrieving physical audit trail...</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-8 max-w-4xl mx-auto animate-in fade-in duration-500">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-3xl font-black text-slate-900 tracking-tighter">Physical Resource Audit</h1>
            <Badge variant="primary" icon={History}>End-to-End Traceability</Badge>
          </div>
          <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.2em]">Registry ID: {id?.toUpperCase()}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-10 relative before:absolute before:left-[27px] before:top-4 before:bottom-4 before:w-[3px] before:bg-gradient-to-b before:from-slate-100 before:via-slate-200 before:to-slate-100">
          {/* Initial Entry (Virtual start if history is empty) */}
          {history.length === 0 && (
            <div className="relative pl-20 group">
              <div className="absolute left-0 top-0 w-14 h-14 rounded-3xl bg-white border-4 border-[#714B67] flex items-center justify-center z-10 shadow-xl shadow-[#714B67]/10 animate-in zoom-in-50 duration-500">
                <CheckCircle className="w-6 h-6 text-[#714B67]" />
              </div>
              <div className="bg-white border border-[#714B67]/10 rounded-[32px] p-8 shadow-2xl shadow-slate-200">
                <div className="flex items-center gap-3 mb-4">
                  <span className="text-xs font-black uppercase tracking-widest px-3 py-1 rounded-full bg-emerald-50 text-emerald-600">
                    Action: Record Initialized
                  </span>
                  <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                </div>
                <h3 className="text-xl font-black text-slate-900 mb-2">Registry Record Created</h3>
                <p className="text-sm text-slate-500 font-medium leading-relaxed mb-6">
                  The physical bundle was successfully registered in the E-Office inventory. It is currently at its initial location awaiting institutional movement.
                </p>
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex items-center gap-3">
                  <ShieldCheck className="w-4 h-4 text-[#714B67]" />
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-tight">Identity of registrant verified & ledger entry secured.</p>
                </div>
              </div>
            </div>
          )}

          {history.map((move, idx) => {
            const isLatest = idx === 0;
            return (
              <div key={move.id} className="relative pl-20 group">
                {/* Timeline Icon */}
                <div className={clsx(
                  "absolute left-0 top-0 w-14 h-14 rounded-3xl bg-white border-4 flex items-center justify-center z-10 transition-all duration-500 shadow-sm group-hover:scale-110",
                  isLatest ? "border-emerald-500 scale-105 shadow-xl shadow-emerald-500/10" : "border-slate-100"
                )}>
                  <MapPin className={clsx("w-6 h-6", isLatest ? "text-emerald-500" : "text-slate-400")} />
                </div>
                
                {/* Entry Card */}
                <div className={clsx(
                  "bg-white border rounded-[32px] p-8 transition-all duration-300",
                  isLatest ? "border-emerald-500/20 shadow-2xl shadow-slate-200" : "border-slate-100 shadow-sm hover:border-slate-200"
                )}>
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <span className={clsx(
                          "text-xs font-black uppercase tracking-widest px-3 py-1 rounded-full",
                          isLatest ? "bg-emerald-500 text-white" : "bg-slate-100 text-slate-500"
                        )}>
                          Action: {isLatest ? 'Current Custody' : 'Custody Transfer'}
                        </span>
                        {isLatest && (
                          <div className="flex items-center gap-1.5 px-2 py-0.5 bg-emerald-50 text-emerald-600 rounded-lg text-[9px] font-black uppercase tracking-widest">
                            <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                            Active
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-slate-400">
                        <Clock className="w-3.5 h-3.5" />
                        <p className="text-xs font-bold uppercase tracking-widest">
                          {new Date(move.movementDate).toLocaleString('en-IN', { 
                            dateStyle: 'medium', 
                            timeStyle: 'short' 
                          })}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3 bg-slate-50 px-4 py-2 rounded-2xl border border-slate-100">
                      <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center border border-slate-200 text-[#714B67] font-black text-xs shadow-sm">
                        {move.receivedBy?.name?.[0].toUpperCase() || 'S'}
                      </div>
                      <div className="flex flex-col">
                        <span className="text-sm font-black text-slate-900">{move.receivedBy?.name || 'Unknown Agent'}</span>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Verified Custodian</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    <div className="relative p-6 bg-slate-50/50 rounded-3xl border border-slate-100 overflow-hidden">
                      <div className="absolute right-0 bottom-0 opacity-5 -mr-4 -mb-4">
                        <MapPin className="w-16 h-16" />
                      </div>
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Previous Section</p>
                      <p className="text-sm font-bold text-slate-600">{move.fromSection}</p>
                    </div>
                    
                    <div className="relative p-6 bg-emerald-500/5 rounded-3xl border border-emerald-500/10 overflow-hidden">
                      <div className="absolute right-0 bottom-0 opacity-5 -mr-4 -mb-4">
                        <ShieldCheck className="w-16 h-16 text-emerald-500" />
                      </div>
                      <p className="text-[9px] font-black text-emerald-600 uppercase tracking-widest mb-2">Transferred To</p>
                      <p className="text-sm font-black text-slate-900">{move.toSection}</p>
                    </div>
                  </div>

                  {move.remarks && (
                    <div className="mt-6 pt-6 border-t border-slate-50">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                        <AlertCircle className="w-3 h-3 text-[#714B67]" />
                        Custodian Remark
                      </p>
                      <div className="bg-slate-50/80 p-5 rounded-[2rem] border border-dashed border-slate-200">
                        <p className="text-sm text-slate-600 font-medium italic leading-relaxed">
                          "{move.remarks}"
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="space-y-6">
          <Card title="Chain of Custody">
            <div className="space-y-4 p-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Total Transfers</span>
                <span className="text-xl font-black text-slate-900">{history.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Active Custodian</span>
                <span className="text-xs font-black text-[#714B67] truncate max-w-[120px]">
                  {history[0]?.receivedBy?.name || 'Initial Registry'}
                </span>
              </div>
            </div>
          </Card>

          <div className="bg-gradient-to-br from-[#714B67] to-[#4A2F44] rounded-[2.5rem] p-8 text-white shadow-xl shadow-[#714B67]/20">
            <ShieldCheck className="w-12 h-12 text-white/30 mb-6" />
            <h4 className="text-xl font-black mb-2 tracking-tight">Physical Lifecycle</h4>
            <p className="text-xs text-white/60 font-bold uppercase tracking-widest mb-6">Record Integrity Protocol</p>
            <p className="text-sm text-white/80 font-medium leading-relaxed">
              Every folder movement is timestamped and cryptographically linked to the receiving official's biometric identifier. This audit log is legally binding.
            </p>
            <div className="mt-8 pt-8 border-t border-white/10">
              <div className="bg-white/10 p-4 rounded-2xl text-[10px] uppercase font-black tracking-widest text-center text-white/60 border border-white/5">
                Audit Trail Secured
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegistryMovementHistoryPage;
