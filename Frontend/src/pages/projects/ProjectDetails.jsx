import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Clock, CheckCircle2, Users, FolderKanban, Loader2 } from "lucide-react";
import { getProjectById } from "../../services/projectService";
import { getTasks } from "../../services/taskService";

export default function ProjectDetails() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadProjectData = async () => {
      try {
        setLoading(true);
        const [proj, allTasks] = await Promise.all([
          getProjectById(id),
          getTasks(),
        ]);
        setProject(proj);
        // Match tasks by project ID or name
        const matchingTasks = (allTasks || []).filter(
          (t) => (t.project && t.project.toString() === id) || (proj && t.projectName === proj.title)
        );
        setTasks(matchingTasks);
      } catch (err) {
        console.error("Failed to load project details:", err);
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      loadProjectData();
    }
  }, [id]);

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center gap-2 text-slate-500">
        <Loader2 size={24} className="animate-spin text-indigo-600" />
        <p className="text-xs font-medium">Loading project details...</p>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="bg-white p-8 rounded-3xl border border-slate-200 text-center space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Project Not Found</h2>
        <p className="text-xs text-slate-500">The requested project could not be found or has been deleted.</p>
        <Link
          to="/projects"
          className="inline-block px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold"
        >
          Return to Projects
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back Button & Header */}
      <div className="flex items-center gap-3">
        <Link
          to="/projects"
          className="p-2 bg-white border border-slate-200 rounded-xl text-slate-600 hover:text-slate-900 transition shadow-2xs"
        >
          <ArrowLeft size={18} />
        </Link>
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded border border-indigo-100">
            {project.category || 'General'}
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">{project.title}</h1>
        </div>
      </div>

      {/* Project Overview Card */}
      <div className="bg-white p-6 md:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4">
          <p className="text-xs text-slate-600 max-w-2xl leading-relaxed">
            {project.description || "No description provided."}
          </p>
          <span
            className={`text-xs px-3 py-1 rounded-full font-semibold shrink-0 ${
              project.status === "Completed"
                ? "bg-emerald-100 text-emerald-700"
                : project.status === "In Progress"
                ? "bg-amber-100 text-amber-700"
                : "bg-slate-100 text-slate-700"
            }`}
          >
            {project.status || "In Progress"}
          </span>
        </div>

        {/* Progress bar */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs font-semibold text-slate-700">
            <span>Overall Progress</span>
            <span>{project.progress || 0}%</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
            <div
              className="bg-indigo-600 h-2.5 rounded-full transition-all duration-500"
              style={{ width: `${project.progress || 0}%` }}
            ></div>
          </div>
        </div>

        {/* Due date & team */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pt-2 text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <Clock size={15} className="text-slate-400" />
            <span>Target Deadline: {project.dueDate || "Ongoing"}</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-medium text-slate-600">Assigned Team:</span>
            <div className="flex -space-x-1.5">
              {project.team && project.team.length > 0 ? (
                project.team.map((item, i) => {
                  const avatar = typeof item === 'object' && item !== null ? item.avatar : item;
                  return (
                    <img
                      key={i}
                      src={avatar || 'https://api.dicebear.com/7.x/initials/svg?seed=WorkNest'}
                      alt="member"
                      className="w-6 h-6 rounded-full border-2 border-white object-cover"
                    />
                  );
                })
              ) : (
                <span className="text-[10px] text-slate-400">1 contributor</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Linked Tasks Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Project Tasks ({tasks.length})</h2>
          <Link
            to="/tasks"
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-500 hover:underline"
          >
            View in Kanban Board →
          </Link>
        </div>

        {tasks.length === 0 ? (
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 text-center text-xs text-slate-500">
            No tasks created for this project yet. Head to the Kanban board to create tasks.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {tasks.map((task) => (
              <div
                key={task._id || task.id}
                className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs space-y-2"
              >
                <div className="flex justify-between items-center text-[10px]">
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">
                    {task.status || "To Do"}
                  </span>
                  <span className="text-slate-400 font-medium">{task.priority || "Medium"}</span>
                </div>
                <h4 className="text-xs font-bold text-slate-800">{task.title}</h4>
                <div className="flex justify-between items-center text-[10px] text-slate-400 pt-2 border-t border-slate-100">
                  <span>{task.assignee || "Unassigned"}</span>
                  <span>{task.dueDate || "Today"}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
