import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { registryService, userService, User, RegistryFolder } from '../services/api';
import { 
  Send, 
  ArrowLeft, 
  MapPin, 
  User as UserIcon, 
  MessageSquare,
  CheckCircle,
  Clock,
  Gavel
} from 'lucide-react';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';

const RegistryMovementPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchingUsers, setFetchingUsers] = useState(true);
  const [success, setSuccess] = useState(false);
  const [folder, setFolder] = useState<RegistryFolder | null>(null);

  const [formData, setFormData] = useState({
    fromSection: '',
    toSection: '',
    receivedById: '',
    remarks: '',
  });
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const [usersData, foldersData] = await Promise.all([
          userService.getUsers(),
          id ? registryService.getFolders() : Promise.resolve([])
        ]);
        setUsers(usersData);
        if (id) {
          const currentFolder = (foldersData as RegistryFolder[]).find(f => f.id === id);
          if (currentFolder) setFolder(currentFolder);
        }
      } catch (err) {
        console.error('Failed to fetch initial data', err);
      } finally {
        setFetchingUsers(false);
      }
    };
    fetchInitialData();
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    
    try {
      setLoading(true);
      await registryService.moveFolder(id, formData);
      setSuccess(true);
      setTimeout(() => navigate(-1), 1500);
    } catch (err) {
      console.error('Movement failed', err);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <CheckCircle className="w-16 h-16 text-emerald-500 mb-4 animate-bounce" />
        <h2 className="text-2xl font-black text-slate-900">Folder Transfer Initiated</h2>
        <p className="text-slate-500 mt-2 font-bold uppercase tracking-widest text-xs">Awaiting receipt at destination...</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Movement Protocol</h1>
          <div className="flex items-center gap-3 mt-1">
            <p className="text-sm font-bold text-[#714B67] uppercase tracking-[0.2em] italic text-nowrap">Registry Transfer Module</p>
            {folder?.caseId && (
              <div className="flex items-center gap-1.5 px-2 py-0.5 bg-slate-900 text-white rounded-md">
                <Gavel className="w-3 h-3" />
                <span className="text-[10px] font-black tracking-widest uppercase truncate max-w-[150px]">{folder.caseId}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card title="Dispatch Details" subtitle="Authorize the physical or digital movement of the folder">
          <div className="space-y-6 p-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <MapPin className="w-3 h-3" /> Source Section *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Dispatch Section"
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-[#714B67]/10 outline-none font-bold text-sm"
                  value={formData.fromSection}
                  onChange={(e) => setFormData({ ...formData, fromSection: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <Send className="w-3 h-3" /> Destination Section *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Records Branch"
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-[#714B67]/10 outline-none font-bold text-sm"
                  value={formData.toSection}
                  onChange={(e) => setFormData({ ...formData, toSection: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <UserIcon className="w-3 h-3" /> Recipient Assignment *
              </label>
              <select
                required
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-[#714B67]/10 outline-none font-bold text-sm"
                value={formData.receivedById}
                onChange={(e) => setFormData({ ...formData, receivedById: e.target.value })}
              >
                <option value="">Select Target Official</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
                ))}
              </select>
              {fetchingUsers && <p className="text-[10px] font-bold text-slate-300 animate-pulse uppercase tracking-widest">Querying directory service...</p>}
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <MessageSquare className="w-3 h-3" /> Dispatch Remarks
              </label>
              <textarea
                rows={3}
                placeholder="Include any specific instructions or physical condition notes..."
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-[#714B67]/10 outline-none font-bold text-sm"
                value={formData.remarks}
                onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
              />
            </div>
          </div>
        </Card>

        <div className="bg-amber-50 border border-amber-100 p-4 rounded-2xl flex gap-3">
          <Clock className="w-5 h-5 text-amber-500 shrink-0" />
          <p className="text-xs font-bold text-amber-700 leading-relaxed">
            <span className="uppercase font-black text-[10px] block mb-1">Authorization Notice</span>
            This action will be logged in the permanent audit trail. Ensure the physical artifacts are securely handed over to the assigned recipient.
          </p>
        </div>

        <div className="flex justify-end gap-4">
          <Button type="button" variant="ghost" onClick={() => navigate(-1)}>Cancel</Button>
          <Button 
            type="submit" 
            variant="secondary" 
            loading={loading}
            icon={Send}
            className="px-10 shadow-xl shadow-[#00A09D]/20"
          >
            Dispatch Folder
          </Button>
        </div>
      </form>
    </div>
  );
};

export default RegistryMovementPage;
