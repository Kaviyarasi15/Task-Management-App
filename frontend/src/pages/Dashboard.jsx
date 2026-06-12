import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus, Search, Filter, SortDesc, Loader2, ClipboardList,
  CheckCircle2, Clock, Circle, ListTodo, RefreshCw
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import TaskCard from '../components/TaskCard';
import TaskModal from '../components/TaskModal';
import StatsCard from '../components/StatsCard';
import Toast from '../components/Toast';
import api from '../utils/api';
import { useSocket } from '../context/SocketContext';

const Dashboard = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalLoading, setModalLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [toast, setToast] = useState(null);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [sortBy, setSortBy] = useState('dueDateAsc');

  const socket = useSocket();

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
  };

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      if (priorityFilter) params.priority = priorityFilter;
      if (sortBy) params.sortBy = sortBy;

      const res = await api.get('/api/tasks', { params });
      setTasks(res.data);
    } catch (err) {
      showToast('Failed to load tasks', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, priorityFilter, sortBy]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  // WebSocket real-time handlers
  useEffect(() => {
    if (!socket) return;

    socket.on('taskCreated', (task) => {
      setTasks((prev) => {
        if (prev.find(t => t._id === task._id)) return prev;
        return [task, ...prev];
      });
      showToast('New task created in real-time!', 'info');
    });

    socket.on('taskUpdated', (updatedTask) => {
      setTasks((prev) =>
        prev.map((t) => (t._id === updatedTask._id ? updatedTask : t))
      );
    });

    socket.on('taskDeleted', (taskId) => {
      setTasks((prev) => prev.filter((t) => t._id !== taskId));
      showToast('Task removed in real-time!', 'info');
    });

    return () => {
      socket.off('taskCreated');
      socket.off('taskUpdated');
      socket.off('taskDeleted');
    };
  }, [socket]);

  // Stats
  const stats = {
    total: tasks.length,
    completed: tasks.filter(t => t.status === 'Completed').length,
    pending: tasks.filter(t => t.status === 'Pending').length,
    inProgress: tasks.filter(t => t.status === 'In Progress').length
  };

  // Handle Save (Create or Update)
  const handleSave = async (formData) => {
    setModalLoading(true);
    try {
      if (editingTask) {
        const res = await api.put(`/api/tasks/${editingTask._id}`, formData);
        setTasks((prev) => prev.map(t => t._id === editingTask._id ? res.data : t));
        showToast('Task updated successfully!');
      } else {
        const res = await api.post('/api/tasks', formData);
        setTasks((prev) => [res.data, ...prev]);
        showToast('Task created successfully!');
      }
      setModalOpen(false);
      setEditingTask(null);
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to save task', 'error');
    } finally {
      setModalLoading(false);
    }
  };

  // Handle Delete
  const handleDelete = async (taskId) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await api.delete(`/api/tasks/${taskId}`);
      setTasks((prev) => prev.filter(t => t._id !== taskId));
      showToast('Task deleted successfully!');
    } catch (err) {
      showToast('Failed to delete task', 'error');
    }
  };

  // Handle Status Change (quick cycle)
  const handleStatusChange = async (taskId, newStatus) => {
    try {
      const res = await api.put(`/api/tasks/${taskId}`, { status: newStatus });
      setTasks((prev) => prev.map(t => t._id === taskId ? res.data : t));
      showToast(`Task moved to ${newStatus}`);
    } catch (err) {
      showToast('Failed to update status', 'error');
    }
  };

  // Open edit modal
  const handleEdit = (task) => {
    setEditingTask(task);
    setModalOpen(true);
  };

  // Open create modal
  const handleCreate = () => {
    setEditingTask(null);
    setModalOpen(true);
  };

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      <Sidebar />

      <main className="flex-1 min-w-0 p-4 lg:p-8">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8 pt-12 lg:pt-0">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Dashboard</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">Manage and track all your tasks</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchTasks}
              className="p-2.5 rounded-xl text-slate-500 dark:text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 border border-slate-200 dark:border-slate-700 transition-all"
              title="Refresh tasks"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              id="create-task-btn"
              onClick={handleCreate}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-600 hover:to-violet-700 shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">New Task</span>
              <span className="sm:hidden">New</span>
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatsCard
            title="Total Tasks"
            count={stats.total}
            icon={ListTodo}
            gradient="bg-gradient-to-br from-indigo-500 to-violet-600"
            textColor="text-slate-900 dark:text-white"
            bgColor="bg-white dark:bg-slate-800/60"
          />
          <StatsCard
            title="Completed"
            count={stats.completed}
            icon={CheckCircle2}
            gradient="bg-gradient-to-br from-emerald-500 to-teal-600"
            textColor="text-emerald-600 dark:text-emerald-400"
            bgColor="bg-white dark:bg-slate-800/60"
          />
          <StatsCard
            title="In Progress"
            count={stats.inProgress}
            icon={Clock}
            gradient="bg-gradient-to-br from-blue-500 to-cyan-600"
            textColor="text-blue-600 dark:text-blue-400"
            bgColor="bg-white dark:bg-slate-800/60"
          />
          <StatsCard
            title="Pending"
            count={stats.pending}
            icon={Circle}
            gradient="bg-gradient-to-br from-amber-500 to-orange-600"
            textColor="text-amber-600 dark:text-amber-400"
            bgColor="bg-white dark:bg-slate-800/60"
          />
        </div>

        {/* Search & Filters */}
        <div className="bg-white dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700/50 p-4 mb-6 flex flex-wrap gap-3 items-center">
          {/* Search */}
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              id="search-tasks"
              type="text"
              placeholder="Search tasks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700/50 text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:border-indigo-400 dark:focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all"
            />
          </div>

          {/* Status filter */}
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              id="filter-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="py-2 px-3 rounded-xl text-sm border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700/50 text-slate-700 dark:text-slate-300 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 transition-all cursor-pointer"
            >
              <option value="">All Status</option>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </select>
          </div>

          {/* Priority filter */}
          <select
            id="filter-priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="py-2 px-3 rounded-xl text-sm border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700/50 text-slate-700 dark:text-slate-300 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 transition-all cursor-pointer"
          >
            <option value="">All Priority</option>
            <option value="High">🔴 High</option>
            <option value="Medium">🟡 Medium</option>
            <option value="Low">🟢 Low</option>
          </select>

          {/* Sort */}
          <div className="flex items-center gap-2">
            <SortDesc className="w-4 h-4 text-slate-400" />
            <select
              id="sort-tasks"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="py-2 px-3 rounded-xl text-sm border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700/50 text-slate-700 dark:text-slate-300 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 transition-all cursor-pointer"
            >
              <option value="dueDateAsc">Due Date ↑</option>
              <option value="dueDateDesc">Due Date ↓</option>
              <option value="createdDateDesc">Newest First</option>
              <option value="createdDateAsc">Oldest First</option>
            </select>
          </div>
        </div>

        {/* Task Grid */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/30">
              <Loader2 className="w-6 h-6 text-white animate-spin" />
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">Loading your tasks...</p>
          </div>
        ) : tasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-700 flex items-center justify-center shadow-inner">
              <ClipboardList className="w-10 h-10 text-slate-400 dark:text-slate-500" />
            </div>
            <div className="text-center">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
                {search || statusFilter || priorityFilter ? 'No tasks found' : 'No tasks yet'}
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xs">
                {search || statusFilter || priorityFilter
                  ? 'Try adjusting your filters or search terms'
                  : 'Create your first task and start managing your work!'}
              </p>
            </div>
            {!search && !statusFilter && !priorityFilter && (
              <button
                onClick={handleCreate}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-600 hover:to-violet-700 shadow-lg shadow-indigo-500/25 transition-all mt-2"
              >
                <Plus className="w-4 h-4" />
                Create Your First Task
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {tasks.map((task) => (
              <TaskCard
                key={task._id}
                task={task}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onStatusChange={handleStatusChange}
              />
            ))}
          </div>
        )}
      </main>

      {/* Task Modal */}
      <TaskModal
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); setEditingTask(null); }}
        onSave={handleSave}
        task={editingTask}
        loading={modalLoading}
      />

      {/* Toast Notification */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
};

export default Dashboard;
