import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  fileService, 
  registryService, 
  userService,
  signatureService,
  bookmarkService,
  FileRecord, 
  RegistryFolder, 
  Remark,
  Document,
  User,
  AuditLog,
  adminService,
  draftService,
  Draft,
  casesService
} from '../services/api';
import toast from 'react-hot-toast';
import DraftEditor from '../components/drafts/DraftEditor';
import { simulateLocalDSCBridge } from '../components/common/DSCSimulator';
import { 
  Info, 
  FileText, 
  MessageSquare, 
  Archive, 
  ArrowLeft, 
  Plus, 
  Send, 
  History, 
  MapPin, 
  ShieldCheck,
  Calendar,
  Building,
  User as UserIcon,
  Clock,
  Paperclip,
  Eye,
  PenTool,
  CheckCircle,
  XCircle,
  PauseCircle,
  ListTodo,
  PenTool as DraftIcon,
  Trash2,
  Star
} from 'lucide-react';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import DocumentViewerModal from '../components/common/DocumentViewerModal';
import clsx from 'clsx';

type TabType = 'overview' | 'notings' | 'documents' | 'drafts' | 'registry' | 'timeline';

const getActionConfig = (action: string) => {
  switch (action) {
    case 'CREATE_FILE': return { icon: Plus, color: 'bg-indigo-100 text-indigo-700', label: 'Registered' };
    case 'FORWARD_FILE': return { icon: Send, color: 'bg-blue-100 text-blue-700', label: 'Transferred' };
    case 'SIGN_COMPLETED': return { icon: PenTool, color: 'bg-purple-100 text-purple-700', label: 'Endorsed' };
    case 'APPROVE_FILE': return { icon: CheckCircle, color: 'bg-emerald-100 text-emerald-700', label: 'Approved' };
    case 'REJECT_FILE': return { icon: XCircle, color: 'bg-rose-100 text-rose-700', label: 'Rejected' };
    case 'HOLD_FILE': return { icon: PauseCircle, color: 'bg-amber-100 text-amber-700', label: 'On Hold' };
    case 'ADD_REMARK': return { icon: MessageSquare, color: 'bg-slate-100 text-slate-700', label: 'Remark Added' };
    default: return { icon: Clock, color: 'bg-slate-100 text-slate-700', label: 'Event Recorded' };
  }
};

const FileDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [file, setFile] = useState<FileRecord | null>(null);
  const [folders, setFolders] = useState<RegistryFolder[]>([]);
  const [notes, setNotes] = useState<Remark[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Modal & Action state
  const [viewingDoc, setViewingDoc] = useState<Document | null>(null);
  const [newNote, setNewNote] = useState('');
  const [submittingNote, setSubmittingNote] = useState(false);
  const [targetOwner, setTargetOwner] = useState('');
  const [isEditingFile, setIsEditingFile] = useState(false);
  const [editSubject, setEditSubject] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [isUpdatingFile, setIsUpdatingFile] = useState(false);
  const [signingLocal, setSigningLocal] = useState(false);
  const [verificationResult, setVerificationResult] = useState<any>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loadingAudit, setLoadingAudit] = useState(false);
  const [signatures, setSignatures] = useState<any[]>([]);
  const [deciding, setDeciding] = useState<string | null>(null);

  // Drafting State
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [activeDraft, setActiveDraft] = useState<Draft | null>(null);
  const [isEditingDraft, setIsEditingDraft] = useState(false);
  const [isCreatingDraft, setIsCreatingDraft] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [savingDraft, setSavingDraft] = useState(false);
  const [finalizingDraft, setFinalizingDraft] = useState(false);
  const [uploadingDocs, setUploadingDocs] = useState(false);
  const fileUploadRef = useRef<HTMLInputElement>(null);

  // Registry Registration State
  const [isRegistryModalOpen, setIsRegistryModalOpen] = useState(false);
  const [isFetchingCase, setIsFetchingCase] = useState(false);
  const [isRegisteringFolder, setIsRegisteringFolder] = useState(false);
  const [newFolderData, setNewFolderData] = useState({
    caseId: '',
    court: '',
    establishment: '',
    currentLocation: 'Record Section'
  });

  useEffect(() => {
    if (id) {
      fetchData();
    }
  }, [id]);

  // Case ID Auto-fill logic
  useEffect(() => {
    const fetchCaseDetails = async () => {
      const query = newFolderData.caseId.trim();
      if (query.length > 5) {
        try {
          setIsFetchingCase(true);
          const parts = query.split('/');
          const year = parts.length > 1 ? parseInt(parts[parts.length - 1]) : undefined;
          const caseData = await casesService.search(query, !isNaN(year as number) ? year : undefined);
          setNewFolderData(prev => ({
            ...prev,
            court: caseData.court || '',
            establishment: caseData.establishment || ''
          }));
        } catch (err) {
          setNewFolderData(prev => ({ ...prev, court: '', establishment: '' }));
        } finally {
          setIsFetchingCase(false);
        }
      }
    };
    const timer = setTimeout(fetchCaseDetails, 800);
    return () => clearTimeout(timer);
  }, [newFolderData.caseId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [fileData, foldersData, me, auditLogsData] = await Promise.all([
        fileService.getFileById(id!),
        registryService.getFolders(id),
        userService.getMe(),
        adminService.getFileAuditLogs(id!)
      ]);
      setFile(fileData);
      setEditSubject(fileData.subject);
      setEditDescription(fileData.description || '');
      setFolders(foldersData);
      setNotes(fileData.remarks || []);
      setCurrentUser(me);
      setAuditLogs(auditLogsData);
      
      // Fetch Drafts
      const draftsData = await draftService.getDraftsByFile(id!);
      setDrafts(draftsData);
      // Fetch signatures if file has documents
      if (fileData.documents && fileData.documents.length > 0 && fileData.documents[0].id) {
        try {
          const sigResult = await signatureService.verifySignature(fileData.documents[0].id);
          setSignatures(sigResult?.signatures || []);
        } catch (e) {
          console.error("Signatures error", e);
          setSignatures([]);
        }
      }
    } catch (err) {
      console.error('Failed to fetch file details', err);
      navigate('/files');
    } finally {
      setLoading(false);
    }
  };

  const handleUploadDocuments = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    if (selected.length === 0) return;

    try {
      setUploadingDocs(true);
      await fileService.uploadDocuments(id!, selected);
      toast.success('Institutional documents uploaded successfully.');
      fetchData(); // Refresh list
    } catch (err: any) {
      console.error('Upload failed', err);
      toast.error('Failed to anchor documents in repository.');
    } finally {
      setUploadingDocs(false);
      if (fileUploadRef.current) fileUploadRef.current.value = '';
    }
  };

  const handleAddRemark = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim()) return;

    try {
      setSubmittingNote(true);
      await fileService.addRemark(id!, newNote);
      setNewNote('');
      toast.success('Remark recorded in official timeline.');
      fetchData(); // Refresh everything
    } catch (err) {
      console.error('Failed to add remark', err);
      toast.error('Privilege escalation error: Remark submission failed.');
    } finally {
      setSubmittingNote(false);
    }
  };

  const handleUpdateFile = async () => {
    if (!editSubject.trim()) return;
    try {
      setIsUpdatingFile(true);
      await fileService.updateFile(id!, {
        subject: editSubject,
        description: editDescription
      });
      setIsEditingFile(false);
      toast.success('Registry metadata updated.');
      fetchData();
    } catch (err) {
      toast.error('Failed to update file details.');
    } finally {
      setIsUpdatingFile(false);
    }
  };

  const handleForward = async () => {
    if (!targetOwner) {
      alert('Please enter a target owner ID.');
      return;
    }
    try {
      await fileService.forwardFile(id!, targetOwner);
      toast.success(`File successfully dispatched to UID: ${targetOwner}`);
      fetchData();
    } catch (err) {
      console.error(err);
      toast.error('Workflow blocked: Target invalid or insufficient privileges.');
    }
  };

  const handleSign = async () => {
    if (!file?.documents || file.documents.length === 0) {
      alert('No documents attached to this file to sign.');
      return;
    }
    
    // For demonstration, we'll sign the principal recent document attached.
    const principalDocId = file.documents[0].id;

    try {
      setSigningLocal(true);
      // 1. Initiate Request
      const { documentHash } = await signatureService.initiateSign(principalDocId);
      
      // 2. Hardware Local Token Simulation (emSigner equivalent)
      const dscOutput = await simulateLocalDSCBridge(documentHash);

      // 3. Complete and Store
      await signatureService.completeSign({
        documentId: principalDocId,
        signedHash: dscOutput.signedHash,
        certificateInfo: dscOutput.certificateInfo,
        signatureType: 'DSC'
      });
      
      toast.success('Cryptographic identity applied successfully via Hardware Token.');
      fetchData();
    } catch (err: any) {
      console.error(err);
      toast.error('DSC Authentication failure: ' + (err.response?.data?.message || err.message));
    } finally {
      setSigningLocal(false);
    }
  };

  const handleVerify = async () => {
    if (!file?.documents || file.documents.length === 0) return;
    try {
      const result = await signatureService.verifySignature(file.documents[0].id);
      setVerificationResult(result);
      setSignatures(result.signatures || []);
    } catch (err: any) {
      alert('Verification failed: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleCreateDraft = async () => {
    if (!draftTitle.trim()) return;
    try {
      setSavingDraft(true);
      const newDraft = await draftService.createDraft({
        fileId: id!,
        title: draftTitle,
        content: '<p>Start typing your official draft here...</p>'
      });
      setDrafts([newDraft, ...drafts]);
      setDraftTitle('');
      setIsCreatingDraft(false);
      setActiveDraft(newDraft);
      setIsEditingDraft(true);
    } catch (err) {
      alert('Failed to create draft');
    } finally {
      setSavingDraft(false);
    }
  };

  const handleSaveDraft = async (content: string) => {
    if (!activeDraft) return;
    try {
      setSavingDraft(true);
      const updated = await draftService.updateDraft(activeDraft.id, content);
      setActiveDraft(updated);
      setDrafts(drafts.map(d => d.id === updated.id ? updated : d));
    } catch (err) {
      alert('Failed to save draft');
    } finally {
      setSavingDraft(false);
    }
  };

  const handleFinalizeDraft = async () => {
    if (!activeDraft) return;
    if (!window.confirm('Are you sure you want to finalize this draft? It will become a permanent record and can no longer be edited.')) return;
    
    try {
      setFinalizingDraft(true);
      const finalized = await draftService.finalizeDraft(activeDraft.id);
      setActiveDraft(finalized);
      setDrafts(drafts.map(d => d.id === finalized.id ? finalized : d));
      fetchData(); // Refresh documents
      setIsEditingDraft(false);
      setActiveDraft(null);
      toast.success('Draft converted to official Electronic Record.');
    } catch (err) {
      toast.error('Failed to finalize record.');
    } finally {
      setFinalizingDraft(false);
    }
  };

  const toggleBookmark = async () => {
    if (!file) return;
    try {
      if (file.isBookmarked) {
        await bookmarkService.remove(file.id);
      } else {
        await bookmarkService.add(file.id);
      }
      setFile({ ...file, isBookmarked: !file.isBookmarked });
      toast.success(file.isBookmarked ? 'File removed from highlights.' : 'File pinned to dashboard.');
    } catch (err) {
      console.error('Failed to toggle bookmark', err);
      toast.error('System synchronization error.');
    }
  };

  const handleRegisterFolder = async () => {
    try {
      setIsRegisteringFolder(true);
      await registryService.createFolder({
        fileId: id!,
        ...newFolderData
      });
      setIsRegistryModalOpen(false);
      setNewFolderData({ caseId: '', court: '', establishment: '', currentLocation: 'Record Section' });
      toast.success('Physical Bundle registered in Bench Registry.');
      fetchData(); // Refresh to show new folder
    } catch (err) {
      toast.error('Registry entry failure: Valid Case ID required.');
    } finally {
      setIsRegisteringFolder(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-[#714B67] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">Loading institutional record...</p>
        </div>
      </div>
    );
  }

  if (!file) return <div className="p-20 text-center">File not found</div>;

  const tabs: { id: TabType; label: string; icon: any }[] = [
    { id: 'overview', label: 'Overview', icon: Info },
    { id: 'notings', label: 'Notings/Remarks', icon: MessageSquare },
    { id: 'drafts', label: 'Drafting', icon: DraftIcon },
    { id: 'documents', label: 'Documents', icon: FileText },
    { id: 'registry', label: 'Registry', icon: Archive },
    { id: 'timeline', label: 'Traceability', icon: ListTodo },
  ];

  const canRemark = currentUser?.role?.permissions.some((p: any) => p.permission.name === 'ADD_REMARK');
  const canForward = currentUser?.role?.permissions.some((p: any) => p.permission.name === 'FORWARD_FILE') && (file.status === 'CREATED' || file.status === 'UNDER_REVIEW' || file.status === 'FORWARDED' || file.status === 'SIGNED' || file.status === 'HELD');
  const canEdit = currentUser?.role?.permissions.some((p: any) => p.permission.name === 'EDIT_FILE');
  const canUpload = currentUser?.role?.permissions.some((p: any) => p.permission.name === 'UPLOAD_DOCUMENT');
  const canSign = currentUser?.role?.permissions.some((p: any) => p.permission.name === 'DIGITAL_SIGN');
  const canDecide = (currentUser?.role?.permissions.some((p: any) => p.permission.name === 'APPROVE_FILE') || currentUser?.role?.permissions.some((p: any) => p.permission.name === 'DECIDE_FILE')) && (file.status === 'FORWARDED' || file.status === 'SIGNED');

  const handleApprove = async () => {
    if (!window.confirm('Are you sure you want to approve this file? It will be closed.')) return;
    try {
      setDeciding('APPROVE');
      await fileService.approveFile(id!);
      toast.success('File APPROVED and ARCHIVED successfully.');
      fetchData();
    } catch (err: any) { 
      const msg = err.response?.data?.message || 'Workflow error during approval.';
      toast.error(msg); 
    }
    finally { setDeciding(null); }
  };

  const handleReject = async () => {
    if (!window.confirm('Are you sure you want to reject this file?')) return;
    try {
      setDeciding('REJECT');
      await fileService.rejectFile(id!);
      toast.error('File has been REJECTED.');
      fetchData();
    } catch (err: any) { 
      const msg = err.response?.data?.message || 'Workflow error during rejection.';
      toast.error(msg); 
    }
    finally { setDeciding(null); }
  };

  const handleHold = async () => {
    try {
      setDeciding('HOLD');
      await fileService.holdFile(id!);
      toast.success('File returned for REWORK.');
      fetchData();
    } catch (err: any) { 
      const msg = err.response?.data?.message || 'Workflow error during hold process.';
      toast.error(msg); 
    }
    finally { setDeciding(null); }
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/files')}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-3xl font-black text-slate-900 tracking-tighter">{file.fileNumber}</h1>
              <button
                onClick={toggleBookmark}
                className={`p-2 rounded-full transition-colors ${
                  file.isBookmarked 
                    ? 'text-yellow-500 bg-yellow-50' 
                    : 'text-slate-300 hover:text-yellow-400 hover:bg-slate-50'
                }`}
              >
                <Star className={`w-6 h-6 ${file.isBookmarked ? 'fill-current' : ''}`} />
              </button>
              <Badge variant={file.status === 'CREATED' ? 'primary' : 'secondary'}>{file.status}</Badge>
              {canEdit && (
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-8 w-8 text-slate-400 hover:text-[#714B67]"
                  onClick={() => setIsEditingFile(true)}
                >
                  <PenTool className="w-4 h-4" />
                </Button>
              )}
            </div>
            <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.2em]">{file.subject}</p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          {canSign && (
            <Button variant="ghost" size="sm" icon={PenTool} loading={signingLocal} onClick={handleSign}>
              {signingLocal ? 'Connecting USB Token (SIMULATED)...' : 'Digitally Sign (DSC)'}
            </Button>
          )}
          {canForward && (
            <div className="flex gap-2">
              <input 
                type="text" 
                placeholder="Target Owner ID..." 
                value={targetOwner}
                onChange={(e) => setTargetOwner(e.target.value)}
                className="text-xs px-3 py-2 border border-slate-200 rounded-lg outline-none"
              />
              <Button variant="secondary" size="sm" icon={Send} onClick={handleForward}>Forward</Button>
            </div>
          )}
          {canDecide && (
            <div className="flex gap-2">
              <Button 
                variant="secondary" 
                size="sm" 
                icon={CheckCircle} 
                onClick={handleApprove} 
                loading={deciding === 'APPROVE'}
                className="bg-emerald-600 hover:bg-emerald-700 text-white border-0"
              >
                Approve
              </Button>
              <Button 
                variant="secondary" 
                size="sm" 
                icon={XCircle} 
                onClick={handleReject} 
                loading={deciding === 'REJECT'}
                className="bg-rose-600 hover:bg-rose-700 text-white border-0"
              >
                Reject
              </Button>
              <Button 
                variant="ghost" 
                size="sm" 
                icon={PauseCircle} 
                loading={deciding === 'HOLD'}
                onClick={handleHold}
              >
                Send Back (Rework)
              </Button>
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1 bg-slate-100/50 p-1 rounded-2xl w-fit">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={clsx(
              "flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all",
              activeTab === tab.id 
                ? "bg-white text-[#714B67] shadow-sm" 
                : "text-slate-400 hover:text-slate-600 hover:bg-white/50"
            )}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      <div className="min-h-[400px]">
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 space-y-6">
              <Card title="File Identity" subtitle="Core registration details">
                <div className="grid grid-cols-2 gap-8 p-2">
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Department</p>
                    <div className="flex items-center gap-2 text-slate-700 font-bold">
                      <Building className="w-4 h-4 text-[#714B67]" />
                      {file.department}
                    </div>
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">File Category</p>
                    <div className="flex items-center gap-2 text-slate-700 font-bold">
                      <Badge variant="secondary">{file.fileType}</Badge>
                    </div>
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Registration Year</p>
                    <div className="flex items-center gap-2 text-slate-700 font-bold">
                      <Calendar className="w-4 h-4 text-[#714B67]" />
                      {file.fileYear}
                    </div>
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Creator</p>
                    <div className="flex items-center gap-2 text-slate-700 font-bold">
                      {file.creator?.name || 'System'}
                    </div>
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Registry Nature</p>
                    <div className={`flex items-center gap-2 font-black text-xs px-2 py-1 rounded w-fit border ${
                      file.nature === 'RUNNING' ? 'bg-[#714B67]/5 text-[#714B67] border-[#714B67]/20' : 'bg-[#00A09D]/5 text-[#00A09D] border-[#00A09D]/20'
                    }`}>
                      {file.nature}
                    </div>
                  </div>
                </div>
                <div className="mt-8 pt-6 border-t border-slate-50 p-2">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Description</p>
                  <p className="text-sm text-slate-600 leading-relaxed font-medium">
                    {file.description || 'No detailed description provided for this institutional record.'}
                  </p>
                </div>
              </Card>

              <Card title="Custodian Details" subtitle="Current possession and assignment">
                <div className="flex items-center gap-6 p-2">
                  <div className="w-16 h-16 rounded-full bg-[#714B67]/5 flex items-center justify-center border-4 border-white shadow-md">
                    <UserIcon className="w-8 h-8 text-[#714B67]" />
                  </div>
                  <div>
                    <h4 className="text-lg font-black text-slate-900">{file.currentOwner?.name || 'Unassigned'}</h4>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-0.5">{file.currentOwner?.email || 'System'}</p>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">Currently Held</span>
                    </div>
                  </div>
                </div>
              </Card>
            </div>

            <div className="space-y-6">
              <Card title="Quick Stats">
                <div className="space-y-4 p-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Total Remarks</span>
                    <span className="text-xl font-black text-slate-900">{notes.length}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Documents</span>
                    <span className="text-xl font-black text-slate-900">{file._count?.documents || file.documents?.length || 0}</span>
                  </div>
                </div>
              </Card>
              
            {(signatures.length > 0 || canSign) && (
              <div className={clsx(
                "rounded-3xl p-6 text-white shadow-xl bg-gradient-to-br",
                file.status === 'SIGNED' ? 'from-[#714B67] to-[#4A2F44] shadow-[#714B67]/20' : 'from-slate-400 to-slate-500 shadow-slate-200'
              )}>
                <div className="flex items-center justify-between mb-4">
                  <ShieldCheck className="w-10 h-10 opacity-50" />
                  {signatures.length > 0 && (
                    <Badge variant="secondary" className="bg-white/20 text-white border-0">{signatures.length} SIGNED</Badge>
                  )}
                </div>
                <h4 className="text-lg font-black mb-1">Integrity Check</h4>
                <p className="text-xs text-white/60 font-bold uppercase tracking-widest mb-6">Cryptographic Protocol</p>
                
                {signatures.length > 0 ? (
                  <div className="space-y-3">
                    {signatures.map((sig: any) => (
                      <div key={sig.id} className="bg-white/10 rounded-2xl p-4 border border-white/10 backdrop-blur-sm group/sig relative">
                        <div className="flex items-center justify-between mb-2">
                          <p className="text-[10px] font-black text-white/80 uppercase tracking-widest flex items-center gap-1.5">
                            <ShieldCheck className="w-3 h-3 text-emerald-400" />
                            Official Endorsement
                          </p>
                          <span className={clsx(
                            "px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-tighter shadow-sm",
                            sig.isValid || sig.verificationStatus === 'VALID' ? "bg-emerald-500 text-white" : "bg-rose-500 text-white"
                          )}>
                            {sig.isValid || sig.verificationStatus === 'VALID' ? 'INTEGRITY VERIFIED' : 'TAMPERED / INVALID'}
                          </span>
                        </div>
                        <p className="text-sm font-black text-white truncate">{sig.certificateInfo?.commonName || 'Official Authority'}</p>
                        <div className="flex items-center justify-between mt-2">
                          <p className="text-[9px] text-white/60 font-mono italic">TSA: {new Date(sig.signedAt).toLocaleString('en-IN')}</p>
                          <p className="text-[8px] font-black text-white/30 uppercase tracking-[0.2em]">PKI DEP-2026</p>
                        </div>
                      </div>
                    ))}
                    
                    <div className="mt-4 pt-4 border-t border-white/10">
                      <Button variant="primary" size="sm" className="w-full bg-white/20 text-white hover:bg-white/30 border-white/10 font-black text-[10px] backdrop-blur-sm" onClick={handleVerify}>
                        VALIDATE ARCHIVAL INTEGRITY
                      </Button>
                      <p className="text-[8px] text-center mt-3 text-white/40 uppercase tracking-widest font-black">Cryptographically Secure Audit Trail</p>
                    </div>
                  </div>
                ) : (
                  <div className="bg-white/10 rounded-2xl p-6 text-center border border-dashed border-white/20">
                    <PenTool className="w-8 h-8 text-white/30 mx-auto mb-2" />
                    <p className="text-xs italic text-white/50">Waiting for digital endorsement...</p>
                    
                    {canSign && (
                      <div className="mt-6 pt-4 border-t border-white/10">
                        <div className="bg-white/5 rounded-xl p-4 mb-4 text-left border border-white/5">
                           <p className="text-[9px] font-black text-white/60 uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                             <Info className="w-3 h-3 text-cyan-400" />
                             DSC Guidance for Senior Officers
                           </p>
                           <ul className="text-[8px] text-white/40 font-bold uppercase space-y-1.5 tracking-tight">
                             <li>• Ensure physical USB token is inserted.</li>
                             <li>• Valid Class 3 Certificate required.</li>
                             <li>• PIN will be requested by local bridge.</li>
                           </ul>
                        </div>
                        <Button 
                          variant="primary" 
                          className="w-full bg-white text-[#714B67] hover:bg-slate-100 font-black text-[10px] shadow-lg" 
                          onClick={handleSign}
                          loading={signingLocal}
                        >
                          APPLY DIGITAL SIGNATURE (DSC)
                        </Button>
                        <div className="flex items-center justify-center gap-1.5 mt-3 text-white/40">
                          <ShieldCheck className="w-3 h-3" />
                          <span className="text-[8px] font-black uppercase tracking-widest leading-none">Local Token Required</span>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
            </div>
          </div>
        )}

        {activeTab === 'notings' && (
          <div className="max-w-3xl mx-auto space-y-8">
            {canRemark && (
              <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm">
                <h3 className="text-lg font-black text-slate-900 mb-4 flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-[#714B67]" />
                  Add Official Remark
                </h3>
                <form onSubmit={handleAddRemark} className="space-y-4">
                  <textarea
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-[#714B67]/10 outline-none font-bold text-sm min-h-[120px]"
                    placeholder="Record your official observations or decisions here..."
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                  />
                  <div className="flex justify-end">
                    <Button 
                      type="submit" 
                      variant="primary" 
                      loading={submittingNote}
                      disabled={!newNote.trim()}
                    >
                      Submit Remark
                    </Button>
                  </div>
                </form>
              </div>
            )}

            <div className="space-y-6 relative before:absolute before:left-[19px] before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-100">
              {notes.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">No remarks recorded for this file yet.</p>
                </div>
              ) : (
                notes.map((note) => (
                  <div key={note.id} className="relative pl-12 group">
                    <div className="absolute left-0 top-1 w-10 h-10 rounded-full bg-white border-4 border-slate-50 flex items-center justify-center z-10 group-hover:border-[#714B67]/20 transition-colors">
                      <UserIcon className="w-4 h-4 text-slate-400" />
                    </div>
                    <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm group-hover:border-[#714B67]/10 transition-all">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-black text-slate-900">{note.user?.name || 'Unknown'}</span>
                          <span className="w-1 h-1 rounded-full bg-slate-200" />
                          <div className="flex items-center gap-1.5 text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                            <Clock className="w-3 h-3" />
                            {new Date(note.createdAt).toLocaleString('en-IN')}
                          </div>
                        </div>
                      </div>
                      <p className="text-sm text-slate-600 font-medium whitespace-pre-wrap leading-relaxed italic border-l-4 border-slate-100 pl-4 py-1">
                        {note.content}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === 'documents' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-black text-slate-900 tracking-tight">Electronic Repository</h3>
              {canUpload && (
                <div className="flex items-center gap-2">
                  <input
                    ref={fileUploadRef}
                    type="file"
                    multiple
                    className="hidden"
                    onChange={handleUploadDocuments}
                  />
                  <Button 
                    variant="secondary" 
                    size="sm" 
                    icon={Paperclip} 
                    onClick={() => fileUploadRef.current?.click()}
                    loading={uploadingDocs}
                  >
                    Attach New Documents
                  </Button>
                </div>
              )}
            </div>
            
            <div className="bg-white border border-slate-100 rounded-3xl shadow-xl shadow-slate-200/50 overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Document</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Type</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Upload Date</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {file.documents?.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-20 text-center">
                        <FileText className="w-12 h-12 text-slate-100 mx-auto mb-4" />
                        <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">No documents attached to this file.</p>
                      </td>
                    </tr>
                  ) : (
                    file.documents?.map((doc) => (
                      <tr key={doc.id} className="hover:bg-slate-50 transition-colors group">
                        <td className="px-6 py-5">
                          <div className="flex flex-col min-w-0">
                            <p className="text-sm font-black text-slate-900 truncate">{doc.filename}</p>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Ver. {doc.versionNumber}</p>
                          </div>
                        </td>
                        <td className="px-6 py-5"><Badge variant="secondary">{doc.documentType}</Badge></td>
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-1.5 text-slate-600 font-bold text-xs uppercase tracking-tight">
                            <Clock className="w-3.5 h-3.5 opacity-30" />
                            {new Date(doc.uploadDate).toLocaleDateString('en-IN')}
                          </div>
                        </td>
                        <td className="px-6 py-5 text-right space-x-2">
                          <Button variant="ghost" size="sm" icon={Eye} onClick={() => setViewingDoc(doc)}>View</Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'drafts' && (
          <div className="space-y-6 min-h-[600px]">
            {isEditingDraft && activeDraft ? (
              <DraftEditor
                title={activeDraft.title}
                initialContent={activeDraft.content}
                onSave={handleSaveDraft}
                onFinalize={handleFinalizeDraft}
                onBack={() => {
                  setIsEditingDraft(false);
                  setActiveDraft(null);
                }}
                isSaving={savingDraft}
                isFinalizing={finalizingDraft}
                readOnly={activeDraft.isFinal}
              />
            ) : (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-black text-slate-900 tracking-tight">Active Drafts</h3>
                  <div className="flex items-center gap-4">
                    {isCreatingDraft ? (
                      <div className="flex items-center gap-2 animate-in slide-in-from-right-4 duration-300">
                        <input
                          type="text"
                          placeholder="Draft Title..."
                          className="px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#714B67]/20"
                          value={draftTitle}
                          onChange={(e) => setDraftTitle(e.target.value)}
                          autoFocus
                        />
                        <Button variant="primary" size="sm" onClick={handleCreateDraft} loading={savingDraft}>Create</Button>
                        <Button variant="ghost" size="sm" onClick={() => setIsCreatingDraft(false)}>Cancel</Button>
                      </div>
                    ) : (
                      <Button variant="secondary" size="sm" icon={Plus} onClick={() => setIsCreatingDraft(true)}>Create New Draft</Button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {drafts.length === 0 ? (
                    <div className="col-span-full py-20 text-center bg-white border-2 border-dashed border-slate-100 rounded-[32px]">
                      <DraftIcon className="w-12 h-12 text-slate-200 mx-auto mb-4" />
                      <p className="text-sm font-bold text-slate-400 uppercase tracking-widest px-10">No digital drafts initiated for this file.</p>
                    </div>
                  ) : (
                    drafts.map((draft) => (
                      <Card 
                        key={draft.id} 
                        className={clsx(
                          "cursor-pointer hover:border-[#714B67]/30 transition-all group",
                          draft.isFinal ? "bg-slate-50/50" : "bg-white"
                        )}
                        onClick={() => {
                          setActiveDraft(draft);
                          setIsEditingDraft(true);
                        }}
                      >
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center gap-2">
                            <DraftIcon className="w-4 h-4 text-[#714B67]" />
                            <h4 className="font-black text-slate-900">{draft.title}</h4>
                          </div>
                          <Badge variant={draft.isFinal ? 'secondary' : 'primary'}>
                            {draft.isFinal ? 'FINALIZED' : `VER. ${draft.version}`}
                          </Badge>
                        </div>
                        
                        <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                          <div className="flex items-center gap-1.5">
                            <UserIcon className="w-3 h-3" />
                            {draft.creator?.name || 'System'}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Clock className="w-3 h-3" />
                            {new Date(draft.updatedAt).toLocaleDateString('en-IN')}
                          </div>
                        </div>
                        
                        <div className="mt-4 pt-4 border-t border-slate-50 flex items-center justify-between text-[#714B67] group-hover:translate-x-1 transition-transform">
                          <span className="text-[10px] font-black uppercase tracking-widest">{draft.isFinal ? 'VIEW DOCUMENT' : 'CONTINUE DRAFTING'}</span>
                          <ArrowLeft className="w-4 h-4 rotate-180" />
                        </div>
                      </Card>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'registry' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-black text-slate-900 tracking-tight">Physical Record Registry</h3>
              <Button 
                variant="secondary" 
                size="sm" 
                icon={Plus} 
                onClick={() => setIsRegistryModalOpen(true)}
              >
                Register New Bundle
              </Button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {folders.length === 0 ? (
                <div className="col-span-full py-20 text-center bg-white border border-slate-100 rounded-[32px]">
                  <Archive className="w-12 h-12 text-slate-100 mx-auto mb-4" />
                  <p className="text-sm font-bold text-slate-400 uppercase tracking-widest px-10">No physical folders registered for this file.</p>
                </div>
              ) : (
                folders.map((folder) => (
                  <Card key={folder.id} title={folder.folderNumber} subtitle={`Location: ${folder.currentLocation}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                         <Badge variant={folder.status === 'CREATED' ? 'secondary' : 'primary'}>{folder.status}</Badge>
                         <div className="flex items-center gap-1.5 px-2 py-0.5 bg-slate-50 border border-slate-100 rounded-md">
                           <UserIcon className="w-3 h-3 text-slate-400" />
                           <span className="text-[9px] font-black text-slate-500 uppercase tracking-tight">{folder.currentOwner?.name || 'Central Registry'}</span>
                         </div>
                      </div>
                      <Button variant="ghost" size="sm" icon={History} onClick={() => navigate(`/registry/${folder.id}/history`)}>History</Button>
                    </div>
                  </Card>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === 'timeline' && (
          <div className="max-w-4xl mx-auto py-10 relative overflow-hidden">
             {/* Decorative line */}
             <div className="absolute left-[39px] top-10 bottom-10 w-0.5 bg-gradient-to-b from-slate-100 via-slate-200 to-slate-100" />
             
             <div className="space-y-12">
               {auditLogs.map((log, idx) => {
                 const config = getActionConfig(log.action);
                 const Icon = config.icon;
                 const isLatest = idx === 0;
                 return (
                   <div key={log.id} className="relative pl-24 group">
                     {/* Icon Node */}
                     <div className={clsx(
                       "absolute left-0 top-0 w-20 h-20 rounded-[2.5rem] bg-white border-4 flex items-center justify-center z-10 transition-all duration-500 group-hover:scale-110 group-hover:-rotate-3 shadow-sm",
                       isLatest ? "border-emerald-500 shadow-xl shadow-emerald-500/10" : "border-slate-50"
                     )}>
                       <div className={clsx("w-12 h-12 rounded-[1.5rem] flex items-center justify-center text-white shadow-lg", config.color)}>
                         <Icon className="w-6 h-6" />
                       </div>
                     </div>
                     
                     {/* Content Card */}
                     <div className={clsx(
                       "bg-white border rounded-[2.5rem] p-8 transition-all duration-300",
                       isLatest ? "border-emerald-500/20 shadow-2xl shadow-slate-200" : "border-slate-100 shadow-sm hover:border-slate-200"
                     )}>
                       <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                         <div>
                            <div className="flex items-center gap-3 mb-1">
                              <span className="text-xs font-black uppercase tracking-widest px-3 py-1 rounded-full bg-slate-50 text-slate-500">
                                {config.label}
                              </span>
                              {isLatest && (
                                <Badge variant="primary" className="bg-emerald-50 text-emerald-600 border-emerald-100 flex gap-1.5 items-center">
                                  <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                                  LATEST RECORD
                                </Badge>
                              )}
                            </div>
                            <div className="flex items-center gap-2 text-slate-400">
                              <Clock className="w-3.5 h-3.5" />
                              <p className="text-[10px] font-black uppercase tracking-widest">
                                {new Date(log.createdAt).toLocaleString('en-IN', { 
                                  dateStyle: 'medium', 
                                  timeStyle: 'short' 
                                })}
                              </p>
                            </div>
                         </div>
                         
                         <div className="flex items-center gap-3 bg-slate-50/50 px-4 py-2 rounded-2xl border border-slate-100">
                           <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center border border-slate-100 text-[#714B67] font-black text-xs shadow-sm">
                             {log.user?.name?.[0].toUpperCase() || 'S'}
                           </div>
                           <div className="flex flex-col">
                             <span className="text-sm font-black text-slate-900">{log.user?.name || 'System Agent'}</span>
                             <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tight">Verified Protocol Execution</span>
                           </div>
                         </div>
                       </div>

                       <div className="space-y-4">
                         <p className="text-sm font-bold text-slate-700 leading-relaxed bg-[#714B67]/5 p-5 rounded-3xl border border-[#714B67]/10">
                           {log.action.replace(/_/g, ' ')} initialized for this record.
                         </p>
                         
                         {log.details && (
                            <div className="bg-slate-900 rounded-[2rem] p-6 overflow-hidden relative group">
                               <div className="flex items-center justify-between mb-3">
                                 <span className="text-[9px] font-black text-white/40 uppercase tracking-widest">Digital Payload</span>
                                 <ShieldCheck className="w-3 h-3 text-emerald-400 opacity-50" />
                               </div>
                               <pre className="text-[10px] font-mono text-emerald-400/90 overflow-x-auto selection:bg-emerald-500/30">
                                 {JSON.stringify(log.details, null, 2)}
                               </pre>
                            </div>
                         )}
                       </div>
                     </div>
                   </div>
                 );
               })}
             </div>
          </div>
        )}
      </div>

      {viewingDoc && (
        <DocumentViewerModal
          documentId={viewingDoc.id}
          filename={viewingDoc.filename}
          mimetype={viewingDoc.mimetype}
          totalPages={viewingDoc.totalPages}
          onClose={() => setViewingDoc(null)}
        />
      )}

      {isEditingFile && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] w-full max-w-lg overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="px-8 py-6 border-b border-slate-50">
              <h3 className="text-xl font-black text-slate-900">Modify File Metadata</h3>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Official amendment to registry record</p>
            </div>
            <div className="p-8 space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Subject Matter</label>
                <input
                  type="text"
                  className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-[#714B67]/10 outline-none font-bold text-sm"
                  value={editSubject}
                  onChange={(e) => setEditSubject(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Detailed Description</label>
                <textarea
                  className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-[#714B67]/10 outline-none font-bold text-sm min-h-[120px]"
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                />
              </div>
            </div>
            <div className="px-8 py-6 bg-slate-50 flex justify-end gap-3">
              <Button variant="ghost" onClick={() => setIsEditingFile(false)}>Cancel</Button>
              <Button variant="primary" onClick={handleUpdateFile} loading={isUpdatingFile}>Save Changes</Button>
            </div>
          </div>
        </div>
      )}

      {/* Registry Bundle Modal */}
      {isRegistryModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md animate-in fade-in duration-300">
          <div className="bg-white rounded-[2.5rem] w-full max-w-lg overflow-hidden shadow-2xl">
            <div className="p-8 border-b border-slate-50 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-black text-slate-900">Bundle Entry</h2>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Institutional Registry Protocol</p>
              </div>
              <button 
                onClick={() => setIsRegistryModalOpen(false)}
                className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 hover:text-rose-500 transition-colors"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-8 space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <Eye className="w-3 h-3" /> Case ID / Search *
                  {isFetchingCase && <ShieldCheck className="w-3 h-3 animate-spin text-[#714B67]" />}
                </label>
                <input
                  type="text"
                  placeholder="e.g., WP/101/2026"
                  className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-[#714B67]/10 outline-none font-bold text-sm"
                  value={newFolderData.caseId}
                  onChange={(e) => setNewFolderData({...newFolderData, caseId: e.target.value})}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    Court
                  </label>
                  <input
                    type="text"
                    readOnly
                    placeholder="Auto-filled..."
                    className="w-full p-4 bg-slate-100 border border-transparent rounded-2xl outline-none font-bold text-sm text-slate-500"
                    value={newFolderData.court}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    Establishment
                  </label>
                  <input
                    type="text"
                    readOnly
                    placeholder="Auto-filled..."
                    className="w-full p-4 bg-slate-100 border border-transparent rounded-2xl outline-none font-bold text-sm text-slate-500"
                    value={newFolderData.establishment}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <MapPin className="w-3 h-3" /> Initial Location
                </label>
                <input
                  type="text"
                  className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-[#714B67]/10 outline-none font-bold text-sm"
                  value={newFolderData.currentLocation}
                  onChange={(e) => setNewFolderData({...newFolderData, currentLocation: e.target.value})}
                />
              </div>
            </div>

            <div className="p-8 bg-slate-50 flex gap-3">
              <Button variant="ghost" className="flex-1" onClick={() => setIsRegistryModalOpen(false)}>Cancel</Button>
              <Button 
                variant="secondary" 
                className="flex-1" 
                loading={isRegisteringFolder} 
                onClick={handleRegisterFolder}
                disabled={!newFolderData.caseId}
              >
                Register Bundle
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FileDetailPage;
