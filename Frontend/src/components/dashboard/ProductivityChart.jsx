import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';

export default function ProductivityChart({ tasks = [] }) {
  const data = [
    { name: 'To Do', count: tasks.filter((t) => t.status === 'To Do').length, color: '#94A3B8' },
    { name: 'In Progress', count: tasks.filter((t) => t.status === 'In Progress').length, color: '#4F46E5' },
    { name: 'In Review', count: tasks.filter((t) => t.status === 'In Review').length, color: '#9333EA' },
    { name: 'Completed', count: tasks.filter((t) => t.status === 'Completed').length, color: '#10B981' },
  ];

  return (
    <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-slate-900 tracking-tight">
            Task Workflow Distribution
          </h3>
          <p className="text-xs text-slate-500">
            Live breakdown of tasks across Kanban stages from MongoDB
          </p>
        </div>
        <span className="text-xs font-semibold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full">
          {tasks.length} Total Tasks
        </span>
      </div>

      <div className="w-full h-64 pt-2">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
            <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} />
            <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
            <Tooltip
              cursor={{ fill: '#f8fafc' }}
              contentStyle={{
                backgroundColor: '#0F172A',
                borderRadius: '0.75rem',
                border: 'none',
                color: '#fff',
                fontSize: '12px',
                padding: '8px 12px',
              }}
            />
            <Bar dataKey="count" radius={[8, 8, 0, 0]} barSize={44}>
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
