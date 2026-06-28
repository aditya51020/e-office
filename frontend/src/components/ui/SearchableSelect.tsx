import { useState, useEffect, useRef } from 'react';
import { Search, ChevronDown, Check, Loader2, X } from 'lucide-react';

interface Option {
  value: string;
  label: string;
}

interface SearchableSelectProps {
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  loading?: boolean;
  onSearchChange?: (query: string) => void;
  error?: string;
}

const SearchableSelect = ({
  options,
  value,
  onChange,
  placeholder = 'Select an option...',
  label,
  loading = false,
  onSearchChange,
  error,
}: SearchableSelectProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  // Debounce search effect
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (onSearchChange) {
      onSearchChange(debouncedSearch);
    }
  }, [debouncedSearch, onSearchChange]);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedOption = options.find((opt) => opt.value === value);

  return (
    <div className="space-y-2" ref={containerRef}>
      {label && (
        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">
          {label}
        </label>
      )}
      
      <div className="relative">
        <div
          onClick={() => !loading && setIsOpen(!isOpen)}
          className={`
            w-full p-3 bg-slate-50 border rounded-xl flex items-center justify-between cursor-pointer transition-all
            ${isOpen ? 'ring-4 ring-[#714B67]/10 border-[#714B67]/40' : 'border-slate-200'}
            ${error ? 'border-rose-500 bg-rose-50/30' : 'hover:border-slate-300'}
            ${loading ? 'opacity-70 cursor-not-allowed' : ''}
          `}
        >
          <span className={`text-sm font-bold truncate ${!selectedOption ? 'text-slate-400' : 'text-slate-900'}`}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          <div className="flex items-center gap-2">
            {loading ? (
              <Loader2 className="w-4 h-4 text-[#714B67] animate-spin" />
            ) : (
              <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            )}
          </div>
        </div>

        {isOpen && (
          <div className="absolute z-50 w-full mt-2 bg-white/80 backdrop-blur-xl border border-slate-200 shadow-2xl shadow-[#714B67]/10 rounded-2xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
            {/* Search Input */}
            <div className="p-3 border-b border-slate-100 flex items-center gap-2 bg-slate-50/50">
              <Search className="w-4 h-4 text-slate-400" />
              <input
                type="text"
                autoFocus
                className="w-full bg-transparent outline-none text-sm font-bold text-slate-900 placeholder:text-slate-400"
                placeholder="Search types..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onClick={(e) => e.stopPropagation()}
              />
              {search && (
                <button 
                  onClick={(e) => { e.stopPropagation(); setSearch(''); }}
                  className="p-1 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  <X className="w-3 h-3 text-slate-400" />
                </button>
              )}
            </div>

            {/* Options List */}
            <div className="max-h-60 overflow-y-auto pt-1 pb-1">
              {options.length > 0 ? (
                options.map((option) => (
                  <div
                    key={option.value}
                    onClick={(e) => {
                      e.stopPropagation();
                      onChange(option.value);
                      setIsOpen(false);
                    }}
                    className={`
                      px-4 py-3 flex items-center justify-between cursor-pointer transition-colors
                      ${value === option.value ? 'bg-[#714B67]/5 text-[#714B67]' : 'text-slate-600 hover:bg-slate-50'}
                    `}
                  >
                    <span className="text-sm font-bold">{option.label}</span>
                    {value === option.value && <Check className="w-4 h-4" />}
                  </div>
                ))
              ) : (
                <div className="px-4 py-8 text-center">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">No results found</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      
      {error && (
        <p className="text-[10px] font-black text-rose-500 uppercase tracking-widest">{error}</p>
      )}
    </div>
  );
};

export default SearchableSelect;
