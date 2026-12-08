import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  TrendingUp,
  FolderKanban,
  CheckCircle2,
  Zap,
  Plus,
  ArrowUpRight,
  AlertTriangle,
  Loader2,
  CheckSquare,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { isManagerRole } from '../../utils/roles';
import { getProjects } from '../../services/projectService';
import { getTasks, updateTask } from '../../services/taskService';
import UpcomingDeadlines from '../../components/dashboard/UpcomingDeadlines';
import ProductivityChart from '../../components/dashboard/ProductivityChart';
import { toast } from 'sonner';

export default function Dashboard() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  const userName = user?.name ? user.name.split(' ')[0] : 'Workspace Member';
  const canManage = isManagerRole(user?.role);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [projectsData, tasksData] = await Promise.all([
        getProjects(),
        getTasks(),
      ]);
      setProjects(projectsData || []);
      setTasks(tasksData || []);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
    const handleRefresh = () => loadDashboardData();
    window.addEventListener('worknest:refresh', handleRefresh);
    return () => window.removeEventListener('worknest:refresh', handleRefresh);
  }, []);

  const handleToggleTask = async (task) => {
    const taskId = task._id || task.id;
    const newStatus = task.status === 'Completed' ? 'In Progress' : 'Completed';

    setTasks((prev) =>
      prev.map((t) =>
        (t._id || t.id).toString() === taskId.toString() ? { ...t, status: newStatus } : t
      )
    );

    try {
      await updateTask(taskId, { status: newStatus });
      toast.success(`Task marked as ${newStatus}`);
    } catch {
      toast.error('Failed to update task');
      loadDashboardData();
    }
  };

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'Completed').length;
  const completionPercentage =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const inProgressProjects = projects.filter((p) => p.status === 'In Progress').length;

  const openPriorityTasks = tasks.filter(
    (t) => t.status !== 'Completed' && (t.priority === 'Urgent' || t.priority === 'High')
  );
  const urgentCount = openPriorityTasks.filter((t) => t.priority === 'Urgent').length;
  const highCount = openPriorityTasks.filter((t) => t.priority === 'High').length;

  return (
    <div className="space-y-6">
      {/* Header & Greeting Area */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-2">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-indigo-600 text-xs font-semibold uppercase tracking-wider">
            <span className="inline-block w-2 h-2 rounded-full bg-indigo-600 animate-pulse" />
            <span>{user?.role || 'Workspace'} • Live Overview</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            Welcome back, {userName} <span className="inline-block cursor-default">👋</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 max-w-xl">
            Here is your current progress across {projects.length} project
            {projects.length === 1 ? '' : 's'} and {tasks.length} task
            {tasks.length === 1 ? '' : 's'}.
          </p>
        </div>

        {/* Primary Action Button */}
        <div className="flex items-center gap-2">
          {canManage ? (
            <Link
              to="/projects"
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 text-white hover:bg-indigo-500 text-xs font-bold shadow-md shadow-indigo-600/20 transition"
            >
              <Plus size={15} /> New Project
            </Link>
          ) : (
            <Link
              to="/tasks"
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 text-white hover:bg-indigo-500 text-xs font-bold shadow-md shadow-indigo-600/20 transition"
            >
              <CheckSquare size={15} /> Open Kanban Board
            </Link>
          )}
        </div>
      </section>

      {/* KPI Metric Row (4 Real Actionable Metrics) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Metric 1: Task Completion */}
        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col justify-between group hover:shadow-md transition">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Task Completion
              </span>
              <div className="text-3xl font-extrabold text-slate-900 mt-1">
                {completionPercentage}%
              </div>
            </div>
            <div className="relative w-12 h-12 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                <path
                  className="text-slate-100 stroke-current"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  strokeWidth="3.5"
                />
                <path
                  className="text-indigo-600 stroke-current"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  strokeDasharray={`${completionPercentage}, 100`}
                  strokeLinecap="round"
                  strokeWidth="3.5"
                />
              </svg>
              <CheckCircle2 size={16} className="absolute text-indigo-600" />
            </div>
          </div>
          <div className="flex items-center justify-between pt-3 mt-3 border-t border-slate-100 text-xs">
            <span className="text-slate-500">
              {completedTasks} of {totalTasks} completed
            </span>
            <span className="text-emerald-600 font-semibold inline-flex items-center gap-0.5">
              <TrendingUp size={13} /> Live
            </span>
          </div>
        </div>

        {/* Metric 2: Active Projects */}
        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col justify-between group hover:shadow-md transition">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                My Projects
              </span>
              <div className="text-3xl font-extrabold text-slate-900 mt-1">
                {projects.length}{' '}
                <span className="text-xs font-normal text-slate-400">active</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600">
              <FolderKanban size={20} />
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 pt-3 mt-3 border-t border-slate-100 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-bold">
                {inProgressProjects} In Progress
              </span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                {projects.filter((p) => p.status === 'Completed').length} Done
              </span>
            </div>
            <Link to="/projects" className="text-indigo-600 font-semibold hover:underline">
              View
            </Link>
          </div>
        </div>

        {/* Metric 3: Kanban Tasks */}
        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col justify-between group hover:shadow-md transition">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Kanban Tasks
              </span>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-3xl font-extrabold text-slate-900">{tasks.length}</span>
                <span className="text-xs text-slate-400 font-medium">total</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-purple-50 flex items-center justify-center text-purple-600">
              <Zap size={20} />
            </div>
          </div>
          <div className="flex items-center justify-between pt-3 mt-3 border-t border-slate-100 text-xs">
            <span className="text-slate-500">
              {tasks.filter((t) => t.status === 'To Do').length} To Do •{' '}
              {tasks.filter((t) => t.status === 'In Progress').length} In Progress
            </span>
            <Link to="/tasks" className="text-indigo-600 font-semibold hover:underline">
              Board
            </Link>
          </div>
        </div>

        {/* Metric 4: Priority Attention */}
        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col justify-between group hover:shadow-md transition">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                High Priority
              </span>
              <div
                className={`text-3xl font-extrabold mt-1 ${
                  openPriorityTasks.length > 0 ? 'text-amber-600' : 'text-emerald-600'
                }`}
              >
                {openPriorityTasks.length > 0 ? openPriorityTasks.length : '0'}{' '}
                <span className="text-xs font-normal text-slate-400">
                  {openPriorityTasks.length === 1 ? 'task due' : 'tasks open'}
                </span>
              </div>
            </div>
            <div
              className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                openPriorityTasks.length > 0
                  ? 'bg-amber-50 text-amber-600'
                  : 'bg-emerald-50 text-emerald-600'
              }`}
            >
              <AlertTriangle size={20} />
            </div>
          </div>
          <div className="flex items-center justify-between pt-3 mt-3 border-t border-slate-100 text-xs">
            <span className="text-slate-500 text-[11px] truncate">
              {openPriorityTasks.length > 0
                ? `${urgentCount} Urgent • ${highCount} High`
                : 'No urgent blockers'}
            </span>
            <Link to="/tasks" className="text-indigo-600 font-semibold hover:underline">
              Review
            </Link>
          </div>
        </div>
      </section>

      {/* Single Focused AI Assistant Shortcuts Bar */}
      <section className="relative rounded-3xl bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-sky-500/10 p-[1px] shadow-sm">
        <div className="bg-white/95 backdrop-blur-md rounded-3xl p-5 sm:p-6 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-600 text-white flex items-center justify-center shadow-md shadow-indigo-600/25 shrink-0">
              <Sparkles size={20} />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-bold text-slate-900">
                  WorkNest AI Assistant
                </span>
                <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-bold uppercase tracking-wider">
                  Gemini AI
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed max-w-2xl">
                Jump directly into an AI workflow — generate a project roadmap, break down tasks, predict sprint risks, or chat with Copilot.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              to="/ai-insights?tab=plan"
              className="px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition"
            >
              Roadmap Generator
            </Link>
            <Link
              to="/ai-insights?tab=breakdown"
              className="px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition"
            >
              Task Decomposer
            </Link>
            <Link
              to="/ai-insights?tab=risk"
              className="px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition"
            >
              Risk Predictor
            </Link>
            <Link
              to="/ai-insights?tab=copilot"
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-sm transition flex items-center gap-1.5"
            >
              <Sparkles size={13} /> Ask Copilot
            </Link>
          </div>
        </div>
      </section>

      {/* Two-Column Content Grid: Deadlines & Charts (Left 8) + Projects & Tasks (Right 4) */}
      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-2 text-slate-500">
          <Loader2 size={24} className="animate-spin text-indigo-600" />
          <p className="text-xs font-medium">Loading workspace data from MongoDB...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column (8 cols): Critical Deadlines & Workflow Chart */}
          <div className="lg:col-span-8 space-y-6">
            <UpcomingDeadlines tasks={tasks} />
            <ProductivityChart tasks={tasks} />
          </div>

          {/* Right Column (4 cols): Projects & Today's Tasks */}
          <div className="lg:col-span-4 space-y-6">
            {/* Active Projects Summary Card */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Active Projects</h3>
                  <p className="text-[11px] text-slate-500">Deliverables in flight</p>
                </div>
                <Link
                  to="/projects"
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-500 flex items-center gap-0.5"
                >
                  All ({projects.length}) <ArrowUpRight size={13} />
                </Link>
              </div>

              {projects.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400">
                  {canManage ? (
                    <>
                      No projects created yet.{' '}
                      <Link to="/projects" className="text-indigo-600 font-bold hover:underline">
                        Create one now
                      </Link>
                    </>
                  ) : (
                    'No projects yet. Accept a project invitation in Notifications to join a team.'
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {projects.slice(0, 3).map((proj) => {
                    const projId = proj._id || proj.id;
                    return (
                      <Link
                        key={projId}
                        to={`/projects/${projId}`}
                        className="block p-3.5 rounded-2xl bg-slate-50 border border-slate-200/60 hover:bg-slate-100/70 hover:border-indigo-200 transition space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                            {proj.category || 'General'}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              proj.status === 'Completed'
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-indigo-100 text-indigo-700'
                            }`}
                          >
                            {proj.status || 'In Progress'}
                          </span>
                        </div>
                        <h4 className="text-xs font-bold text-slate-900">{proj.title}</h4>
                        <div className="space-y-1">
                          <div className="flex justify-between text-[10px] text-slate-500">
                            <span>Progress</span>
                            <span className="font-bold text-slate-800">{proj.progress || 0}%</span>
                          </div>
                          <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                            <div
                              className="bg-indigo-600 h-1.5 rounded-full transition-all duration-300"
                              style={{ width: `${proj.progress || 0}%` }}
                            />
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Today's Tasks */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Today&apos;s Tasks</h3>
                  <p className="text-[11px] text-slate-500">Click to toggle status</p>
                </div>
                <Link to="/tasks" className="text-xs font-semibold text-indigo-600 hover:underline">
                  Manage
                </Link>
              </div>

              {tasks.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400">
                  {canManage ? (
                    <>
                      No tasks available.{' '}
                      <Link to="/tasks" className="text-indigo-600 font-bold hover:underline">
                        Add a task
                      </Link>
                    </>
                  ) : (
                    'No tasks assigned yet.'
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  {tasks.slice(0, 4).map((task) => {
                    const taskId = task._id || task.id;
                    return (
                      <div
                        key={taskId}
                        onClick={() => handleToggleTask(task)}
                        className={`p-3 rounded-2xl border transition cursor-pointer flex items-start gap-3 ${
                          task.status === 'Completed'
                            ? 'bg-slate-50 border-slate-200 opacity-60 line-through'
                            : 'bg-white border-slate-200/80 hover:border-indigo-400 shadow-2xs'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={task.status === 'Completed'}
                          onChange={() => {}}
                          className="mt-0.5 w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 cursor-pointer"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-slate-900 leading-tight">
                            {task.title}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[10px] text-slate-400">
                              {task.projectName || 'General'}
                            </span>
                            <span
                              className={`text-[9px] px-1.5 py-0.2 rounded font-bold ${
                                task.priority === 'Urgent'
                                  ? 'bg-rose-100 text-rose-700'
                                  : task.priority === 'High'
                                  ? 'bg-amber-100 text-amber-700'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {task.priority || 'Medium'}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
