import React, { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import { useAuth } from '../../context/AuthContext';
import { Toaster } from 'react-hot-toast';

interface MainLayoutProps {
  children: React.ReactNode;
}

const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
  const { token, isLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!isLoading && !token) {
      navigate('/login', { state: { from: location }, replace: true });
    }
  }, [token, isLoading, navigate, location]);

  if (isLoading || (!token && location.pathname !== '/login')) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-12 h-12 border-4 border-[#714B67] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-50 overflow-hidden">
      <Sidebar />
      <div className="flex-grow flex flex-col min-w-0">
        <Toaster position="top-right" reverseOrder={false} />
        <Navbar />
        <main className="flex-grow p-8 overflow-y-auto scroll-smooth">
          <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
            {children}
          </div>
        </main>
        
        <footer className="px-8 py-4 bg-white border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400 font-bold uppercase tracking-widest">
          <div>&copy; {new Date().getFullYear()} E-OFFICE FILE MANAGEMENT SYSTEM</div>
          <div className="flex items-center gap-4">
            <span className="text-slate-300">|</span>
            <span className="hover:text-slate-600 cursor-help transition-colors">Privacy Policy</span>
            <span className="hover:text-slate-600 cursor-help transition-colors">Support Center</span>
            <span className="hover:text-slate-600 cursor-help transition-colors">v1.2.4-stable</span>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default MainLayout;
