
import React from 'react';
import { AppSettings } from '../types';

interface HeaderProps {
  activeTab: string;
  settings: AppSettings;
  onMenuToggle: () => void;
  onSearchChange: (val: string) => void;
  searchValue: string;
}

const Header: React.FC<HeaderProps> = ({ activeTab, settings, onMenuToggle, onSearchChange, searchValue }) => {
  const getTitle = () => {
    switch(activeTab) {
      case 'dashboard': return 'Dashboard';
      case 'students': return 'Student Register';
      case 'fees': return 'Fee Register';
      case 'statements': return 'Fee Statements';
      case 'reminders': return 'Fee Reminders';
      case 'settings': return 'System Settings';
      default: return 'Edu-Track Pro';
    }
  };

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });

  return (
    <header className="no-print bg-white border-b border-slate-200 px-4 md:px-8 py-4 flex items-center justify-between shadow-sm z-10 shrink-0">
      <div className="flex items-center gap-4">
        <button 
          onClick={onMenuToggle}
          className="md:hidden p-2 -ml-2 text-slate-500 hover:text-indigo-600 transition-colors"
        >
          <i className="fas fa-bars text-lg"></i>
        </button>
        <div className="hidden sm:block">
          <h1 className="text-xl font-bold text-slate-900 leading-none">{getTitle()}</h1>
          <p className="text-[10px] text-slate-400 mt-1 font-semibold">{today}</p>
        </div>
      </div>

      <div className="flex-1 max-w-lg mx-6">
        <div className="relative group">
          <span className="absolute inset-y-0 left-4 flex items-center text-slate-300">
            <i className="fas fa-search text-xs"></i>
          </span>
          <input 
            type="text" 
            placeholder="Search admission files..." 
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-11 pr-6 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all placeholder:text-slate-400"
          />
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 bg-green-50 rounded-lg border border-green-100">
          <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span>
          <span className="text-[10px] font-bold text-green-700">AY: {settings.academicYear}</span>
        </div>
        <button className="w-10 h-10 rounded-lg bg-slate-50 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 transition-all flex items-center justify-center border border-slate-200">
          <i className="fas fa-bell text-sm"></i>
        </button>
      </div>
    </header>
  );
};

export default Header;
