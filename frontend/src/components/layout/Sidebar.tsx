import React from 'react';
import { NavLink } from 'react-router-dom';
import { Files, Archive, FileText, Globe, Settings, LayoutDashboard, Star } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const navItems = [
  { name: 'Dashboard', icon: LayoutDashboard, path: '/' },
  { name: 'Files', icon: Files, path: '/files' },
  { name: 'Bookmarks', icon: Star, path: '/bookmarks' },
  { name: 'Registry', icon: Archive, path: '/registry' },
  { name: 'Documents', icon: FileText, path: '/documents' },
];

const Sidebar: React.FC = () => {
  const { user } = useAuth();
  
  const hasAdminAccess = user?.role?.permissions.some(
    p => p.permission.name === 'APPROVE_USERS' || p.permission.name === 'VIEW_AUDIT_LOGS'
  );

  return (
    <aside className="w-60 bg-[#714B67] text-white flex flex-col h-screen sticky top-0">
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-white/10">
        <div className="bg-white/20 p-2 rounded-lg">
          <Globe className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-base font-black uppercase tracking-tight">E-Office</h1>
          <p className="text-[10px] font-bold tracking-widest text-white/50 uppercase">File Management</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-grow px-3 py-4 space-y-1">
        <p className="px-3 text-[10px] font-black uppercase tracking-widest text-white/30 mb-3">
          Modules
        </p>
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-bold transition-all ${
                isActive
                  ? 'bg-white/15 text-white'
                  : 'text-white/60 hover:text-white hover:bg-white/8'
              }`
            }
          >
            <item.icon className="w-4 h-4 shrink-0" />
            {item.name}
          </NavLink>
        ))}

        {hasAdminAccess && (
          <>
            <p className="px-3 text-[10px] font-black uppercase tracking-widest text-white/30 mb-3 mt-6">
              Administration
            </p>
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-bold transition-all ${
                  isActive
                    ? 'bg-white/15 text-white'
                    : 'text-white/60 hover:text-white hover:bg-white/8'
                }`
              }
            >
              <Settings className="w-4 h-4 shrink-0" />
              Management
            </NavLink>
          </>
        )}
      </nav>
    </aside>
  );
};

export default Sidebar;
