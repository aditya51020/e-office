import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { documentService, fileService, FileRecord, Document, DocumentType } from '../services/api';
import { 
  FileText, 
  ArrowLeft, 
  Download, 
  Plus,
  Calendar,
  Layers,
  History,
  Info,
  Eye
} from 'lucide-react';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import DocumentViewerModal from '../components/common/DocumentViewerModal';

const DocumentListPage = () => {
  const { id } = useParams<{ id: string }>(); // File ID
  const navigate = useNavigate();
  const [fileRecord, setFileRecord] = useState<FileRecord | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewingDoc, setViewingDoc] = useState<Document | null>(null);

  const isGlobalView = !id;

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    try {
      setLoading(true);
      if (id) {
        const [f, d] = await Promise.all([
          fileService.getFileById(id),
          documentService.getDocuments(id)
        ]);
        setFileRecord(f);
        setDocuments(d);
      } else {
        const d = await documentService.getDocuments();
        setDocuments(d);
        setFileRecord(null);
      }
    } catch (err) {
      console.error('Failed to fetch documents', err);
    } finally {
      setLoading(false);
    }
  };

  const groupedDocs = documents.reduce((acc, doc) => {
    if (!acc[doc.documentType]) acc[doc.documentType] = [];
    acc[doc.documentType].push(doc);
    return acc;
  }, {} as Record<DocumentType, Document[]>);

  if (loading) return <div className="p-20 text-center text-slate-400 font-bold uppercase tracking-widest text-xs animate-pulse">Retrieving digital file archives...</div>;

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(isGlobalView ? '/files' : `/files/${id}`)}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tighter">
              {isGlobalView ? 'Digital Artifacts' : 'File Artifacts'}
            </h1>
            <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.2em] mt-1 italic">
              {isGlobalView ? 'Global Electronic Document Repository' : `Digital Document Repository - File: ${fileRecord?.fileNumber} / ${fileRecord?.subject}`}
            </p>
          </div>
        </div>
        {!isGlobalView && (
          <Button 
            variant="secondary" 
            icon={Plus}
            onClick={() => navigate(`/files/${id}/documents/upload`)}
            className="shadow-lg shadow-[#00A09D]/20"
          >
            Add Document
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="md:col-span-1 space-y-4">
          <Card title="Classification" subtitle="Browse by document type">
            <div className="space-y-2 py-2">
              {Object.keys(groupedDocs).map(type => (
                <div key={type} className="flex items-center justify-between p-2 rounded-xl border border-transparent hover:bg-slate-50 cursor-pointer group">
                  <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest">{type.replace('_', ' ')}</span>
                  <span className="bg-slate-100 text-slate-500 font-black text-[10px] px-2 py-1 rounded-lg group-hover:bg-[#714B67]/10 group-hover:text-[#714B67]">{groupedDocs[type as DocumentType].length}</span>
                </div>
              ))}
            </div>
          </Card>
          <div className="p-6 bg-[#714B67]/5 rounded-3xl border border-[#714B67]/10">
            <Info className="w-5 h-5 text-[#714B67] mb-2" />
            <p className="text-[10px] font-bold text-[#714B67] uppercase tracking-widest leading-relaxed">
              All documents are cryptographically signed and stored in compliance with institutional data standards.
            </p>
          </div>
        </div>

        <div className="md:col-span-3 space-y-6">
          {Object.keys(groupedDocs).map((type) => (
            <div key={type} className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="h-0.5 flex-grow bg-slate-100"></div>
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">{type.replace('_', ' ')}</h3>
                <div className="h-0.5 flex-grow bg-slate-100"></div>
              </div>

              <div className="grid grid-cols-1 gap-4">
                {groupedDocs[type as DocumentType].map((doc) => (
                  <Card key={doc.id} className="group hover:scale-[1.01] transition-transform">
                    <div className="flex items-center justify-between p-2">
                      <div className="flex items-center gap-6">
                        <div className="w-12 h-12 rounded-2xl bg-slate-50 group-hover:bg-[#00A09D]/5 flex items-center justify-center text-slate-300 group-hover:text-[#00A09D] transition-colors">
                          <FileText className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-sm font-black text-slate-900 line-clamp-1">{doc.filename}</p>
                          <div className="flex items-center gap-4 mt-1">
                            {isGlobalView && (
                              <div className="flex items-center gap-1.5 text-[9px] font-black text-[#714B67] uppercase tracking-widest bg-[#714B67]/5 px-2 py-0.5 rounded-lg">
                                {doc.file?.fileNumber || 'Unlinked'}
                              </div>
                            )}
                            <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                              <Calendar className="w-3 h-3" />
                              {new Date(doc.uploadDate).toLocaleDateString('en-IN')}
                            </div>
                            <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#714B67] uppercase tracking-widest">
                              <History className="w-3 h-3" />
                              Version {doc.versionNumber}
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          icon={Eye}
                          className="opacity-0 group-hover:opacity-100"
                          onClick={() => setViewingDoc(doc)}
                        >
                          Preview
                        </Button>
                        <Button variant="secondary" size="icon" className="shadow-lg shadow-[#00A09D]/10"><Download className="w-4 h-4" /></Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          ))}

        </div>
      </div>

      {/* Document Viewer Modal */}
      {viewingDoc && (
        <DocumentViewerModal
          documentId={viewingDoc.id}
          filename={viewingDoc.filename}
          mimetype={viewingDoc.mimetype}
          onClose={() => setViewingDoc(null)}
        />
      )}
    </div>
  );
};

export default DocumentListPage;
