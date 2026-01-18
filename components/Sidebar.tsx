
import React from 'react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onLogout: () => void;
  schoolName: string;
  isOpen: boolean;
  onClose: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab, onLogout, schoolName, isOpen, onClose }) => {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: 'fa-tachometer-alt' },
    { id: 'students', label: 'Student Register', icon: 'fa-user-graduate' },
    { id: 'fees', label: 'Fee Register', icon: 'fa-file-invoice-dollar' },
    { id: 'statements', label: 'Fee Statements', icon: 'fa-file-alt' },
    { id: 'reminders', label: 'Fee Reminders', icon: 'fa-bell' },
    { id: 'settings', label: 'Settings', icon: 'fa-cog' },
  ];

  return (
    <div className={`
      no-print fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-white border-r border-slate-800 transition-transform duration-300 transform
      ${isOpen ? 'translate-x-0' : '-translate-x-full'}
      md:relative md:translate-x-0 md:flex md:flex-col md:h-screen md:sticky md:top-0 shrink-0
    `}>
      <div className="p-6 border-b border-slate-800 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center text-xl font-bold shadow-lg shadow-indigo-500/20">
            <i className="fas fa-graduation-cap"></i>
          </div>
          <div className="min-w-0">
            <h2 className="font-bold text-sm truncate max-w-[140px] text-white">{schoolName}</h2>
            <p className="text-[10px] text-slate-500 font-medium">Enterprise Management</p>
          </div>
        </div>
        <button onClick={onClose} className="md:hidden text-slate-400 hover:text-white p-2">
          <i className="fas fa-times"></i>
        </button>
      </div>
      
      <nav className="flex-1 mt-6 px-4 space-y-1 overflow-y-auto">
        {menuItems.map(item => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
              activeTab === item.id 
                ? 'bg-indigo-600 text-white shadow-md' 
                : 'text-slate-400 hover:bg-slate-800/80 hover:text-white'
            }`}
          >
            <i className={`fas ${item.icon} w-5 text-sm`}></i>
            {item.label}
          </button>
        ))}
      </nav>

      <div className="p-4 border-t border-slate-800 shrink-0">
        <button 
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-3 px-4 py-3 text-xs font-bold text-red-400 hover:bg-red-500/10 rounded-xl transition-all border border-slate-800 hover:border-red-500/30"
        >
          <i className="fas fa-sign-out-alt"></i>
          Logout
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
