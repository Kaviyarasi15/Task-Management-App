import React from 'react';

const StatsCard = ({ title, count, icon: Icon, gradient, textColor, bgColor }) => {
  return (
    <div className={`relative overflow-hidden rounded-2xl p-6 ${bgColor} border border-white/10 dark:border-white/5 shadow-lg hover:shadow-xl transition-all duration-300 group hover:-translate-y-1`}>
      {/* Background gradient accent */}
      <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 ${gradient}`} />
      
      <div className="relative z-10 flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">{title}</p>
          <p className={`text-4xl font-bold ${textColor}`}>{count}</p>
        </div>
        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${gradient} shadow-lg`}>
          <Icon className="w-7 h-7 text-white" />
        </div>
      </div>

      {/* Subtle bottom bar */}
      <div className={`absolute bottom-0 left-0 right-0 h-1 ${gradient} opacity-60`} />
    </div>
  );
};

export default StatsCard;
