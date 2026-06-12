import React from 'react';
import { Calendar, Edit3, Trash2, Clock, CheckCircle2, AlertCircle, Circle } from 'lucide-react';

const priorityConfig = {
  High: {
    badge: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300 border border-rose-200 dark:border-rose-800',
    dot: 'bg-rose-500'
  },
  Medium: {
    badge: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300 border border-amber-200 dark:border-amber-800',
    dot: 'bg-amber-500'
  },
  Low: {
    badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800',
    dot: 'bg-emerald-500'
  }
};

const statusConfig = {
  'Pending': {
    badge: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700',
    icon: <Circle className="w-3.5 h-3.5" />
  },
  'In Progress': {
    badge: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800',
    icon: <Clock className="w-3.5 h-3.5" />
  },
  'Completed': {
    badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800',
    icon: <CheckCircle2 className="w-3.5 h-3.5" />
  }
};

const TaskCard = ({ task, onEdit, onDelete, onStatusChange }) => {
  const priority = priorityConfig[task.priority] || priorityConfig.Medium;
  const status = statusConfig[task.status] || statusConfig['Pending'];

  const formatDate = (dateStr) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const isOverdue = () => {
    const now = new Date();
    const due = new Date(task.dueDate);
    return due < now && task.status !== 'Completed';
  };

  const dueDateColor = isOverdue()
    ? 'text-rose-500 dark:text-rose-400'
    : 'text-slate-500 dark:text-slate-400';

  const getNextStatus = () => {
    if (task.status === 'Pending') return 'In Progress';
    if (task.status === 'In Progress') return 'Completed';
    return 'Pending';
  };

  return (
    <div className="group relative bg-white dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700/50 p-5 shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-0.5 overflow-hidden">
      {/* Priority indicator stripe */}
      <div className={`absolute left-0 top-0 bottom-0 w-1 ${priority.dot} rounded-l-2xl`} />

      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate leading-tight">
            {task.title}
          </h3>
          {task.description && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
              {task.description}
            </p>
          )}
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex-shrink-0">
          <button
            onClick={() => onEdit(task)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:text-indigo-400 dark:hover:bg-indigo-950/50 transition-all"
            title="Edit task"
          >
            <Edit3 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onDelete(task._id)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:text-rose-400 dark:hover:bg-rose-950/50 transition-all"
            title="Delete task"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Badges */}
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${priority.badge}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${priority.dot}`} />
          {task.priority}
        </span>
        <button
          onClick={() => onStatusChange(task._id, getNextStatus())}
          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium cursor-pointer hover:opacity-80 transition-opacity ${status.badge}`}
          title={`Click to set to ${getNextStatus()}`}
        >
          {status.icon}
          {task.status}
        </button>
      </div>

      {/* Due date */}
      <div className={`flex items-center gap-1.5 text-xs ${dueDateColor}`}>
        {isOverdue() ? (
          <AlertCircle className="w-3.5 h-3.5" />
        ) : (
          <Calendar className="w-3.5 h-3.5" />
        )}
        <span className="font-medium">
          {isOverdue() ? 'Overdue: ' : 'Due: '}
          {formatDate(task.dueDate)}
        </span>
      </div>
    </div>
  );
};

export default TaskCard;
