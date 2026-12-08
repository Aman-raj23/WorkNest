import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Loader2, Trash2 } from 'lucide-react';
import { getTasks, createTask, updateTask, deleteTask } from '../../services/taskService';
import { getProjects } from '../../services/projectService';
import { getUsers } from '../../services/userService';
import { useAuth } from '../../context/AuthContext';
import { isManagerRole } from '../../utils/roles';
import TaskBoard from '../../components/task/TaskBoard';
import CreateTask from './CreateTask';
import Modal from '../../components/common/Modal';
import Button from '../../components/common/Button';
import { toast } from 'sonner';

export default function Tasks() {
  const { user } = useAuth();
  const canManage = isManagerRole(user?.role);

  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [newTaskStatus, setNewTaskStatus] = useState('To Do');

  const fetchTasksList = useCallback(async () => {
    try {
      setLoading(true);
      const [tasksData, projectsData, usersData] = await Promise.all([
        getTasks(),
        getProjects(),
        getUsers(),
      ]);
      setTasks(tasksData || []);
      setProjects(projectsData || []);
      setUsers(usersData || []);
    } catch {
      toast.error('Failed to load tasks from server');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTasksList();
    const handleRefresh = () => fetchTasksList();
    window.addEventListener('worknest:refresh', handleRefresh);
    return () => window.removeEventListener('worknest:refresh', handleRefresh);
  }, [fetchTasksList]);

  const handleTaskMove = async (taskId, newStatus) => {
    setTasks((prev) =>
      prev.map((t) =>
        (t._id || t.id).toString() === taskId.toString() ? { ...t, status: newStatus } : t
      )
    );

    try {
      const updated = await updateTask(taskId, { status: newStatus });
      if (updated) {
        setTasks((prev) =>
          prev.map((t) => ((t._id || t.id).toString() === taskId.toString() ? updated : t))
        );
      }
      toast.success(`Task moved to "${newStatus}"`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update task status');
      fetchTasksList();
    }
  };

  const handleTaskUpdateField = async (taskId, patch) => {
    try {
      const updated = await updateTask(taskId, patch);
      setTasks((prev) =>
        prev.map((t) => ((t._id || t.id).toString() === taskId.toString() ? updated : t))
      );
      setSelectedTask(updated);
      toast.success('Task updated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update task');
    }
  };

  const handleAddTask = async (taskData) => {
    try {
      const created = await createTask(taskData);
      setTasks((prev) => [created, ...prev]);
      setShowCreateModal(false);
      toast.success('Task created successfully in database!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create task');
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await deleteTask(taskId);
      setTasks((prev) => prev.filter((t) => (t._id || t.id).toString() !== taskId.toString()));
      setSelectedTask(null);
      toast.success('Task deleted successfully');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete task');
    }
  };

  const handleOpenCreateForColumn = (columnId) => {
    if (!canManage) return;
    setNewTaskStatus(columnId);
    setShowCreateModal(true);
  };

  const filteredTasks = tasks.filter((t) => {
    const assigneeName = t.assigneeUser?.name || t.assignee || '';
    const matchesSearch =
      (t.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.projectName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      assigneeName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesPriority =
      priorityFilter === 'All' || t.priority === priorityFilter;
    return matchesSearch && matchesPriority;
  });

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-2 border-b border-slate-200/60">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Kanban Task Board</h1>
          <p className="text-xs text-slate-500">
            {canManage
              ? 'Create, assign to developers, and drag tasks across workflow stages'
              : 'Drag tasks across columns or update task status as you work'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {canManage ? (
            <Button
              variant="primary"
              size="sm"
              icon={Plus}
              onClick={() => handleOpenCreateForColumn('To Do')}
            >
              Add Task
            </Button>
          ) : (
            <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-3 py-1.5 rounded-xl">
              {user?.role || 'Contributor'} Mode (Status updates enabled)
            </span>
          )}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-72">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tasks, project, or assignee..."
            className="w-full pl-9 pr-3.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs text-slate-500 font-medium whitespace-nowrap">Priority:</span>
          <div className="flex items-center gap-1 overflow-x-auto">
            {['All', 'Urgent', 'High', 'Medium', 'Low'].map((p) => (
              <button
                key={p}
                onClick={() => setPriorityFilter(p)}
                className={`px-3 py-1 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap ${priorityFilter === p
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                  }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Kanban Board Container */}
      {loading ? (
        <div className="py-24 flex flex-col items-center justify-center gap-2 text-slate-500">
          <Loader2 size={24} className="animate-spin text-indigo-600" />
          <p className="text-xs font-medium">Loading tasks from database...</p>
        </div>
      ) : (
        <TaskBoard
          tasks={filteredTasks}
          onTaskMove={handleTaskMove}
          onSelectTask={(task) => setSelectedTask(task)}
          onAddTaskToColumn={handleOpenCreateForColumn}
          canManage={canManage}
        />
      )}

      {/* Create Task Modal */}
      <CreateTask
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreate={handleAddTask}
        defaultStatus={newTaskStatus}
        projects={projects}
        users={users}
      />

      {/* Task Details Modal */}
      {selectedTask && (
        <Modal
          isOpen={!!selectedTask}
          onClose={() => setSelectedTask(null)}
          title={selectedTask.title}
          subtitle={`Project: ${selectedTask.projectName || 'General'}`}
          maxWidth="max-w-xl"
        >
          <div className="space-y-6 pt-1">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 bg-slate-50 rounded-2xl border border-slate-200/60 text-xs">
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Status</span>
                <select
                  value={selectedTask.status}
                  onChange={(e) => {
                    const newStatus = e.target.value;
                    handleTaskMove(selectedTask._id || selectedTask.id, newStatus);
                    setSelectedTask({ ...selectedTask, status: newStatus });
                  }}
                  className="font-semibold text-slate-800 bg-transparent outline-none cursor-pointer mt-0.5 w-full"
                >
                  <option value="To Do">To Do</option>
                  <option value="In Progress">In Progress</option>
                  <option value="In Review">In Review</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>

              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Priority</span>
                {canManage ? (
                  <select
                    value={selectedTask.priority || 'Medium'}
                    onChange={(e) =>
                      handleTaskUpdateField(selectedTask._id || selectedTask.id, {
                        priority: e.target.value,
                      })
                    }
                    className="font-semibold text-indigo-700 bg-transparent outline-none cursor-pointer mt-0.5 w-full"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                ) : (
                  <span className="font-semibold text-indigo-700 mt-0.5 inline-block">
                    {selectedTask.priority || 'Medium'}
                  </span>
                )}
              </div>

              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Assignee</span>
                  { canManage?(() => {
                  const taskProject = projects.find(
                    (p) =>
                (p._id || p.id)?.toString() ===
                (selectedTask.project?._id || selectedTask.project)?.toString()
                );
                const modalAssignableUsers =
                    taskProject && Array.isArray(taskProject.team) && taskProject.team.length > 0
                      ? taskProject.team.filter((m) => typeof m === 'object' && m !== null)
                : users;
                return (
                <select
                  value={selectedTask.assigneeUser?._id || selectedTask.assigneeUser || ''}
                  onChange={(e) =>
                    handleTaskUpdateField(selectedTask._id || selectedTask.id, {
                      assigneeUser: e.target.value || null,
                    })
                  }
                  className="font-semibold text-slate-800 bg-transparent outline-none cursor-pointer mt-0.5 w-full truncate"
                >
                  <option value="">Unassigned</option>
                  {modalAssignableUsers.map((u) => (
                    <option key={u._id || u.id} value={u._id || u.id}>
                      {u.name} ({u.role})
                    </option>
                  ))}
                </select>
                );
                })() : (
                <span className="font-semibold text-slate-800 mt-0.5 inline-block truncate">
                  {selectedTask.assigneeUser?.name || selectedTask.assignee || 'Unassigned'}
                </span>
                )}
              </div>

              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Target Date</span>
                <span className="font-semibold text-slate-800 mt-0.5 inline-block">
                  {selectedTask.dueDate || 'Today'}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <h4 className="text-xs font-bold text-slate-800">Task Details</h4>
              <p className="text-xs text-slate-600 leading-relaxed bg-white p-3 rounded-xl border border-slate-100">
                {selectedTask.description || 'No detailed scope written for this task.'}
              </p>
            </div>

            {!canManage && (
              <p className="text-[11px] text-slate-400 bg-slate-50 px-3 py-2 rounded-xl border border-slate-100">
                You can update task status above or drag cards between columns. Only a Project Lead, Product Owner, or Admin can reassign or delete tasks.
              </p>
            )}

            <div className="flex justify-between items-center pt-3 border-t border-slate-100">
              {canManage ? (
                <button
                  type="button"
                  onClick={() => handleDeleteTask(selectedTask._id || selectedTask.id)}
                  className="flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-3 py-1.5 rounded-xl transition cursor-pointer"
                >
                  <Trash2 size={14} /> Delete Task
                </button>
              ) : (
                <div />
              )}

              <button
                type="button"
                onClick={() => setSelectedTask(null)}
                className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
