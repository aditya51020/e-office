import { useState, useEffect } from 'react';
import { adminService, User, AuditLog, Role } from '../services/api';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import { 
  Users, 
  History, 
  ShieldCheck, 
  UserCheck, 
  UserX, 
  Search, 
  Clock, 
  FileText,
  Activity,
  AlertCircle
} from 'lucide-react';
import clsx from 'clsx';

type AdminTab = 'approvals' | 'directory' | 'logs';

const AdminPage = () => {
  const [activeTab, setActiveTab] = useState<AdminTab>('approvals');
  const [pendingUsers, setPendingUsers] = useState<User[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [selectedRole, setSelectedRole] = useState<string>('');

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    try {
      setLoading(true);
      if (activeTab === 'approvals') {
        const [users, roleList] = await Promise.all([
          adminService.getPendingUsers(),
          adminService.getRoles()
        ]);
        setPendingUsers(users);
        setRoles(roleList);
        if (roleList.length > 0 && !selectedRole) setSelectedRole(roleList[0].id);
      } else if (activeTab === 'directory') {
        const [users, roleList] = await Promise.all([
          adminService.getAllUsers(),
          adminService.getRoles()
        ]);
        setAllUsers(users);
        setRoles(roleList);
      } else {
        const logs = await adminService.getAuditLogs();
        setAuditLogs(logs);
      }
    } catch (err) {
      console.error('Failed to fetch admin data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (userId: string) => {
    if (!selectedRole) return alert('Please select a role first');
    try {
      setActionLoading(userId);
      await adminService.approveUser(userId, selectedRole);
      setPendingUsers(pendingUsers.filter(u => u.id !== userId));
    } catch (err) {
      console.error('Approval failed', err);
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (userId: string) => {
    if (!window.confirm('Are you sure you want to REJECT this user request?')) return;
    try {
      setActionLoading(userId);
      await adminService.rejectUser(userId);
      setPendingUsers(pendingUsers.filter(u => u.id !== userId));
      setAllUsers(allUsers.filter(u => u.id !== userId));
    } catch (err) {
      console.error('Rejection failed', err);
    } finally {
      setActionLoading(null);
    }
  };

  const handleRoleChange = async (userId: string, roleId: string) => {
    try {
      setActionLoading(userId);
      await adminService.updateUserRole(userId, roleId);
      setAllUsers(allUsers.map(u => u.id === userId ? { ...u, role: roles.find(r => r.id === roleId) as any } : u));
    } catch (err) {
      console.error('Role update failed', err);
      alert('Failed to update role.');
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-3xl font-black text-slate-900 tracking-tighter">Administrative Console</h1>
            <Badge variant="primary">SECURE ACCESS</Badge>
          </div>
          <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.2em]">Institutional Oversight & Control</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 bg-slate-100/50 p-1 rounded-2xl w-fit">
        <button
          onClick={() => setActiveTab('approvals')}
          className={clsx(
            "flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all",
            activeTab === 'approvals' 
              ? "bg-white text-[#714B67] shadow-sm" 
              : "text-slate-400 hover:text-slate-600 hover:bg-white/50"
          )}
        >
          <Users className="w-4 h-4" />
          Pending Approvals
          {pendingUsers.length > 0 && (
            <span className="ml-1 bg-[#714B67] text-white text-[10px] w-5 h-5 flex items-center justify-center rounded-full">
              {pendingUsers.length}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('directory')}
          className={clsx(
            "flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all",
            activeTab === 'directory' 
              ? "bg-white text-[#714B67] shadow-sm" 
              : "text-slate-400 hover:text-slate-600 hover:bg-white/50"
          )}
        >
          <Search className="w-4 h-4" />
          User Directory
        </button>
        <button
          onClick={() => setActiveTab('logs')}
          className={clsx(
            "flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all",
            activeTab === 'logs' 
              ? "bg-white text-[#714B67] shadow-sm" 
              : "text-slate-400 hover:text-slate-600 hover:bg-white/50"
          )}
        >
          <History className="w-4 h-4" />
          System Audit Trail
        </button>
      </div>

      <div className="min-h-[400px]">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <div className="w-10 h-10 border-4 border-[#714B67] border-t-transparent rounded-full animate-spin" />
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Synchronizing secure protocols...</p>
          </div>
        ) : activeTab === 'approvals' ? (
          <div className="space-y-6">
            {pendingUsers.length === 0 ? (
              <div className="bg-white border-2 border-dashed border-slate-100 rounded-3xl p-20 text-center">
                <ShieldCheck className="w-16 h-16 text-slate-100 mx-auto mb-4" />
                <p className="text-slate-400 font-black uppercase tracking-widest text-sm">No pending access requests</p>
                <p className="text-xs text-slate-300 mt-2 font-bold italic">System configuration is currently compliant.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {pendingUsers.map((user) => (
                  <Card key={user.id} className="group hover:border-[#714B67]/20 transition-all duration-300">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 p-2">
                      <div className="flex items-center gap-6">
                        <div className="w-14 h-14 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-[#714B67]/5 group-hover:text-[#714B67] transition-colors">
                          <Users className="w-8 h-8" />
                        </div>
                        <div>
                          <h3 className="text-xl font-black text-slate-900">{user.name}</h3>
                          <div className="flex items-center gap-3 mt-1">
                            <span className="text-xs font-bold text-slate-400">{user.email}</span>
                            <span className="w-1 h-1 bg-slate-200 rounded-full" />
                            <span className="text-[10px] font-black text-amber-600 uppercase tracking-widest">{user.status}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="flex flex-col gap-1">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Assign Role</label>
                          <select 
                            value={selectedRole}
                            onChange={(e) => setSelectedRole(e.target.value)}
                            className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-2 text-sm font-bold outline-none focus:ring-4 focus:ring-[#714B67]/10"
                          >
                            {roles.map(r => (
                              <option key={r.id} value={r.id}>{r.name}</option>
                            ))}
                          </select>
                        </div>
                        <div className="flex gap-2 pt-5">
                          <Button 
                            variant="primary" 
                            size="sm" 
                            icon={UserCheck}
                            loading={actionLoading === user.id}
                            onClick={() => handleApprove(user.id)}
                          >
                            Approve
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            icon={UserX}
                            className="text-rose-500 hover:bg-rose-50"
                            loading={actionLoading === user.id}
                            onClick={() => handleReject(user.id)}
                          >
                            Reject
                          </Button>
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        ) : activeTab === 'directory' ? (
          <div className="space-y-6">
            <div className="bg-white border border-slate-100 rounded-3xl shadow-xl shadow-slate-200/50 overflow-hidden overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[800px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Official</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Role</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Joined</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Management</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {allUsers.map((user) => (
                    <tr key={user.id} className="hover:bg-slate-50/50 transition-colors group">
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center font-black text-slate-400">
                            {user.name.charAt(0)}
                          </div>
                          <div>
                            <p className="text-xs font-black text-slate-900">{user.name}</p>
                            <p className="text-[10px] font-bold text-slate-400">{user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <select 
                          value={user.role?.id || ''}
                          onChange={(e) => handleRoleChange(user.id, e.target.value)}
                          className="bg-transparent text-xs font-black text-[#714B67] outline-none cursor-pointer hover:underline"
                        >
                          <option value="">Unassigned</option>
                          {roles.map(r => (
                            <option key={r.id} value={r.id}>{r.name}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-6 py-5">
                        <Badge variant={user.status === 'ACTIVE' ? 'primary' : 'secondary'}>{user.status}</Badge>
                      </td>
                      <td className="px-6 py-5 text-xs text-slate-400 font-bold">
                        {new Date(user.createdAt).toLocaleDateString('en-IN')}
                      </td>
                      <td className="px-6 py-5 text-right">
                        {actionLoading === user.id ? (
                           <div className="w-4 h-4 border-2 border-[#714B67] border-t-transparent rounded-full animate-spin ml-auto" />
                        ) : (
                          <div className="flex justify-end gap-2">
                            <Badge variant="secondary" className="cursor-help opacity-50">Audit Ready</Badge>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="bg-white border border-slate-100 rounded-3xl shadow-xl shadow-slate-200/50 overflow-hidden overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[800px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Time</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Official</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Action</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Entity</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {auditLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-20 text-center">
                        <Activity className="w-12 h-12 text-slate-100 mx-auto mb-4" />
                        <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">No activity logs recorded yet.</p>
                      </td>
                    </tr>
                  ) : (
                    auditLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/50 transition-colors group">
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-1.5 text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                            <Clock className="w-3 h-3" />
                            {new Date(log.createdAt).toLocaleString('en-IN')}
                          </div>
                        </td>
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-black text-[10px] text-slate-400">
                              {log.user?.name.charAt(0) || 'S'}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-black text-slate-900 truncate">{log.user?.name || 'System'}</p>
                              <p className="text-[10px] font-bold text-slate-400 italic">{log.user?.email || 'INTERNAL'}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-2">
                            <div className={clsx(
                              "w-1.5 h-1.5 rounded-full",
                              log.action.includes('CREATE') || log.action.includes('APPROVE') ? 'bg-emerald-500' : 
                              log.action.includes('DELETE') || log.action.includes('REJECT') ? 'bg-rose-500' : 'bg-[#714B67]'
                            )} />
                            <span className="text-[10px] font-black text-slate-700 uppercase tracking-widest">{log.action.replace(/_/g, ' ')}</span>
                          </div>
                        </td>
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-2">
                            <FileText className="w-3 h-3 text-slate-300" />
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{log.entityType}</span>
                          </div>
                        </td>
                        <td className="px-6 py-5">
                          <div className="max-w-[200px] group-hover:max-w-none transition-all duration-500">
                            <pre className="text-[10px] font-mono text-slate-400 bg-slate-50 p-2 rounded-lg truncate whitespace-nowrap group-hover:whitespace-pre-wrap group-hover:overflow-visible transition-all">
                              {JSON.stringify(log.details)}
                            </pre>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex items-center gap-3 p-4 bg-amber-50 border border-amber-100 rounded-2xl">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
              <p className="text-[10px] font-bold text-amber-700 uppercase tracking-widest leading-relaxed">
                Log integrity is verified cryptographically. Modifying audit trails is technically impossible and forbidden by policy.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminPage;
