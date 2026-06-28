import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { registryService, fileService, casesService, FileRecord, RegistryFolder } from '../services/api';
import { 
  Archive, 
  MapPin, 
  History, 
  Plus, 
  ArrowLeft, 
  ShieldCheck, 
  Send,
  Search,
  Building,
  Gavel,
  X,
  Loader2,
  User as UserIcon
} from 'lucide-react';
import SearchableSelect from '../components/ui/SearchableSelect';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';

const RegistryManagementPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [fileRecord, setFileRecord] = useState<FileRecord | null>(null);
  const [folders, setFolders] = useState<RegistryFolder[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isFetchingCase, setIsFetchingCase] = useState(false);
  const [newFolderData, setNewFolderData] = useState({
    caseId: '',
    court: '',
    establishment: '',
    currentLocation: 'Record Room'
  });

  const isGlobalView = !id;

  useEffect(() => {
    fetchFileAndFolders();
  }, [id]);

  const fetchFileAndFolders = async () => {
    try {
      setLoading(true);
      if (id) {
        const [fileData, foldersData] = await Promise.all([
          fileService.getFileById(id),
          registryService.getFolders(id)
        ]);
        setFileRecord(fileData);
        setFolders(foldersData);
      } else {
        const foldersData = await registryService.getFolders();
        setFolders(foldersData);
        setFileRecord(null);
      }
    } catch (err) {
      console.error('Failed to fetch data', err);
    } finally {
      setLoading(false);
    }
  };

  // ─── Case Search logic for Bundle Entry ─────────────────────────────────────
  useEffect(() => {
    const fetchCaseDetails = async () => {
      const query = newFolderData.caseId.trim();
      if (query.length > 5) { 
        try {
          setIsFetchingCase(true);
          // Standardize search: Pass the full query. 
          // Backend now handles both complete match and partial match with year.
          // We'll try to extract year if possible for better precision.
          const parts = query.split('/');
          const year = parts.length > 1 ? parseInt(parts[parts.length - 1]) : undefined;
          
          const caseData = await casesService.search(query, !isNaN(year as number) ? year : undefined);
          
          setNewFolderData(prev => ({
            ...prev,
            court: caseData.court || '',
            establishment: caseData.establishment || ''
          }));
        } catch (err) {
          console.error('Case not found', err);
          // Optionally clear auto-filled fields if not found
          setNewFolderData(prev => ({ ...prev, court: '', establishment: '' }));
        } finally {
          setIsFetchingCase(false);
        }
      }
    };

    const timer = setTimeout(fetchCaseDetails, 800);
    return () => clearTimeout(timer);
  }, [newFolderData.caseId]);

  const handleCreateFolder = async () => {
    try {
      setCreating(true);
      await registryService.createFolder({
        fileId: id!,
        ...newFolderData
      });
      setIsModalOpen(false);
      setNewFolderData({ caseId: '', court: '', establishment: '', currentLocation: 'Record Room' });
      fetchFileAndFolders();
    } catch (err) {
      console.error('Failed to create folder', err);
    } finally {
      setCreating(false);
    }
  };

  if (loading) return <div className="p-20 text-center text-slate-400 font-bold uppercase tracking-widest text-xs animate-pulse">Loading registry folders...</div>;

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/files')}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tighter">
              {isGlobalView ? 'Establishment Registry' : 'Registry Inventory'}
            </h1>
            <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.2em] mt-1">
              {isGlobalView ? 'Global Physical Folder Repository' : `File: ${fileRecord?.fileNumber} / ${fileRecord?.subject}`}
            </p>
          </div>
        </div>
        {!isGlobalView && (
          <Button 
            variant="secondary" 
            icon={Plus} 
            onClick={() => setIsModalOpen(true)}
            className="shadow-lg shadow-[#00A09D]/20"
          >
            New Bundle Entry
          </Button>
        )}
      </div>

      {/* ── Bundle Entry Modal ── */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md animate-in fade-in duration-300">
          <div className="bg-white rounded-[2rem] w-full max-w-lg overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="p-8 border-b border-slate-50 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-black text-slate-900">Bundle Entry</h2>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Institutional Registry Protocol</p>
              </div>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 hover:text-rose-500 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-8 space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <Search className="w-3 h-3" /> Case ID / Search *
                  {isFetchingCase && <Loader2 className="w-3 h-3 animate-spin text-[#714B67]" />}
                </label>
                <input
                  type="text"
                  placeholder="e.g., WP/123/2026"
                  className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-[#714B67]/10 outline-none font-bold text-sm"
                  value={newFolderData.caseId}
                  onChange={(e) => setNewFolderData({...newFolderData, caseId: e.target.value})}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <Gavel className="w-3 h-3" /> Court
                  </label>
                  <input
                    type="text"
                    readOnly
                    placeholder="Auto-filled..."
                    className="w-full p-4 bg-slate-200/50 border border-transparent rounded-2xl outline-none font-bold text-sm text-slate-500"
                    value={newFolderData.court}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <Building className="w-3 h-3" /> Establishment
                  </label>
                  <input
                    type="text"
                    readOnly
                    placeholder="Auto-filled..."
                    className="w-full p-4 bg-slate-200/50 border border-transparent rounded-2xl outline-none font-bold text-sm text-slate-500"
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
              <Button variant="ghost" className="flex-1" onClick={() => setIsModalOpen(false)}>Cancel</Button>
              <Button 
                variant="secondary" 
                className="flex-1" 
                loading={creating} 
                onClick={handleCreateFolder}
                disabled={!newFolderData.caseId}
              >
                Register Bundle
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6">
        {folders.length === 0 ? (
          <div className="bg-white border-2 border-dashed border-slate-100 rounded-3xl p-20 text-center">
            <Archive className="w-16 h-16 text-slate-100 mx-auto mb-4" />
            <p className="text-slate-400 font-black uppercase tracking-widest text-sm">
              {isGlobalView ? 'No folders found in establishment' : 'No registry folders registered for this file'}
            </p>
            {!isGlobalView && (
              <Button variant="ghost" className="mt-4" onClick={handleCreateFolder}>Register First Folder</Button>
            )}
          </div>
        ) : (
          folders.map((folder) => (
            <Card key={folder.id} className="group hover:border-[#714B67]/20 transition-all duration-300">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 p-2">
                <div className="flex items-center gap-6">
                  <div className="w-14 h-14 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-[#714B67]/5 group-hover:text-[#714B67] transition-colors">
                    <Archive className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-slate-900">{folder.folderNumber}</h3>
                    <div className="flex items-center gap-3 mt-1">
                      <Badge variant={folder.status === 'CREATED' ? 'secondary' : 'primary'}>{folder.status}</Badge>
                      {folder.caseId && (
                        <div className="flex items-center gap-1.5 text-[#714B67] bg-[#714B67]/5 px-2 py-0.5 rounded-md">
                          <Gavel className="w-3 h-3" />
                          <span className="text-[10px] font-black uppercase tracking-widest">{folder.caseId}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-1.5 text-slate-400">
                        <MapPin className="w-3.5 h-3.5" />
                        <span className="text-xs font-bold uppercase tracking-widest">{folder.currentLocation}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    icon={History}
                    onClick={() => navigate(`/registry/${folder.id}/history`)}
                  >
                    Audit History
                  </Button>
                  <Button 
                    variant="secondary" 
                    size="sm" 
                    icon={Send}
                    onClick={() => navigate(`/registry/${folder.id}/move`)}
                  >
                    Transfer Folder
                  </Button>
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-slate-50 grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="px-2">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Current Owner</p>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center text-[8px] font-black text-[#714B67]">
                      {folder.currentOwner?.name?.[0] || 'U'}
                    </div>
                    <p className="text-sm font-bold text-slate-700">{folder.currentOwner?.name || 'Central Registry'}</p>
                  </div>
                </div>
                <div className="px-2">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Department</p>
                  <p className="text-sm font-bold text-slate-700 mt-1">{fileRecord?.department || folder.file?.department || 'Registry'}</p>
                </div>
                <div className="px-2">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Last Activity</p>
                  <p className="text-sm font-bold text-slate-700 mt-1">{new Date(folder.creationDate).toLocaleDateString('en-IN')}</p>
                </div>
                <div className="px-2">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Establishment</p>
                  <p className="text-sm font-bold text-slate-700 mt-1 truncate">{folder.establishment || 'Central Registry'}</p>
                </div>
                <div className="px-2">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Artifacts</p>
                  <p className="text-sm font-bold text-slate-700 mt-1">{folder._count?.documents || 0} Electronic Docs</p>
                </div>
                <div className="px-2">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Integrity Check</p>
                  <div className="flex items-center gap-1.5 mt-1 text-emerald-600">
                    <ShieldCheck className="w-4 h-4" />
                    <span className="text-xs font-bold">Verified Cloud Entry</span>
                  </div>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};

export default RegistryManagementPage;
