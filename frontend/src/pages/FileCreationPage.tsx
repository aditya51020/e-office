import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { fileService, casesService } from '../services/api';
import SearchableSelect from '../components/ui/SearchableSelect';
import {
  PlusCircle,
  ArrowLeft,
  CheckCircle,
  Upload,
  X,
  FileText,
  AlertCircle,
  Paperclip,
  Loader2,
} from 'lucide-react';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import { useAuth } from '../context/AuthContext';

interface AttachedFile {
  file: File;
  id: string; // local key for removal
}

const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg',
  'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
const MAX_SIZE_MB = 5;

const FileCreationPage = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);
  const [attachedFiles, setAttachedFiles] = useState<AttachedFile[]>([]);
  const [isFetchingCase, setIsFetchingCase] = useState(false);
  const [caseTypeOptions, setCaseTypeOptions] = useState<{value: string, label: string}[]>([]);
  const { user } = useAuth();

  useEffect(() => {
    const roleName = (user?.role as any)?.name;
    if (roleName && roleName !== 'EMPLOYEE') {
      navigate('/files', { replace: true });
    }
  }, [user, navigate]);

  const [formData, setFormData] = useState({
    fileType: 'GENERAL',
    nature: 'RUNNING',
    fileNumber: '',
    fileYear: new Date().getFullYear(),
    department: '',
    category: '',
    subject: '',
    description: '',
    documentType: 'CORRESPONDENCE',
  });

  // ─── Case Search logic ──────────────────────────────────────────────────────
  useEffect(() => {
    const fetchCaseData = async () => {
      if (formData.fileNumber.length > 5 && formData.fileYear > 2000) {
        try {
          setIsFetchingCase(true);
          const caseData = await casesService.search(formData.fileNumber, formData.fileYear);
          if (caseData) {
            setFormData(prev => ({
              ...prev,
              subject: `Parties: ${caseData.parties}`,
              fileType: caseData.caseType,
              description: `Auto-fetched from Case Records. Status: ${caseData.status}`
            }));
          }
        } catch (err) {
          console.log('Case not found or fetch error', err);
        } finally {
          setIsFetchingCase(false);
        }
      }
    };

    const timer = setTimeout(fetchCaseData, 1000);
    return () => clearTimeout(timer);
  }, [formData.fileNumber, formData.fileYear]);

  // Load initial case types
  useEffect(() => {
    casesService.getTypes().then(types => setCaseTypeOptions(types));
  }, []);

  const handleCaseTypeSearch = async (query: string) => {
    const types = await casesService.getTypes(query);
    setCaseTypeOptions(types);
  };

  // ─── File selection & validation ────────────────────────────────────────────
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    const errors: string[] = [];
    const valid: AttachedFile[] = [];

    selected.forEach((file) => {
      if (!ALLOWED_TYPES.includes(file.type)) {
        errors.push(`"${file.name}" — invalid type. Allowed: PDF, JPG, PNG, DOC, DOCX.`);
        return;
      }
      if (file.size > MAX_SIZE_MB * 1024 * 1024) {
        errors.push(`"${file.name}" — exceeds ${MAX_SIZE_MB}MB limit.`);
        return;
      }
      valid.push({ file, id: `${file.name}-${Date.now()}-${Math.random()}` });
    });

    setUploadErrors(errors);
    setAttachedFiles((prev) => [...prev, ...valid]);

    // Reset the input so the same file can be re-selected after removal
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeFile = (id: string) => {
    setAttachedFiles((prev) => prev.filter((f) => f.id !== id));
  };

  // ─── Form submission ─────────────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setUploadErrors([]);

    // Client-side required field validation
    if (!formData.fileNumber.trim()) return setError('File Number is required.');
    if (!formData.department.trim()) return setError('Department is required.');
    if (!formData.subject.trim()) return setError('Subject is required.');

    try {
      setLoading(true);
      const newFile = await fileService.createFile({
        ...formData,
        fileYear: Number(formData.fileYear),
        documents: attachedFiles.map((af) => af.file),
      });
      setSuccess(true);
      setTimeout(() => navigate(`/files/${newFile.id}`), 1500);
    } catch (err: any) {
      const msg =
        err.response?.data?.message ||
        (Array.isArray(err.response?.data?.message)
          ? err.response.data.message.join(', ')
          : null) ||
        'Failed to create file. Please try again.';
      setError(typeof msg === 'string' ? msg : JSON.stringify(msg));
    } finally {
      setLoading(false);
    }
  };

  // ─── Success screen ──────────────────────────────────────────────────────────
  if (success) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center animate-in fade-in duration-500">
        <div className="w-20 h-20 rounded-full bg-emerald-50 flex items-center justify-center mb-4">
          <CheckCircle className="w-12 h-12 text-emerald-500" />
        </div>
        <h2 className="text-2xl font-black text-slate-900">File Created Successfully</h2>
        {attachedFiles.length > 0 && (
          <p className="text-emerald-600 font-bold text-sm mt-1">
            {attachedFiles.length} document{attachedFiles.length > 1 ? 's' : ''} uploaded
          </p>
        )}
        <p className="text-slate-400 mt-2 font-bold uppercase tracking-widest text-xs">
          Redirecting to file details...
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/files')}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">New File Creation</h1>
          <p className="text-sm font-bold text-[#714B67] uppercase tracking-[0.2em] mt-1">
            Institutional E-Office Module
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* ── File Metadata ── */}
        <Card title="File Metadata" subtitle="Core identification details for the institutional record">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-2">
            {/* File Type (Searchable Dropdown) */}
            <div className="md:col-span-1">
              <SearchableSelect
                label="Case / File Type *"
                placeholder="Search case type..."
                options={caseTypeOptions}
                value={formData.fileType}
                onChange={(val) => setFormData({ ...formData, fileType: val })}
                onSearchChange={handleCaseTypeSearch}
              />
            </div>

            {/* File Nature (Running vs Disposal) */}
            <div className="md:col-span-1">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">
                Registry Nature *
              </label>
              <div className="flex bg-slate-100/50 p-1 rounded-xl w-full">
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, nature: 'RUNNING' })}
                  className={`flex-1 py-2 px-4 rounded-lg text-xs font-black transition-all ${
                    formData.nature === 'RUNNING'
                      ? 'bg-white text-[#714B67] shadow-sm'
                      : 'text-slate-400 hover:text-slate-600'
                  }`}
                >
                  RUNNING
                </button>
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, nature: 'DISPOSAL' })}
                  className={`flex-1 py-2 px-4 rounded-lg text-xs font-black transition-all ${
                    formData.nature === 'DISPOSAL'
                      ? 'bg-white text-[#00A09D] shadow-sm'
                      : 'text-slate-400 hover:text-slate-600'
                  }`}
                >
                  DISPOSAL
                </button>
              </div>
            </div>

            {/* File Number (Smart Fetching) */}
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                Case / File Number *
                {isFetchingCase && <Loader2 className="w-3 h-3 animate-spin text-[#714B67]" />}
              </label>
              <input
                type="text"
                required
                placeholder="e.g., WP/123/2026"
                className={`w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-[#714B67]/10 outline-none font-bold text-sm transition-all ${isFetchingCase ? 'opacity-50' : ''}`}
                value={formData.fileNumber}
                onChange={(e) => setFormData({ ...formData, fileNumber: e.target.value })}
              />
            </div>

            {/* File Year */}
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                File Year *
              </label>
              <input
                type="number"
                required
                min={2000}
                max={2100}
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-[#714B67]/10 outline-none font-bold text-sm"
                value={formData.fileYear}
                onChange={(e) => setFormData({ ...formData, fileYear: parseInt(e.target.value) })}
              />
            </div>

            {/* Department */}
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                Department *
              </label>
              <input
                type="text"
                required
                placeholder="e.g., Administration"
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-[#714B67]/10 outline-none font-bold text-sm"
                value={formData.department}
                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
              />
            </div>

            {/* Subject */}
            <div className="space-y-2 md:col-span-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                Subject / Title *
              </label>
              <input
                type="text"
                required
                placeholder="e.g., Annual Budget Planning 2026"
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-[#714B67]/10 outline-none font-bold text-sm"
                value={formData.subject}
                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
              />
            </div>

            {/* Category (optional) */}
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                Sub-Category (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g., Capital Expenditure"
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-[#714B67]/10 outline-none font-bold text-sm"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              />
            </div>

            {/* Description */}
            <div className="space-y-2 md:col-span-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                Description (Optional)
              </label>
              <textarea
                rows={3}
                placeholder="Provide a brief overview of the file content..."
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-[#714B67]/10 outline-none font-bold text-sm"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>
          </div>
        </Card>

        {/* ── Document Attachments ── */}
        <Card title="Attach Documents" subtitle="Upload supporting files (PDF, JPG, PNG, DOC, DOCX — max 5MB each)">
          <div className="space-y-4 p-2">
            {/* Document Type selector */}
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                Document Classification
              </label>
              <select
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-[#714B67]/10 outline-none font-bold text-sm"
                value={formData.documentType}
                onChange={(e) => setFormData({ ...formData, documentType: e.target.value })}
              >
                <option value="CORRESPONDENCE">CORRESPONDENCE</option>
                <option value="NOTE_SHEET">NOTE SHEET</option>
                <option value="DRAFT">DRAFT</option>
                <option value="ANNEXURE">ANNEXURE</option>
                <option value="ORDER">ORDER</option>
                <option value="MINUTES">MINUTES</option>
              </select>
            </div>

            {/* Drop zone */}
            <div
              className="border-2 border-dashed border-slate-200 rounded-2xl p-8 flex flex-col items-center justify-center space-y-3 hover:border-[#714B67]/40 hover:bg-[#714B67]/2 transition-all group cursor-pointer"
              onClick={() => fileInputRef.current?.click()}
            >
              <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center border border-slate-100 group-hover:scale-110 transition-transform">
                <Upload className="w-7 h-7 text-slate-300 group-hover:text-[#714B67] transition-colors" />
              </div>
              <div className="text-center">
                <p className="text-sm font-black text-slate-700">Click to attach files</p>
                <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-widest">
                  PDF, JPG, PNG, DOC, DOCX — up to 5MB each
                </p>
              </div>
              <Button variant="ghost" size="sm" type="button" icon={Paperclip}>
                Select Files
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                className="hidden"
                onChange={handleFileSelect}
              />
            </div>

            {/* Validation errors for files */}
            {uploadErrors.length > 0 && (
              <div className="space-y-1">
                {uploadErrors.map((err, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-100 rounded-xl"
                  >
                    <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    <p className="text-xs font-bold text-amber-700">{err}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Attached file list */}
            {attachedFiles.length > 0 && (
              <div className="space-y-2">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  {attachedFiles.length} file{attachedFiles.length > 1 ? 's' : ''} selected
                </p>
                {attachedFiles.map((af) => (
                  <div
                    key={af.id}
                    className="flex items-center justify-between gap-3 p-3 bg-slate-50 border border-slate-100 rounded-xl group hover:border-[#714B67]/20 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-[#00A09D]/10 flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4 text-[#00A09D]" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-black text-slate-800 truncate">{af.file.name}</p>
                        <p className="text-[10px] font-bold text-slate-400 uppercase">
                          {(af.file.size / 1024).toFixed(1)} KB
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFile(af.id)}
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-300 hover:text-rose-500 hover:bg-rose-50 transition-all shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>

        {/* ── Form-level error ── */}
        {error && (
          <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-start gap-3 animate-in slide-in-from-top-1 duration-200">
            <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
            <p className="text-rose-700 text-sm font-bold">{error}</p>
          </div>
        )}

        {/* ── Submit ── */}
        <div className="flex justify-end gap-4 pb-4">
          <Button type="button" variant="ghost" onClick={() => navigate('/files')}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="secondary"
            loading={loading}
            icon={PlusCircle}
            className="px-10 shadow-xl shadow-[#00A09D]/20"
          >
            {loading
              ? 'Creating...'
              : attachedFiles.length > 0
              ? `Create File + ${attachedFiles.length} Document${attachedFiles.length > 1 ? 's' : ''}`
              : 'Create File'}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default FileCreationPage;
