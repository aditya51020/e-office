import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { fileService, userService, FileRecord, User } from '../services/api';
import { 
  Search, 
  Plus, 
  Calendar, 
  ChevronRight, 
  FolderOpen, 
  Building,
  Star
} from 'lucide-react';
import { bookmarkService } from '../services/api';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';

const FileListPage = () => {
  const navigate = useNavigate();
  const [files, setFiles] = useState<FileRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  useEffect(() => {
    fetchInitial();
  }, [typeFilter]);

  const fetchInitial = async () => {
    setLoading(true);
    try {
      const [filesRes, meRes] = await Promise.all([
        fileService.getFiles({ search, type: typeFilter || undefined }),
        userService.getMe()
      ]);
      setFiles(filesRes.data);
      setCurrentUser(meRes);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchInitial();
  };
  
  const toggleBookmark = async (e: React.MouseEvent, fileId: string, isBookmarked: boolean) => {
    e.stopPropagation();
    try {
      if (isBookmarked) {
        await bookmarkService.remove(fileId);
      } else {
        await bookmarkService.add(fileId);
      }
      setFiles(prev => prev.map(f => f.id === fileId ? { ...f, isBookmarked: !isBookmarked } : f));
    } catch (err) {
      console.error('Failed to toggle bookmark', err);
    }
  };

  const canCreate = currentUser?.role?.name === 'EMPLOYEE';

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tighter">File Repository</h1>
          <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.2em] mt-1">Institutional E-Office Management</p>
        </div>
        {canCreate && (
          <Button 
            variant="secondary" 
            icon={Plus} 
            onClick={() => navigate('/files/create')}
            className="shadow-lg shadow-[#00A09D]/20"
          >
            Create New File
          </Button>
        )}
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <form onSubmit={handleSearch} className="flex-grow relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by File Number, Subject or Department..."
            className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-2xl focus:ring-4 focus:ring-[#714B67]/10 outline-none font-bold text-sm shadow-sm"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </form>
        <div className="flex gap-2">
          <select 
            className="px-4 py-3 bg-white border border-slate-200 rounded-2xl focus:ring-4 focus:ring-[#714B67]/10 outline-none font-bold text-sm shadow-sm"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="">All Categories</option>
            <option value="GENERAL">GENERAL</option>
            <option value="CONFIDENTIAL">CONFIDENTIAL</option>
            <option value="POLICY">POLICY</option>
            <option value="FINANCIAL">FINANCIAL</option>
          </select>
        </div>
      </div>

      <div className="bg-white border border-slate-100 rounded-3xl shadow-xl shadow-slate-200/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">File Identification</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Subject</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Department</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={5} className="px-6 py-8 h-16 bg-slate-50/50"></td>
                  </tr>
                ))
              ) : files.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-20 text-center">
                    <FolderOpen className="w-12 h-12 text-slate-100 mx-auto mb-4" />
                    <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">No files found matching your criteria</p>
                  </td>
                </tr>
              ) : (
                files.map((f) => (
                  <tr key={f.id} className="hover:bg-slate-50 transition-colors group">
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs ${
                          f.nature === 'RUNNING' ? 'bg-[#714B67]/5 text-[#714B67]' : 'bg-[#00A09D]/5 text-[#00A09D]'
                        }`}>
                          {f.nature === 'RUNNING' ? 'R' : 'D'}
                        </div>
                        <div>
                          <p className="text-sm font-black text-slate-900 line-clamp-1">{f.fileNumber}/{f.fileYear}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <Calendar className="w-3 h-3 text-slate-300" />
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Filing Date: {new Date(f.filingDate).toLocaleDateString('en-IN')}</span>
                          </div>
                        </div>
                        <button
                          onClick={(e) => toggleBookmark(e, f.id, !!f.isBookmarked)}
                          className={`ml-auto p-2 rounded-full transition-colors ${
                            f.isBookmarked 
                              ? 'text-yellow-500 bg-yellow-50' 
                              : 'text-slate-300 hover:text-yellow-400 hover:bg-slate-50'
                          }`}
                        >
                          <Star className={`w-4 h-4 ${f.isBookmarked ? 'fill-current' : ''}`} />
                        </button>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="max-w-xs">
                        <p className="text-xs font-black text-slate-700 truncate">{f.subject}</p>
                        <p className="text-[10px] font-bold text-slate-300 uppercase tracking-widest mt-1 italic truncate">{f.description || 'No description provided'}</p>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-2">
                        <Building className="w-3.5 h-3.5 text-slate-300" />
                        <p className="text-xs font-bold text-slate-600">{f.department}</p>
                      </div>
                      <p className="text-[10px] font-bold text-slate-300 uppercase tracking-widest mt-1 truncate max-w-[120px]">{f.category || 'GEN'}</p>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex flex-col gap-1">
                        <Badge variant={f.status === 'CREATED' ? 'primary' : 'secondary'}>{f.status}</Badge>
                        <span className={`text-[8px] font-black uppercase tracking-tighter text-center px-1.5 py-0.5 rounded border inline-block w-fit ${
                          f.nature === 'RUNNING' ? 'border-[#714B67] text-[#714B67]' : 'border-[#00A09D] text-[#00A09D]'
                        }`}>
                          {f.nature}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        icon={ChevronRight}
                        onClick={() => navigate(`/files/${f.id}`)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        Open File
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default FileListPage;
