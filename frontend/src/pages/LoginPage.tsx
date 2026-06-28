/// <reference types="vite/client" />
import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import { LogIn, Mail, Lock, ShieldCheck, Globe } from 'lucide-react';

const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Aggressive fix for Chrome/Edge autofill issues
  useEffect(() => {
    setEmail('');
    setPassword('');
    const timer = setTimeout(() => {
      setEmail('');
      setPassword('');
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';
      const response = await axios.post(`${baseUrl}/auth/login`, {
        email,
        pass: password
      });
      
      const { access_token, user } = response.data;
      login(access_token, user);
      
      const from = (location.state as any)?.from?.pathname || '/';
      navigate(from, { replace: true });
    } catch (err: any) {
      setError(err.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]">
      <div className="w-full max-w-md space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center p-3 bg-[#714B67] rounded-3xl shadow-xl shadow-[#714B67]/20 mb-4">
            <Globe className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tighter">E-Office Login</h1>
          <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.2em]">Institutional Authentication Protocol</p>
        </div>

        <Card className="p-8 border-none shadow-2xl shadow-[#714B67]/5">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Official Email</label>
                <div className="relative group">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300 group-focus-within:text-[#714B67] transition-colors" />
                  <input
                    type="email"
                    required
                    autoComplete="off"
                    name="email_official"
                    id="email_official"
                    className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-[#714B67]/10 focus:border-[#714B67]/20 outline-none font-bold text-sm transition-all"
                    placeholder="name@organization.gov.in"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Secure Password</label>
                <div className="relative group">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300 group-focus-within:text-[#714B67] transition-colors" />
                  <input
                    type="password"
                    required
                    autoComplete="new-password"
                    name="password_official"
                    id="password_official"
                    className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-[#714B67]/10 focus:border-[#714B67]/20 outline-none font-bold text-sm transition-all"
                    placeholder="••••••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {error && (
              <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-center gap-3 animate-in shake duration-500">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                <p className="text-xs font-bold text-rose-600">{error}</p>
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              className="w-full py-4 text-sm font-black shadow-xl shadow-[#714B67]/20"
              loading={loading}
              icon={LogIn}
            >
              Sign In to Dashboard
            </Button>
            
            <div className="pt-4 text-center">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">New Official?</p>
              <button 
                type="button"
                onClick={() => navigate('/register')}
                className="text-[#714B67] hover:text-[#5a3c52] text-sm font-black transition-colors"
              >
                Request Access Credentials
              </button>
            </div>
          </form>
        </Card>

        <div className="flex flex-col items-center gap-4 py-4 opacity-50 grayscale select-none">
          <div className="flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">
            <ShieldCheck className="w-4 h-4" />
            End-to-End Encrypted Tunnel
          </div>
          <div className="w-16 h-0.5 bg-slate-200 rounded-full" />
          <p className="text-[10px] font-bold text-slate-300 max-w-[200px] text-center leading-tight">
            Unauthorized access to this portal is strictly prohibited and subject to legal action.
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
