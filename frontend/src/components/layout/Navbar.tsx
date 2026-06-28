import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Bell,
  User,
  Plus,
  HelpCircle,
  ChevronDown,
  LogOut,
  Settings,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Clock
} from 'lucide-react';
import Button from '../ui/Button';
import { useAuth } from '../../context/AuthContext';
import { notificationService } from '../../services/api';

const Navbar: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(e.target as Node)) {
        setNotificationsOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    if (user) {
      fetchNotifications();
      const interval = setInterval(fetchNotifications, 30000); // Poll every 30s
      return () => clearInterval(interval);
    }
  }, [user]);

  const fetchNotifications = async () => {
    try {
      const [list, countData] = await Promise.all([
        notificationService.getNotifications(),
        notificationService.getUnreadCount()
      ]);
      setNotifications(list);
      setUnreadCount(countData.count);
    } catch (err) {
      console.error('Failed to fetch notifications', err);
    }
  };

  const handleMarkAsRead = async (id: string) => {
    try {
      await notificationService.markAsRead(id);
      fetchNotifications();
    } catch (err) {
      console.error('Failed to mark notification as read', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationService.markAllAsRead();
      fetchNotifications();
    } catch (err) {
      console.error('Failed to mark all as read', err);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const roleName = (user?.role as any)?.name || '';
  const canCreateFile = roleName === 'EMPLOYEE';

  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 sticky top-0 bg-white/80 backdrop-blur-md z-50">
      {/* Search */}
      <div className="flex items-center gap-6 flex-grow max-w-2xl">
        <div className="relative w-full group">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-slate-400 group-focus-within:text-[#714B67] transition-colors" />
          </div>
          <input
            type="text"
            className="block w-full pl-10 pr-3 py-2 border border-slate-200 rounded-xl leading-5 bg-slate-50 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#714B67]/20 focus:border-[#714B67] transition-all sm:text-sm font-medium"
            placeholder="Search Registry..."
          />
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2">
        <div className="hidden md:flex items-center gap-1">
          <Button variant="ghost" size="icon" className="text-slate-400 hover:text-slate-600">
            <HelpCircle className="w-5 h-5" />
          </Button>
          <div className="relative" ref={notificationsRef}>
            <Button
              variant="ghost"
              size="icon"
              className={`text-slate-400 hover:text-[#714B67] hover:bg-[#714B67]/5 transition-all relative ${notificationsOpen ? 'text-[#714B67] bg-[#714B67]/5' : ''}`}
              onClick={() => setNotificationsOpen(!notificationsOpen)}
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-2.5 right-2.5 w-1.5 h-1.5 bg-rose-500 rounded-full border-2 border-white" />
              )}
            </Button>

            {/* Notifications Dropdown */}
            {notificationsOpen && (
              <div className="absolute right-0 top-full mt-4 w-80 bg-white border border-slate-100 rounded-3xl shadow-2xl shadow-slate-200/60 overflow-hidden z-50 animate-in slide-in-from-top-2 duration-150">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                  <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest">Notifications</h3>
                  <button
                    onClick={handleMarkAllAsRead}
                    className="text-[10px] font-black text-[#714B67] hover:underline"
                  >
                    Clear All
                  </button>
                </div>
                <div className="max-h-[400px] overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="py-12 text-center px-6 grayscale">
                      <CheckCircle2 className="w-8 h-8 text-slate-200 mx-auto mb-2" />
                      <p className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">No New Alerts</p>
                    </div>
                  ) : (
                    notifications.map((notif) => (
                      <div
                        key={notif.id}
                        onClick={() => {
                          if (!notif.isRead) handleMarkAsRead(notif.id);
                          if (notif.link) {
                            navigate(notif.link);
                            setNotificationsOpen(false);
                          }
                        }}
                        className={`px-6 py-4 border-b border-slate-50 hover:bg-slate-50 transition-colors cursor-pointer flex gap-4 ${!notif.isRead ? 'bg-[#714B67]/[0.02]' : ''}`}
                      >
                        <div className={`mt-1.5 h-2 w-2 rounded-full flex-shrink-0 ${!notif.isRead ? 'bg-[#714B67]' : 'bg-slate-200'}`} />
                        <div className="flex-grow">
                          <p className="text-xs font-black text-slate-900 leading-tight">{notif.title}</p>
                          <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{notif.message}</p>
                          <p className="text-[9px] font-bold text-slate-300 mt-2 uppercase tracking-widest">
                            {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="h-8 w-px bg-slate-100 mx-2" />

        {/* User Account */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen((o) => !o)}
            className="flex items-center gap-3 pl-2 pr-3 py-1.5 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-100 transition-all group"
          >
            <div className="text-right hidden sm:block">
              <p className="text-sm font-black text-slate-800 leading-tight">
                {user?.name || '...'}
              </p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                {roleName}
              </p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-[#714B67]/5 border border-[#714B67]/10 flex items-center justify-center group-hover:scale-105 transition-transform">
              <User className="w-5 h-5 text-[#714B67]" />
            </div>
            <ChevronDown className={`w-3.5 h-3.5 text-slate-300 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
          </button>

          {/* Dropdown */}
          {dropdownOpen && (
            <div className="absolute right-0 top-full mt-2 w-64 bg-white border border-slate-100 rounded-3xl shadow-2xl shadow-slate-200/60 overflow-hidden z-50 animate-in slide-in-from-top-2 duration-150">
              <div className="px-6 py-5 bg-slate-50/50 border-b border-slate-100">
                <p className="text-xs font-black text-slate-900 mb-0.5">{user?.name}</p>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{user?.email}</p>
              </div>
              <div className="p-2">
                <button className="flex items-center gap-3 w-full px-4 py-3 rounded-2xl hover:bg-slate-50 transition-colors text-left group">
                  <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center group-hover:bg-white transition-colors shadow-sm shadow-transparent group-hover:shadow-slate-200">
                    <Settings className="w-4 h-4 text-slate-400" />
                  </div>
                  <span className="text-sm font-bold text-slate-600">Profile Settings</span>
                </button>
                <button className="flex items-center gap-3 w-full px-4 py-3 rounded-2xl hover:bg-slate-50 transition-colors text-left group">
                  <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center group-hover:bg-white transition-colors shadow-sm shadow-transparent group-hover:shadow-slate-200">
                    <ShieldAlert className="w-4 h-4 text-slate-400" />
                  </div>
                  <span className="text-sm font-bold text-slate-600">Access Protocols</span>
                </button>

                {roleName === 'ADMIN' && (
                  <button
                    onClick={() => {
                      setDropdownOpen(false);
                      navigate('/admin');
                    }}
                    className="flex items-center gap-3 w-full px-4 py-3 rounded-2xl hover:bg-[#714B67]/5 transition-colors text-left group"
                  >
                    <div className="w-8 h-8 rounded-xl bg-[#714B67]/5 flex items-center justify-center group-hover:bg-white transition-colors shadow-sm shadow-transparent group-hover:shadow-[#714B67]/10">
                      <ShieldCheck className="w-4 h-4 text-[#714B67]" />
                    </div>
                    <span className="text-sm font-black text-[#714B67]">Admin Console</span>
                  </button>
                )}

                <div className="h-px bg-slate-50 my-2 mx-2" />

                <button
                  onClick={handleLogout}
                  className="flex items-center gap-3 w-full px-4 py-3 rounded-2xl hover:bg-rose-50 transition-colors text-left group"
                >
                  <div className="w-8 h-8 rounded-xl bg-rose-50 flex items-center justify-center group-hover:bg-white transition-colors shadow-sm shadow-transparent group-hover:shadow-rose-100">
                    <LogOut className="w-4 h-4 text-rose-500" />
                  </div>
                  <span className="text-sm font-bold text-rose-600">Terminate Session</span>
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="h-8 w-px bg-slate-100 mx-2" />

        {canCreateFile && (
          <Button
            variant="secondary"
            size="icon"
            className="rounded-xl shadow-lg shadow-[#00A09D]/20 group"
            onClick={() => navigate('/files/create')}
          >
            <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform duration-300" />
          </Button>
        )}
      </div>
    </header>
  );
};

export default Navbar;
