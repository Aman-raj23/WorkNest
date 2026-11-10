import { useState, useEffect } from 'react';
import { Plus, Search, CheckSquare, Clock, Filter, X, Loader2, Trash2 } from 'lucide-react';
import { getTasks, createTask, updateTask, deleteTask } from '../../services/taskService';
import TaskBoard from '../../components/task/TaskBoard';
import CreateTask from './CreateTask';
import Modal from '../../components/common/Modal';
import Button from '../../components/common/Button';
import { toast } from 'sonner';

export default function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [newTaskStatus, setNewTaskStatus] = useState('To Do');

  const fetchTasksList = async () => {
    try {
      setLoading(true);
      const data = await getTasks();
      setTasks(data || []);
    } catch (err) {
      toast.error('Failed to load tasks from server');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasksList();
  }, []);

  const handleTaskMove = async (taskId, newStatus) => {
    // Optimistic update
    setTasks((prev) =>
      prev.map((t) =>
        (t._id || t.id).toString() === taskId.toString() ? { ...t, status: newStatus } : t
      )
    );

    try {
      await updateTask(taskId, { status: newStatus });
      toast.success(`Task moved to "${newStatus}"`);
    } catch (err) {
      toast.error('Failed to update task status on server');
      fetchTasksList(); // Revert
    }
  };

  const handleAddTask = async (taskData) => {
    try {
      const payload = {
        title: taskData.title,
        status: taskData.status || newTaskStatus,
        priority: taskData.priority || 'Medium',
        assignee: taskData.assignee || 'Me',
        dueDate: taskData.dueDate || 'Today',
        projectName: taskData.projectName || 'General',
      };
      const created = await createTask(payload);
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
      toast.error('Failed to delete task');
    }
  };

  const handleOpenCreateForColumn = (columnId) => {
    setNewTaskStatus(columnId);
    setShowCreateModal(true);
  };

  const filteredTasks = tasks.filter((t) => {
    const matchesSearch =
      (t.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.projectName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.assignee || '').toLowerCase().includes(searchQuery.toLowerCase());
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
            Interactive drag-and-drop task workflows backed by real database storage
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            icon={Plus}
            onClick={() => handleOpenCreateForColumn('To Do')}
          >
            Add Task
          </Button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
        {/* Search */}
        <div className="relative w-full sm:w-72">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tasks, tags, or assignees..."
            className="w-full pl-9 pr-3.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800"
          />
        </div>

        {/* Priority Filter */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs text-slate-500 font-medium whitespace-nowrap">Priority:</span>
          <div className="flex items-center gap-1 overflow-x-auto">
            {['All', 'Urgent', 'High', 'Medium', 'Low'].map((p) => (
              <button
                key={p}
                onClick={() => setPriorityFilter(p)}
                className={`px-3 py-1 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                  priorityFilter === p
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
        />
      )}

      {/* Create Task Modal */}
      <CreateTask
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreate={handleAddTask}
        defaultStatus={newTaskStatus}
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
            {/* Meta Row */}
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
                  className="font-semibold text-slate-800 bg-transparent outline-none cursor-pointer mt-0.5"
                >
                  <option value="To Do">To Do</option>
                  <option value="In Progress">In Progress</option>
                  <option value="In Review">In Review</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>

              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Priority</span>
                <span className="font-semibold text-indigo-700 mt-0.5 inline-block">
                  {selectedTask.priority || 'Medium'}
                </span>
              </div>

              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Assignee</span>
                <span className="font-semibold text-slate-800 mt-0.5 inline-block truncate">
                  {selectedTask.assignee || 'Unassigned'}
                </span>
              </div>

              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Target Date</span>
                <span className="font-semibold text-slate-800 mt-0.5 inline-block">
                  {selectedTask.dueDate || 'Today'}
                </span>
              </div>
            </div>

            {/* Task Description */}
            <div className="space-y-1.5">
              <h4 className="text-xs font-bold text-slate-800">Task Details</h4>
              <p className="text-xs text-slate-600 leading-relaxed bg-white p-3 rounded-xl border border-slate-100">
                {selectedTask.description || 'No detailed scope written for this task.'}
              </p>
            </div>

            {/* Actions footer */}
            <div className="flex justify-between items-center pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => handleDeleteTask(selectedTask._id || selectedTask.id)}
                className="flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-3 py-1.5 rounded-xl transition cursor-pointer"
              >
                <Trash2 size={14} /> Delete Task
              </button>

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
