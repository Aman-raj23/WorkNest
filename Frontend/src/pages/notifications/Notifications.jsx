import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  Check,
  X,
  CheckCircle2,
  AlertTriangle,
  UserPlus,
  Loader2,
} from 'lucide-react';
import {
  getNotifications,
  markAllNotificationsRead,
  acceptProjectInvitation,
  declineProjectInvitation,
} from '../../services/notificationService';
import Button from '../../components/common/Button';
import { toast } from 'sonner';

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState(null);

  const loadNotifications = useCallback(async () => {
    try {
      setLoading(true);
      const list = await getNotifications();
      setNotifications(list || []);
    } catch {
      toast.error('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      toast.success('All notifications marked as read.');
    } catch {
      toast.error('Failed to mark notifications as read');
    }
  };

  const handleAccept = async (id) => {
    try {
      setActionLoadingId(id);
      const res = await acceptProjectInvitation(id);
      toast.success(res.message || 'Invitation accepted! You are now on the team.');
      await loadNotifications();
      window.dispatchEvent(new Event('worknest:refresh'));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to accept invitation');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDecline = async (id) => {
    try {
      setActionLoadingId(id);
      await declineProjectInvitation(id);
      toast.info('Invitation declined.');
      await loadNotifications();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to decline invitation');
    } finally {
      setActionLoadingId(null);
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case 'invitation':
        return <UserPlus size={16} className="text-indigo-600" />;
      case 'success':
        return <CheckCircle2 size={16} className="text-emerald-600" />;
      case 'warning':
        return <AlertTriangle size={16} className="text-amber-600" />;
      default:
        return <Bell size={16} className="text-slate-600" />;
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200/60">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Notifications & Invitations
          </h1>
          <p className="text-xs text-slate-500">
            Accept or decline project invitations and track team activity
          </p>
        </div>
        {notifications.some((n) => !n.read) && (
          <Button variant="ghost" size="sm" icon={CheckCheck} onClick={handleMarkAllRead}>
            Mark all as read
          </Button>
        )}
      </div>

      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-2 text-slate-500">
          <Loader2 size={24} className="animate-spin text-indigo-600" />
          <p className="text-xs font-medium">Loading notifications...</p>
        </div>
      ) : notifications.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80 space-y-2">
          <Bell size={28} className="mx-auto text-slate-300" />
          <h3 className="text-sm font-bold text-slate-900">All caught up!</h3>
          <p className="text-xs text-slate-500">
            When a Project Lead invites you to a project, the invitation will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n._id}
              className={`bg-white p-5 rounded-2xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                !n.read
                  ? 'border-indigo-200 bg-indigo-50/20 shadow-xs'
                  : 'border-slate-200/80'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center shrink-0 mt-0.5">
                  {getIcon(n.type)}
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-xs font-bold text-slate-900">{n.title}</h4>
                    {!n.read && (
                      <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-bold">
                        New
                      </span>
                    )}
                    {n.type === 'invitation' && n.inviteStatus !== 'pending' && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${
                          n.inviteStatus === 'accepted'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {n.inviteStatus}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600">{n.description}</p>
                  <p className="text-[10px] text-slate-400">
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                {n.type === 'invitation' && n.inviteStatus === 'pending' && (
                  <>
                    <button
                      type="button"
                      disabled={actionLoadingId === n._id}
                      onClick={() => handleAccept(n._id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-xs transition cursor-pointer disabled:opacity-50"
                    >
                      <Check size={14} /> Accept & Join
                    </button>
                    <button
                      type="button"
                      disabled={actionLoadingId === n._id}
                      onClick={() => handleDecline(n._id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition cursor-pointer disabled:opacity-50"
                    >
                      <X size={14} /> Decline
                    </button>
                  </>
                )}

                {n.type === 'invitation' && n.inviteStatus === 'accepted' && n.project?._id && (
                  <Link
                    to={`/projects/${n.project._id}`}
                    className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition"
                  >
                    Open Project →
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
