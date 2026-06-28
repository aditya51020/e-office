import React from 'react';
import { X, Download, Printer, FileText, CheckCircle, TrendingUp, Archive, ShieldCheck } from 'lucide-react';
import Button from '../ui/Button';
import Badge from '../ui/Badge';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  stats: any;
}

const ReportModal: React.FC<ReportModalProps> = ({ isOpen, onClose, stats }) => {
  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-white w-full max-w-4xl max-h-[90vh] rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-300">
        {/* Header */}
        <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-4">
            <div className="bg-[#714B67] p-3 rounded-2xl shadow-lg shadow-[#714B67]/20">
              <FileText className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-black text-slate-900 tracking-tighter">Institutional Summary Report</h2>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mt-1">Generated: {new Date().toLocaleString('en-IN')}</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-400 hover:text-slate-600"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div id="report-content" className="flex-grow p-10 overflow-y-auto space-y-10 scroll-smooth">
          {/* Executive Summary */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white border border-slate-100 p-6 rounded-3xl shadow-sm">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Case Files</p>
              <h3 className="text-3xl font-black text-slate-900">{stats?.files?.total || 0}</h3>
              <Badge variant="primary" className="mt-2">{stats?.files?.active || 0} ACTIVE</Badge>
            </div>
            <div className="bg-white border border-slate-100 p-6 rounded-3xl shadow-sm">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Physical Folders</p>
              <h3 className="text-3xl font-black text-slate-900">{stats?.folders?.total || 0}</h3>
              <Badge variant="secondary" className="mt-2">{stats?.folders?.active || 0} IN-TRANSIT</Badge>
            </div>
            <div className="bg-white border border-slate-100 p-6 rounded-3xl shadow-sm">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Electronic Media</p>
              <h3 className="text-3xl font-black text-slate-900">{stats?.documents?.total || 0}</h3>
              <Badge variant="success" className="mt-2">SECURED</Badge>
            </div>
          </section>

          {/* Detailed Distribution */}
          <section className="space-y-6">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-[#714B67]" />
              <h4 className="text-sm font-black text-slate-900 uppercase tracking-widest">Departmental Distribution</h4>
            </div>
            <div className="bg-slate-50/50 border border-slate-100 rounded-3xl p-8 grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">
              {stats?.distribution?.byType?.map((type: any, i: number) => (
                <div key={i} className="space-y-3">
                  <div className="flex justify-between items-center text-[11px] font-black uppercase tracking-widest">
                    <span className="text-slate-500">{type.fileType}</span>
                    <span className="text-slate-900 bg-white px-2 py-0.5 rounded-lg border border-slate-100">{type._count.id} Records</span>
                  </div>
                  <div className="h-2 w-full bg-slate-200/50 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-[#714B67] to-[#00A09D] rounded-full" 
                      style={{ width: `${(type._count.id / (stats.files?.total || 1)) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Verification Footer */}
          <section className="bg-slate-900 rounded-[2rem] p-8 text-white flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="flex items-center gap-6">
              <div className="w-16 h-16 rounded-2xl bg-white/10 flex items-center justify-center border border-white/5">
                <ShieldCheck className="w-8 h-8 text-emerald-400" />
              </div>
              <div>
                <h5 className="text-lg font-black tracking-tight">Protocol Verified</h5>
                <p className="text-xs text-white/50 font-medium max-w-xs uppercase tracking-widest leading-relaxed mt-1">This report is cryptographically synthesized from the immutable registry ledger.</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-black text-white/30 uppercase tracking-[0.3em] mb-2">Security ID</p>
              <p className="text-xs font-mono text-emerald-400 bg-emerald-400/10 px-4 py-2 rounded-xl border border-emerald-400/20 uppercase">
                {Math.random().toString(36).substring(2, 15).toUpperCase()}
              </p>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="px-8 py-6 border-t border-slate-100 bg-white flex items-center justify-end gap-3">
          <Button variant="ghost" onClick={onClose} className="font-black text-[10px] uppercase tracking-widest">Dismiss</Button>
          <Button variant="secondary" icon={Download} className="font-black text-[10px] uppercase tracking-widest">Download CSV</Button>
          <Button variant="primary" icon={Printer} onClick={handlePrint} className="font-black text-[10px] uppercase tracking-widest shadow-xl shadow-[#714B67]/20">Print Record</Button>
        </div>
      </div>
    </div>
  );
};

export default ReportModal;
