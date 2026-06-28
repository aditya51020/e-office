import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { documentService, registryService, fileService, FileRecord, RegistryFolder, DocumentType } from '../services/api';
import { 
  Upload, 
  FileText, 
  CheckCircle, 
  AlertCircle, 
  ArrowLeft, 
  X, 
  ShieldCheck,
  FileCheck
} from 'lucide-react';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';

const DocumentUploadPage = () => {
  const { id } = useParams<{ id: string }>(); // File ID
  const navigate = useNavigate();
  const [fileRecord, setFileRecord] = useState<FileRecord | null>(null);
  const [folders, setFolders] = useState<RegistryFolder[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    folderId: '',
    documentType: 'CORRESPONDENCE' as DocumentType,
    description: '',
    file: null as File | null
  });

  useEffect(() => {
    if (id) {
      fetchData();
    }
  }, [id]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [f, b] = await Promise.all([
        fileService.getFileById(id!),
        registryService.getFolders(id)
      ]);
      setFileRecord(f);
      setFolders(b);
    } catch (err) {
      console.error('Failed to fetch data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFormData({ ...formData, file: e.target.files[0] });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.file) {
      setError('Please select a file to upload');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      
      const payload = new FormData();
      payload.append('fileId', id!);
      payload.append('folderId', formData.folderId);
      payload.append('documentType', formData.documentType);
      payload.append('description', formData.description);
      payload.append('file', formData.file);

      await documentService.uploadDocument(payload);
      setSuccess(true);
      setTimeout(() => navigate(-1), 1500);
    } catch (err) {
      console.error('Upload failed', err);
      setError('Failed to upload document. Please check the file format and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="p-20 text-center text-slate-400 font-bold uppercase tracking-widest text-xs animate-pulse">Scanning file records...</div>;

  if (success) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <CheckCircle className="w-16 h-16 text-[#00A09D] mb-4 animate-bounce" />
        <h2 className="text-2xl font-black text-slate-900 tracking-tighter">Document Digitized & Filed</h2>
        <p className="text-slate-500 mt-2 font-bold uppercase tracking-widest text-[10px]">Updating electronic office record...</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tighter">Digital Document Upload</h1>
          <p className="text-[#714B67] font-bold uppercase text-[10px] tracking-[0.2em] mt-1">
            Institutional Digital Filing System
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card title="Document Metadata" subtitle="Classify the document within the electronic file structure">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-2">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Document Type *</label>
              <select
                required
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-[#714B67]/10 outline-none font-bold text-sm"
                value={formData.documentType}
                onChange={(e) => setFormData({ ...formData, documentType: e.target.value as DocumentType })}
              >
                <option value="NOTE_SHEET">NOTE SHEET</option>
                <option value="CORRESPONDENCE">CORRESPONDENCE</option>
                <option value="DRAFT">DRAFT</option>
                <option value="ANNEXURE">ANNEXURE</option>
                <option value="ORDER">ORDER</option>
                <option value="MINUTES">MINUTES</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Link to Registry Folder (Optional)</label>
              <select
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-[#714B67]/10 outline-none font-bold text-sm"
                value={formData.folderId}
                onChange={(e) => setFormData({ ...formData, folderId: e.target.value })}
              >
                <option value="">None (File Level Only)</option>
                {folders.map(f => <option key={f.id} value={f.id}>{f.folderNumber} ({f.currentLocation})</option>)}
              </select>
            </div>

            <div className="space-y-2 md:col-span-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Description</label>
              <textarea
                rows={2}
                placeholder="Brief summary of document contents..."
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-[#714B67]/10 outline-none font-bold text-sm"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>
          </div>
        </Card>

        <Card>
          <div className="p-2">
            <div className="border-2 border-dashed border-slate-200 rounded-2xl p-10 flex flex-col items-center justify-center space-y-4 hover:border-[#714B67]/30 transition-all group overflow-hidden relative">
              {formData.file ? (
                <div className="text-center w-full animate-in zoom-in-95 duration-300">
                  <div className="w-16 h-16 bg-[#00A09D]/10 rounded-2xl flex items-center justify-center mx-auto mb-3">
                    <FileCheck className="w-8 h-8 text-[#00A09D]" />
                  </div>
                  <p className="text-sm font-black text-slate-900 truncate max-w-[250px] mx-auto">{formData.file.name}</p>
                  <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase">{(formData.file.size / 1024 / 1024).toFixed(2)} MB</p>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="mt-4 text-rose-500 hover:bg-rose-50"
                    onClick={() => setFormData({ ...formData, file: null })}
                    icon={X}
                  >
                    Remove File
                  </Button>
                </div>
              ) : (
                <>
                  <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center border border-slate-100 group-hover:scale-110 transition-transform">
                    <Upload className="w-8 h-8 text-slate-300" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-black text-slate-900 tracking-tight">Drop digital artifact here</p>
                    <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-widest">PDF or Office Formats only</p>
                  </div>
                  <input
                    type="file"
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    onChange={handleFileChange}
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                  />
                  <Button variant="ghost" size="sm" className="mt-2" type="button">Select File</Button>
                </>
              )}
            </div>
          </div>
        </Card>

        {error && (
          <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-rose-500 shrink-0" />
            <p className="text-rose-700 text-sm font-bold">{error}</p>
          </div>
        )}

        <div className="flex justify-between items-center bg-[#714B67]/5 p-4 rounded-2xl">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-[#714B67]" />
            <p className="text-[10px] font-bold text-[#714B67] uppercase tracking-widest leading-none">Security Encryption Protocol Active</p>
          </div>
          <div className="flex gap-3">
            <Button type="button" variant="ghost" onClick={() => navigate(-1)}>Cancel</Button>
            <Button 
              type="submit" 
              variant="secondary" 
              icon={Upload} 
              loading={submitting}
              className="px-10 shadow-xl shadow-[#00A09D]/20 scale-105"
            >
              Start Upload
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default DocumentUploadPage;
