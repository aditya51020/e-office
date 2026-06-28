/// <reference types="vite/client" />
import React, { useState, useEffect } from 'react';
import { X, Download, FileText, ExternalLink, ShieldCheck, Tag, Plus, Trash2, List } from 'lucide-react';
import Button from '../ui/Button';
import { documentBookmarkService, DocumentBookmark } from '../../services/api';
import toast from 'react-hot-toast';

interface DocumentViewerModalProps {
  documentId: string;
  filename: string;
  mimetype: string;
  totalPages?: number;
  onClose: () => void;
}

const DOCUMENT_TYPES = [
  "Judgement", "Letter", "313 Statement", "Affidavit", "Memo", "Applications", 
  "Attendance", "Award", "Bail Bonds", "Petition", "Certified Copy", "Charge", 
  "Charge Sheet", "Check Slip", "Claim", "Compliance", "Comprom", 
  "Conviction Warrant", "Copy Application", "Decree", "Deposition", "Exhibits", 
  "IA", "Issues", "List Of Documents", "Lower Court Record", "Miscellaneous Papers", 
  "NoteSheet", "Notice", "Objections", "Orders", "Order Sheet", "Paper Drafts", 
  "Plaint", "Plea", "Probate Certificate", "Process", "Table Of Contents", 
  "Title Page", "Vakalath", "Written", "Memo Of Appeal", "Citations"
];

const DocumentViewerModal: React.FC<DocumentViewerModalProps> = ({ 
  documentId, 
  filename, 
  mimetype, 
  totalPages,
  onClose 
}) => {
  const [isIndexOpen, setIsIndexOpen] = useState(false);
  const [bookmarks, setBookmarks] = useState<DocumentBookmark[]>([]);
  const [loading, setLoading] = useState(false);
  const [newType, setNewType] = useState('Judgement');
  const [startPage, setStartPage] = useState('1');
  const [endPage, setEndPage] = useState('1');
  const [submitting, setSubmitting] = useState(false);

  const token = sessionStorage.getItem('e-office-token');
  const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';
  const [currentUrl, setCurrentUrl] = useState(`${baseUrl}/documents/${documentId}/view${token ? `?token=${token}` : ''}`);

  const isPdf = 
    mimetype === 'application/pdf' || 
    mimetype === 'application/x-pdf' || 
    filename.toLowerCase().endsWith('.pdf');
  
  const isImage = mimetype.startsWith('image/');

  useEffect(() => {
    fetchBookmarks();
  }, [documentId]);

  const fetchBookmarks = async () => {
    try {
      setLoading(true);
      const data = await documentBookmarkService.getBookmarks(documentId);
      setBookmarks(data);
    } catch (err) {
      console.error('Failed to fetch bookmarks', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBookmark = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!startPage || !endPage) return;
    
    try {
      setSubmitting(true);
      const start = parseInt(startPage);
      const end = parseInt(endPage);

      // Range Validation
      if (totalPages && totalPages > 0) {
        if (start < 1 || start > totalPages) {
          toast.error(`Start page must be between 1 and ${totalPages}`);
          return;
        }
        if (end < start || end > totalPages) {
          toast.error(`End page must be between ${start} and ${totalPages}`);
          return;
        }
      } else if (start < 1 || end < start) {
        toast.error('Invalid page range');
        return;
      }

      await documentBookmarkService.create(documentId, {
        type: newType,
        startPage: start,
        endPage: end
      });
      toast.success('Virtual index updated.');
      fetchBookmarks();
      setStartPage('');
      setEndPage('');
    } catch (err) {
      toast.error('Failed to create index.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteBookmark = async (id: string) => {
    try {
      await documentBookmarkService.delete(id);
      toast.success('Index removed.');
      fetchBookmarks();
    } catch (err) {
      toast.error('Failed to remove index.');
    }
  };

  const jumpToPage = (page: number) => {
    const freshUrl = `${baseUrl}/documents/${documentId}/view${token ? `?token=${token}` : ''}#page=${page}`;
    setCurrentUrl(freshUrl);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8 animate-in fade-in duration-300">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" 
        onClick={onClose}
      />
      
      {/* Modal Content */}
      <div className="relative w-full max-w-7xl h-full max-h-[90vh] bg-white rounded-[32px] shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 slide-in-from-bottom-8 duration-500">
        
        {/* Header */}
        <div className="px-8 py-5 border-b border-slate-100 flex items-center justify-between bg-white shrink-0">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#714B67]/5 flex items-center justify-center border border-[#714B67]/10">
              <FileText className="w-6 h-6 text-[#714B67]" />
            </div>
            <div>
              <h3 className="text-xl font-black text-slate-900 tracking-tight leading-tight">{filename}</h3>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{mimetype}</span>
                <span className="w-1 h-1 rounded-full bg-slate-200" />
                <div className="flex items-center gap-1 text-[#00A09D] text-[10px] font-black uppercase tracking-widest">
                  <ShieldCheck className="w-3 h-3" />
                  Secured Protocol
                </div>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Button 
              variant={isIndexOpen ? 'primary' : 'secondary'} 
              size="sm" 
              icon={Tag} 
              onClick={() => setIsIndexOpen(!isIndexOpen)}
              className="rounded-xl px-4"
            >
              {isIndexOpen ? 'Close Index' : 'Virtual Index'}
            </Button>
            <div className="w-px h-6 bg-slate-100 mx-2" />
            <a href={currentUrl} download={filename}>
              <Button variant="ghost" size="icon" className="rounded-xl">
                <Download className="w-5 h-5 text-slate-400" />
              </Button>
            </a>
            <button 
              onClick={onClose}
              className="p-2.5 bg-slate-50 hover:bg-rose-50 text-slate-400 hover:text-rose-500 rounded-xl transition-all"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>
 
        <div className="flex flex-1 overflow-hidden">
          {/* Viewer Area */}
          <div className="flex-grow bg-slate-800 p-4 relative flex items-center justify-center overflow-auto transition-all">
            {isPdf ? (
              <iframe 
                src={`${currentUrl}${currentUrl.includes('#') ? '' : '#toolbar=0'}`} 
                className="w-full h-full rounded-2xl shadow-2xl bg-white border-none"
                title={filename}
              />
            ) : isImage ? (
              <img 
                src={currentUrl} 
                alt={filename} 
                className="max-w-full max-h-full object-contain rounded-lg shadow-2xl animate-in zoom-in-105 duration-700"
              />
            ) : (
              <div className="text-center space-y-6 max-w-md mx-auto p-12 bg-white rounded-[32px] shadow-2xl">
                <div className="w-20 h-20 bg-slate-50 rounded-3xl flex items-center justify-center mx-auto border-2 border-dashed border-slate-200">
                  <FileText className="w-10 h-10 text-slate-300" />
                </div>
                <div className="space-y-2">
                  <h4 className="text-xl font-black text-slate-900 tracking-tight">Preview Unavailable</h4>
                  <p className="text-sm text-slate-500 font-medium leading-relaxed">
                    This file format cannot be rendered here.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Index Sidebar */}
          {isIndexOpen && (
            <div className="w-96 bg-white border-l border-slate-100 flex flex-col animate-in slide-in-from-right-8 duration-300">
              <div className="p-6 border-b border-slate-50">
                <h4 className="font-black text-slate-900 flex items-center gap-2">
                  <List className="w-4 h-4 text-[#714B67]" />
                  Internal Markers
                </h4>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Virtual Document Indexing</p>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-8">
                {/* Form */}
                <form onSubmit={handleCreateBookmark} className="space-y-4 bg-slate-50/50 p-5 rounded-[2rem] border border-slate-100">
                  <div className="space-y-2">
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest pl-1">Document Type</label>
                    <select 
                      className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold focus:ring-4 focus:ring-[#714B67]/10 outline-none"
                      value={newType}
                      onChange={(e) => setNewType(e.target.value)}
                    >
                      {DOCUMENT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest pl-1">Start Page</label>
                      <input 
                        type="number" 
                        min="1"
                        className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold focus:ring-4 focus:ring-[#714B67]/10 outline-none"
                        value={startPage}
                        onChange={(e) => setStartPage(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest pl-1">End Page</label>
                      <input 
                        type="number" 
                        min="1"
                        className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold focus:ring-4 focus:ring-[#714B67]/10 outline-none"
                        value={endPage}
                        onChange={(e) => setEndPage(e.target.value)}
                      />
                    </div>
                  </div>

                  <Button 
                    type="submit" 
                    variant="primary" 
                    className="w-full py-2.5 text-[10px] font-black"
                    loading={submitting}
                    icon={Plus}
                  >
                    Add Marker
                  </Button>
                </form>

                {/* List */}
                <div className="space-y-4">
                  <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Active Indices</h5>
                  {bookmarks.length === 0 ? (
                    <div className="py-12 text-center text-slate-300">
                      <Tag className="w-8 h-8 mx-auto mb-2 opacity-20" />
                      <p className="text-[10px] font-bold uppercase tracking-widest">No markers added</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {bookmarks.map((bm) => (
                        <div 
                          key={bm.id} 
                          className="group p-4 bg-white border border-slate-100 rounded-2xl hover:border-[#714B67]/30 transition-all cursor-pointer shadow-sm"
                          onClick={() => jumpToPage(bm.startPage)}
                        >
                          <div className="flex items-start justify-between">
                            <div>
                              <p className="text-xs font-black text-slate-900 group-hover:text-[#714B67] transition-colors">{bm.type}</p>
                              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">Page {bm.startPage} - {bm.endPage}</p>
                            </div>
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteBookmark(bm.id);
                              }}
                              className="p-1.5 opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-500 transition-all"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="px-8 py-3 bg-white border-t border-slate-50 flex items-center justify-between shrink-0">
          <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.3em]">
            Institutional Document Control &bull; Confidential
          </p>
          <div className="flex items-center gap-4 text-[10px] font-black text-slate-400">
            <span>Total Pages: {totalPages || 'Ready'}</span>
            <span>Version: 2.0</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DocumentViewerModal;
