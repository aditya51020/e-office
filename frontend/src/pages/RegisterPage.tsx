import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '../services/api';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import { UserPlus, Mail, Lock, User, ShieldCheck, ArrowLeft, CheckCircle2 } from 'lucide-react';

const RegisterPage = () => {
  const navigate = useNavigate();
  
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);

    try {
      await authService.register({ name, email, pass: password });
      setSuccess(true);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] animate-in fade-in duration-500">
        <div className="w-full max-w-md space-y-6 text-center">
          <div className="inline-flex items-center justify-center p-6 bg-emerald-50 rounded-full shadow-inner mb-4">
            <CheckCircle2 className="w-16 h-16 text-emerald-500" />
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tighter">Request Submitted</h1>
          <p className="text-slate-500 font-medium leading-relaxed">
            Your access request for the E-Office portal has been successfully recorded. 
            Please wait for an administrator to review and activate your account.
          </p>
          <div className="pt-6">
            <Button variant="secondary" onClick={() => navigate('/login')} className="w-full">
              Return to Login
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]">
      <div className="w-full max-w-md space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
        <div className="text-center space-y-2">
          <button 
            onClick={() => navigate('/login')}
            className="inline-flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-[#714B67] transition-colors mb-4"
          >
            <ArrowLeft className="w-3 h-3" />
            Back to Authentication
          </button>
          <div className="inline-flex items-center justify-center p-3 bg-slate-900 rounded-3xl shadow-xl shadow-slate-900/10 mb-2">
            <UserPlus className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tighter">Access Request</h1>
          <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.2em]">Official Onboarding Protocol</p>
        </div>

        <Card className="p-8 border-none shadow-2xl shadow-slate-200/50">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Full Name</label>
                <div className="relative group">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300 group-focus-within:text-[#714B67] transition-colors" />
                  <input
                    type="text"
                    required
                    className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-[#714B67]/10 focus:border-[#714B67]/20 outline-none font-bold text-sm transition-all"
                    placeholder="Enter your full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Official Email</label>
                <div className="relative group">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300 group-focus-within:text-[#714B67] transition-colors" />
                  <input
                    type="email"
                    required
                    className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-[#714B67]/10 focus:border-[#714B67]/20 outline-none font-bold text-sm transition-all"
                    placeholder="official@organization.gov.in"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Password</label>
                  <div className="relative group">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300 group-focus-within:text-[#714B67] transition-colors" />
                    <input
                      type="password"
                      required
                      className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-[#714B67]/10 focus:border-[#714B67]/20 outline-none font-bold text-sm transition-all"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Confirm</label>
                  <div className="relative group">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300 group-focus-within:text-[#714B67] transition-colors" />
                    <input
                      type="password"
                      required
                      className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-[#714B67]/10 focus:border-[#714B67]/20 outline-none font-bold text-sm transition-all"
                      placeholder="••••••••"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                  </div>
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
              className="w-full py-4 text-sm font-black shadow-xl shadow-slate-400/10"
              loading={loading}
              icon={ShieldCheck}
            >
              Submit Access Request
            </Button>
          </form>
        </Card>

        <p className="text-center text-[10px] font-bold text-slate-400 leading-relaxed max-w-[300px] mx-auto uppercase tracking-tighter opacity-70">
          All requests are logged and monitored. Mispresentation of identity is a punishable offense.
        </p>
      </div>
    </div>
  );
};

export default RegisterPage;
