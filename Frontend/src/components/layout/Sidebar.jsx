import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  Sparkles,
  Bell,
  Building2,
  HardDrive,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { isManagerRole } from '../../utils/roles';

export default function Sidebar({ isOpen, onClose }) {
  const { user } = useAuth();
  const canManage = isManagerRole(user?.role);

  const mainItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Projects', path: '/projects', icon: FolderKanban },
    { name: 'Kanban Board', path: '/tasks', icon: CheckSquare },
    { name: 'Notifications', path: '/notifications', icon: Bell },
  ];

  const intelligenceItems = [
    { name: 'AI Assistant', path: '/ai-insights', icon: Sparkles, accent: true },
  ];

  const workspaceName = user?.name ? `${user.name.split(' ')[0]}'s Workspace` : 'WorkNest Team';

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed lg:static top-0 left-0 z-50 h-screen lg:h-[calc(100vh-4rem)] w-64 bg-white border-r border-slate-200/80 flex flex-col justify-between transition-transform duration-300 lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col overflow-y-auto p-4 space-y-4">
          {/* Mobile close button & brand header */}
          <div className="flex items-center justify-between lg:hidden pb-2 border-b border-slate-100">
            <span className="font-bold text-slate-900 text-sm">Navigation</span>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          {/* Dynamic Workspace Badge */}
          <div className="w-full flex items-center justify-between px-3 py-2.5 rounded-2xl bg-indigo-50/50 border border-indigo-100 text-slate-700">
            <div className="flex items-center gap-2.5 truncate">
              <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                <Building2 size={16} />
              </div>
              <div className="text-left truncate">
                <p className="text-xs font-bold text-slate-900 truncate">{workspaceName}</p>
                <p className="text-[10px] text-indigo-600 font-semibold">{user?.role || 'Developer'}</p>
                <p className="text-[9px] text-slate-400">
                  {canManage ? 'Manager Access' : 'Contributor Access'}
                </p>
              </div>
            </div>
          </div>

          {/* Main Navigation */}
          <div className="space-y-1">
            <span className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Workspace
            </span>
            {mainItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.name}
                  to={item.path}
                  onClick={() => onClose && onClose()}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                      isActive
                        ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/25'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`
                  }
                >
                  <Icon size={16} />
                  <span>{item.name}</span>
                </NavLink>
              );
            })}
          </div>

          {/* Intelligence Navigation */}
          <div className="space-y-1 pt-2 border-t border-slate-100">
            <span className="px-3 text-[10px] font-bold uppercase tracking-wider text-indigo-500 flex items-center gap-1">
              <Sparkles size={11} /> AI Features
            </span>
            {intelligenceItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.name}
                  to={item.path}
                  onClick={() => onClose && onClose()}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                      isActive
                        ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/25'
                        : 'text-indigo-600 bg-indigo-50/60 hover:bg-indigo-50 hover:text-indigo-700'
                    }`
                  }
                >
                  <Icon size={16} />
                  <span>{item.name}</span>
                </NavLink>
              );
            })}
          </div>
        </div>

        {/* Database Status Indicator */}
        <div className="p-4 border-t border-slate-100 space-y-2">
          <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200/60 space-y-1.5">
            <div className="flex justify-between items-center text-[11px]">
              <span className="text-slate-500 font-medium flex items-center gap-1.5">
                <HardDrive size={13} className="text-indigo-600" /> Database
              </span>
              <span className="font-bold text-emerald-600 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Connected
              </span>
            </div>
            <p className="text-[10px] text-slate-400">MongoDB Database Online</p>
          </div>
        </div>
      </aside>
    </>
  );
}