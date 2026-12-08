import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, LayoutGrid, List, FolderKanban, CheckCircle2, Clock, Users, Loader2 } from 'lucide-react';
import { getProjects, createProject } from '../../services/projectService';
import { useAuth } from '../../context/AuthContext';
import { isManagerRole } from '../../utils/roles';
import ProjectCard from '../../components/project/ProjectCard';
import ProjectList from '../../components/project/ProjectList';
import CreateProject from './CreateProject';
import EmptyState from '../../components/common/EmptyState';
import Button from '../../components/common/Button';
import { toast } from 'sonner';

export default function Projects() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const canManage = isManagerRole(user?.role);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('grid');
  const [showModal, setShowModal] = useState(false);

  const fetchProjectsList = async () => {
    try {
      setLoading(true);
      const data = await getProjects();
      setProjects(data || []);
    } catch {
      toast.error('Failed to load projects from server');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjectsList();
    const handleRefresh = () => fetchProjectsList();
    window.addEventListener('worknest:refresh', handleRefresh);
    return () => window.removeEventListener('worknest:refresh', handleRefresh);
  }, []);

  const handleCreateProject = async (projectData) => {
    try {
      const newProj = await createProject(projectData);
      setProjects((prev) => [newProj, ...prev]);
      setShowModal(false);
      toast.success(`Project "${projectData.title}" created successfully!`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create project');
    }
  };

  const filteredProjects = projects.filter((p) => {
    const matchesTab = activeTab === 'All' || p.status === activeTab;
    const matchesSearch =
      (p.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.category || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.description || '').toLowerCase().includes(searchQuery.toLowerCase());
    return matchesTab && matchesSearch;
  });

  const completedCount = projects.filter((p) => p.status === 'Completed').length;
  const inProgressCount = projects.filter((p) => p.status === 'In Progress').length;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-2 border-b border-slate-200/60">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Projects Directory</h1>
          <p className="text-xs text-slate-500">
            Monitor real projects, roadmap initiatives, and team deliverables
          </p>
        </div>
        {canManage ? (
          <Button
            variant="primary"
            size="sm"
            icon={Plus}
            onClick={() => setShowModal(true)}
          >
            Create Project
          </Button>
        ) : (
          <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-3 py-1.5 rounded-xl">
            {user?.role || 'Contributor'} View (Lead/Admin creates projects)
          </span>
        )}
      </div>

      {/* Quick Summary Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <FolderKanban size={18} />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-400">Total Projects</p>
            <p className="text-lg font-extrabold text-slate-900">{projects.length}</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Clock size={18} />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-400">In Progress</p>
            <p className="text-lg font-extrabold text-slate-900">{inProgressCount}</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 size={18} />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-400">Completed</p>
            <p className="text-lg font-extrabold text-slate-900">{completedCount}</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
            <Users size={18} />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-400">Team Status</p>
            <p className="text-lg font-extrabold text-slate-900">Active</p>
          </div>
        </div>
      </div>

      {/* Filter Tabs, Search Bar & Grid/List View Toggle */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
          {['All', 'In Progress', 'Completed', 'On Hold'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                activeTab === tab
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto">
          {/* Search Box */}
          <div className="relative flex-1 md:w-64">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by title or keyword..."
              className="w-full pl-9 pr-3.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800"
            />
          </div>

          {/* View Toggle */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/60">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg transition cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-white text-indigo-600 shadow-2xs font-bold'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Grid View"
            >
              <LayoutGrid size={15} />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-lg transition cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-white text-indigo-600 shadow-2xs font-bold'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Table View"
            >
              <List size={15} />
            </button>
          </div>
        </div>
      </div>

      {/* Content Rendering: Grid vs List */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-2 text-slate-500">
          <Loader2 size={24} className="animate-spin text-indigo-600" />
          <p className="text-xs font-medium">Loading projects from database...</p>
        </div>
      ) : filteredProjects.length === 0 ? (
        <EmptyState
          title={searchQuery || activeTab !== 'All' ? 'No matching projects found' : 'No projects yet'}
          description={
            searchQuery || activeTab !== 'All'
              ? 'Try adjusting your filter or search keywords.'
              : 'Create your first project to start organizing tasks, roadmaps, and sprint cycles.'
          }
          action={
            canManage ? (
              <Button variant="primary" size="sm" onClick={() => setShowModal(true)}>
                Create First Project
              </Button>
            ) : null
          }
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredProjects.map((proj) => (
            <ProjectCard
              key={proj._id || proj.id}
              project={proj}
              onClick={() => navigate(`/projects/${proj._id || proj.id}`)}
            />
          ))}
        </div>
      ) : (
        <ProjectList projects={filteredProjects} />
      )}

      {/* Create Project Modal Dialog */}
      <CreateProject
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onCreate={handleCreateProject}
      />
    </div>
  );
}
