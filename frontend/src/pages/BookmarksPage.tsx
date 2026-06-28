import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { bookmarkService, FileRecord } from '../services/api';
import { 
  Search, 
  Calendar, 
  ChevronRight, 
  Star, 
  FolderOpen, 
  Building
} from 'lucide-react';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';

const BookmarksPage = () => {
  const navigate = useNavigate();
  const [files, setFiles] = useState<FileRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchBookmarks();
  }, []);

  const fetchBookmarks = async () => {
    setLoading(true);
    try {
      const data = await bookmarkService.list();
      setFiles(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const toggleBookmark = async (e: React.MouseEvent, fileId: string) => {
    e.stopPropagation();
    try {
      await bookmarkService.remove(fileId);
      setFiles(prev => prev.filter(f => f.id !== fileId));
    } catch (err) {
      console.error('Failed to remove bookmark', err);
    }
  };

  const filteredFiles = files.filter(f => 
    f.fileNumber.toLowerCase().includes(search.toLowerCase()) ||
    f.subject.toLowerCase().includes(search.toLowerCase()) ||
    f.department.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tighter">My Bookmarks</h1>
          <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.2em] mt-1">Quick Access to Important Files</p>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-grow relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search within bookmarks..."
            className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-2xl focus:ring-4 focus:ring-[#714B67]/10 outline-none font-bold text-sm shadow-sm"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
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
                Array.from({ length: 3 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={5} className="px-6 py-8 h-16 bg-slate-50/50"></td>
                  </tr>
                ))
              ) : filteredFiles.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-20 text-center">
                    <Star className="w-12 h-12 text-slate-100 mx-auto mb-4" />
                    <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">No bookmarked files found</p>
                  </td>
                </tr>
              ) : (
                filteredFiles.map((f) => (
                  <tr key={f.id} className="hover:bg-slate-50 transition-colors group">
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#714B67]/5 flex items-center justify-center font-black text-[#714B67] text-xs">
                          {f.fileType.charAt(0)}
                        </div>
                        <div>
                          <p className="text-sm font-black text-slate-900 line-clamp-1">{f.fileNumber}/{f.fileYear}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <Calendar className="w-3 h-3 text-slate-300" />
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Filing Date: {new Date(f.filingDate).toLocaleDateString('en-IN')}</span>
                          </div>
                        </div>
                        <button
                          onClick={(e) => toggleBookmark(e, f.id)}
                          className="ml-auto p-2 rounded-full transition-colors text-yellow-500 bg-yellow-50 hover:bg-yellow-100"
                        >
                          <Star className="w-4 h-4 fill-current" />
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
                    </td>
                    <td className="px-6 py-5">
                      <Badge variant={f.status === 'CREATED' ? 'primary' : 'secondary'}>{f.status}</Badge>
                    </td>
                    <td className="px-6 py-5">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        icon={ChevronRight}
                        onClick={() => navigate(`/files/${f.id}`)}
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

export default BookmarksPage;
