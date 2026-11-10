import { Link } from 'react-router-dom';
import { Clock, ArrowUpRight } from 'lucide-react';

export default function UpcomingDeadlines({ tasks = [] }) {
  // If real tasks exist, display them; otherwise show clean placeholder or empty state
  const items = tasks.length > 0 ? tasks.slice(0, 5) : [];

  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div>
          <h3 className="text-base font-bold text-slate-900 tracking-tight">
            Upcoming Deadlines & Tasks
          </h3>
          <p className="text-xs text-slate-500">
            Real tasks ordered from your active database
          </p>
        </div>
        <Link
          to="/tasks"
          className="text-xs font-semibold text-indigo-600 hover:text-indigo-500 flex items-center gap-1"
        >
          View Kanban Board <ArrowUpRight size={14} />
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-400">
          No upcoming tasks found. Create a task in the Kanban board to track deadlines here.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-2">
                <th className="py-2.5 px-2">Task Name</th>
                <th className="py-2.5 px-2">Project</th>
                <th className="py-2.5 px-2">Priority</th>
                <th className="py-2.5 px-2">Due Date</th>
                <th className="py-2.5 px-2">Assignee</th>
                <th className="py-2.5 px-2 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {items.map((item) => {
                const itemId = item._id || item.id;
                return (
                  <tr key={itemId} className="hover:bg-slate-50/70 transition group">
                    <td className="py-3 px-2 font-semibold text-slate-900">
                      <Link to="/tasks" className="group-hover:text-indigo-600 transition">
                        {item.title}
                      </Link>
                    </td>
                    <td className="py-3 px-2 text-slate-500 whitespace-nowrap">
                      {item.projectName || 'General'}
                    </td>
                    <td className="py-3 px-2 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          item.priority === 'Urgent'
                            ? 'bg-rose-50 text-rose-700'
                            : item.priority === 'High'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            item.priority === 'Urgent'
                              ? 'bg-rose-600'
                              : item.priority === 'High'
                              ? 'bg-amber-600'
                              : 'bg-slate-500'
                          }`}
                        />
                        {item.priority || 'Medium'}
                      </span>
                    </td>
                    <td className="py-3 px-2 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 font-medium text-slate-600">
                        <Clock size={12} />
                        {item.dueDate || 'Today'}
                      </span>
                    </td>
                    <td className="py-3 px-2 whitespace-nowrap">
                      <span className="text-slate-600 font-medium">
                        {item.assignee || 'Unassigned'}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-right whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-medium ${
                          item.status === 'Completed'
                            ? 'bg-emerald-50 text-emerald-700'
                            : item.status === 'In Progress'
                            ? 'bg-indigo-50 text-indigo-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {item.status || 'To Do'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
