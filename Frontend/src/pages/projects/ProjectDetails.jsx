import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Clock, Loader2, Trash2, UserPlus, Users, X, Mail } from "lucide-react";
import {
  getProjectById,
  deleteProject,
  updateProject,
  addProjectMember,
  removeProjectMember,
} from "../../services/projectService";
import { getTasks } from "../../services/taskService";
import { getUsers } from "../../services/userService";
import { useAuth } from "../../context/AuthContext";
import { isManagerRole } from "../../utils/roles";
import { toast } from "sonner";

export default function ProjectDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const canManage = isManagerRole(user?.role);

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [teammates, setTeammates] = useState([]);
  const [memberEmail, setMemberEmail] = useState("");
  const [memberSaving, setMemberSaving] = useState(false);
  const [accessError, setAccessError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadProjectData = async () => {
      try {
        setLoading(true);
        setAccessError("");
        const [proj, allTasks, usersList] = await Promise.all([
          getProjectById(id),
          getTasks(),
          getUsers(),
        ]);
        setProject(proj);
        setTeammates(usersList || []);
        const matchingTasks = (allTasks || []).filter(
          (t) =>
            (t.project && t.project.toString() === id) ||
              (proj && t.projectName === proj.title && !t.project)
        );
        setTasks(matchingTasks);
      } catch (err) {
        if (err.response?.status === 403) {
          setAccessError(err.response?.data?.message || "You are not a member of this project.");
        }
        console.error("Failed to load project details:", err);
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      loadProjectData();
    }
  }, [id]);

  const handleStatusChange = async (newStatus) => {
    try {
      const updated = await updateProject(id, {
        status: newStatus,
        progress: newStatus === "Completed" ? 100 : project.progress,
      });
      setProject(updated);
      toast.success(`Project status updated to "${newStatus}"`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update project status");
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Are you sure you want to delete this project?")) return;
    try {
      await deleteProject(id);
      toast.success("Project deleted successfully");
      navigate("/projects");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete project");
    }
  };

    const addMemberRequest = async (payload) => {
      try {
        setMemberSaving(true);
        const updated = await addProjectMember(id, payload);
        setProject(updated);
        setMemberEmail("");
        const updatedTeammates = await getUsers();
        setTeammates(updatedTeammates || []);
        toast.success("Team member added to project!");
      } catch (err) {
        toast.error(err.response?.data?.message || "Failed to add member");
      } finally {
        setMemberSaving(false);
      }
    };

    const handleAddMemberByEmail = async (e) => {
      e.preventDefault();
      if (!memberEmail.trim()) return;
      await addMemberRequest({ email: memberEmail.trim() });
    };

    const handleRemoveMember = async (memberId) => {
      try {
        const updated = await removeProjectMember(id, memberId);
        setProject(updated);
        toast.success("Member removed from project");
      } catch (err) {
        toast.error(err.response?.data?.message || "Failed to remove member");
      }
    };

    if (loading) {
      return (
        <div className="py-20 flex flex-col items-center justify-center gap-2 text-slate-500">
          <Loader2 size={24} className="animate-spin text-indigo-600" />
          <p className="text-xs font-medium">Loading project details...</p>
        </div>
      );
    }

      if (accessError || !project) {
        return (
          <div className="bg-white p-8 rounded-3xl border border-slate-200 text-center space-y-4">
            <h2 className="text-lg font-bold text-slate-900">
              {accessError ? "Access Denied" : "Project Not Found"}
            </h2>
            <p className="text-xs text-slate-500">
              {accessError || "The requested project could not be found or has been deleted."}
            </p>
            <Link
              to="/projects"
              className="inline-block px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold"
            >
              Return to Projects
            </Link>
          </div>
        );
      }

      const ownerId = (project.owner?._id || project.owner || "")?.toString();
      const teamMemberIds = new Set(
        (project.team || []).map((m) => (typeof m === "object" && m !== null ? m._id : m)?.toString())
      );
      const availableKnownTeammates = teammates.filter(
        (u) => !teamMemberIds.has((u._id || u.id).toString())
      );

      return (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Link
                to="/projects"
                className="p-2 bg-white border border-slate-200 rounded-xl text-slate-600 hover:text-slate-900 transition shadow-2xs"
              >
                <ArrowLeft size={18} />
              </Link>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded border border-indigo-100">
                  {project.category || "General"}
                </span>
                <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                  {project.title}
                </h1>
              </div>
            </div>

            {canManage && (
              <button
                onClick={handleDelete}
                className="self-start sm:self-auto flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl transition cursor-pointer"
              >
                <Trash2 size={14} /> Delete Project
              </button>
            )}
          </div>

          {/* Overview Card */}
          <div className="bg-white p-6 md:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4">
              <p className="text-xs text-slate-600 max-w-2xl leading-relaxed">
                {project.description || "No description provided."}
              </p>
              {canManage ? (
                <select
                  value={project.status || "In Progress"}
                  onChange={(e) => handleStatusChange(e.target.value)}
                  className={`text-xs px-3 py-1.5 rounded-full font-semibold shrink-0 cursor-pointer outline-none border ${project.status === "Completed"
                      ? "bg-emerald-100 text-emerald-700 border-emerald-200"
                      : project.status === "In Progress"
                        ? "bg-amber-100 text-amber-700 border-amber-200"
                        : "bg-slate-100 text-slate-700 border-slate-200"
                    }`}
                >
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                  <option value="On Hold">On Hold</option>
                </select>
              ) : (
                <span
                  className={`text-xs px-3 py-1.5 rounded-full font-semibold shrink-0 border ${project.status === "Completed"
                      ? "bg-emerald-100 text-emerald-700 border-emerald-200"
                      : project.status === "In Progress"
                        ? "bg-amber-100 text-amber-700 border-amber-200"
                        : "bg-slate-100 text-slate-700 border-slate-200"
                    }`}
                >
                  {project.status || "In Progress"}
                </span>
              )}
            </div>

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

            <div className="flex items-center gap-1.5 text-xs text-slate-500 pt-2">
              <Clock size={15} className="text-slate-400" />
              <span>Target Deadline: {project.dueDate || "Ongoing"}</span>
            </div>
          </div>

          {/* Real Project Team Members Management */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-5">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                      <Users size={18} />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        Project Team ({project.team?.length || 0})
                      </h2>
                      <p className="text-xs text-slate-500">
                        {canManage
                        ? "Invite teammates by their registered email to grant them access to this project"
                  : "Only members listed here can view this project and its tasks"}
                      </p>
                    </div>
                  </div>

                  {canManage && (
                      <form onSubmit={handleAddMemberByEmail} className="flex flex-wrap items-center gap-2">
                        <div className="relative">
                          <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                            <Mail size={14} />
                          </span>
                          <input
                            type="email"
                            required
                            value={memberEmail}
                            onChange={(e) => setMemberEmail(e.target.value)}
                            placeholder="Enter teammate's registered email..."
                            className="w-64 pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={!memberEmail.trim() || memberSaving}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl shadow-xs transition disabled:opacity-50 cursor-pointer shrink-0"
                        >
                          <UserPlus size={14} /> {memberSaving ? "Adding..." : "Add by Email"}
                        </button>
                      </form>
          )}
                    </div>

        {canManage && availableKnownTeammates.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="text-[11px] font-semibold text-slate-500">
                        Quick add from your existing team:
                      </span>
                      {availableKnownTeammates.map((u) => (
                        <button
                          key={u._id || u.id}
                          type="button"
                          disabled={memberSaving}
                          onClick={() => addMemberRequest({ userId: u._id || u.id })}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold text-[11px] transition cursor-pointer"
                        >
                          <UserPlus size={11} /> {u.name} ({u.role})
                        </button>
                      ))}
                    </div>
                  )}

                  {!project.team || project.team.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-4">
                      No team members assigned yet.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {project.team.map((member) => {
                        const memberObj =
                          typeof member === "object" && member !== null
                            ? member
                            : { _id: member, name: "Member" };
                        const memberId = (memberObj._id || memberObj.id)?.toString();
                        const isOwner = ownerId && memberId === ownerId;

                        return (
                          <div
                            key={memberId}
                            className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200/60"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <img
                                src={
                                  memberObj.avatar ||
                                  `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
                                    memberObj.name || "User"
                                  )}`
                                }
                                alt={memberObj.name}
                                className="w-9 h-9 rounded-full object-cover border border-white shadow-2xs shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <p className="text-xs font-bold text-slate-900 truncate">
                                    {memberObj.name}
                                  </p>
                                  {isOwner && (
                                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-bold">
                                      Owner
                                    </span>
                                  )}
                                </div>
                                <p className="text-[10px] text-slate-500 truncate">{memberObj.email}</p>
                                <span className="inline-block mt-0.5 px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[10px] font-semibold">
                                  {memberObj.role || "Developer"}
                                </span>
                              </div>
                            </div>

                              { canManage && !isOwner && project.team.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveMember(memberId)}
                                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer shrink-0"
                                  title="Remove member from project"
                                >
                                  <X size={14} />
                                </button>
                              )}
                          </div>
                        );
                      })}
                    </div>
                  )}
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
                            <span>{task.assigneeUser?.name || task.assignee || "Unassigned"}</span>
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
