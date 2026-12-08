import { useState } from "react";

function TaskForm({
  onSubmit,
  onCancel,
  defaultStatus = "To Do",
  projects = [],
  users = [],
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [projectName, setProjectName] = useState("General");
  const [status, setStatus] = useState(defaultStatus);
  const [priority, setPriority] = useState("Medium");
  const [assigneeUser, setAssigneeUser] = useState("");
  const [dueDate, setDueDate] = useState("");

  const columns = ["To Do", "In Progress", "In Review", "Completed"];

  // Scope assignable users to the selected project's team members
  const selectedProject = projects.find((p) => p.title === projectName);
  const assignableUsers =
    selectedProject && Array.isArray(selectedProject.team) && selectedProject.team.length > 0
      ? selectedProject.team.filter((m) => typeof m === "object" && m !== null)
      : users;

  const handleProjectChange = (nextTitle) => {
    setProjectName(nextTitle);
    setAssigneeUser("");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    const matchedUser = assignableUsers.find(
      (u) => (u._id || u.id)?.toString() === assigneeUser
    );

    onSubmit({
      title: title.trim(),
      description: description.trim(),
      project: selectedProject ? selectedProject._id || selectedProject.id : undefined,
      projectName: projectName || "General",
      status,
      priority,
      assigneeUser: assigneeUser || undefined,
      assignee: matchedUser ? matchedUser.name : "Unassigned",
      dueDate: dueDate || undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1">
        <label className="text-xs font-semibold text-slate-700">Task Title</label>
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Implement OAuth2 refresh route"
          className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800"
        />
      </div>

      <div className="space-y-1">
        <label className="text-xs font-semibold text-slate-700">Description (Optional)</label>
        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Brief acceptance criteria or notes..."
          className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 resize-none"
        />
      </div>

      {projects.length > 0 && (
        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-700">Project</label>
          <select
            value={projectName}
            onChange={(e) => handleProjectChange(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 cursor-pointer"
          >
            <option value="General">General (Personal)</option>
            {projects.map((p) => (
              <option key={p._id || p.id} value={p.title}>
                {p.title}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-700">Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 cursor-pointer"
          >
            {columns.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-700">Priority</label>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 cursor-pointer"
          >
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
            <option value="Urgent">Urgent</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-700">Assign To</label>
          <select
            value={assigneeUser}
            onChange={(e) => setAssigneeUser(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 cursor-pointer"
          >
            <option value="">Unassigned</option>
              {
                assignableUsers.map((u) => (
                  <option key={u._id || u.id} value={u._id || u.id}>
                    {u.name} ({u.role})
                  </option>
                ))
              }
          </select>
          {selectedProject && (
            <p className="text-[10px] text-slate-400">
              Showing members of {selectedProject.title}
            </p>
          )}
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-700">Due Date (Optional)</label>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800"
          />
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl shadow-md shadow-indigo-600/30 transition cursor-pointer"
        >
          Save Task
        </button>
      </div>
    </form>
  );
}

export default TaskForm;
