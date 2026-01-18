import React, { useState, useEffect, useMemo } from 'react';
import { AppData, Student, Payment, FeeItem, Grade } from './types';
import { DEFAULT_FEE_ITEMS, DEFAULT_SETTINGS } from './constants';
import Dashboard from './components/Dashboard';
import StudentRegister from './components/StudentRegister';
import FeeRegister from './components/FeeRegister';
import FeeStatements from './components/FeeStatements';
import FeeReminders from './components/FeeReminders';
import Settings from './components/Settings';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Login from './components/Login';

const STORAGE_KEY = 'edutrack_pro_data_v1';

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem('edutrack_auth') === 'true';
  });
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [globalSearch, setGlobalSearch] = useState<string>('');
  
  const [data, setData] = useState<AppData>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse saved data", e);
      }
    }
    return {
      students: [],
      payments: [],
      feeItems: DEFAULT_FEE_ITEMS,
      settings: DEFAULT_SETTINGS,
    };
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data]);

  const handleLogout = () => {
    setIsAuthenticated(false);
    localStorage.removeItem('edutrack_auth');
  };

  const handleLogin = () => {
    setIsAuthenticated(true);
    localStorage.setItem('edutrack_auth', 'true');
  };

  const updateData = (newData: Partial<AppData>) => {
    setData(prev => ({ ...prev, ...newData }));
  };

  const handleAddPayments = (newPayments: Payment[]) => {
    setData(prev => ({
      ...prev,
      payments: [...prev.payments, ...newPayments]
    }));
  };

  const filteredStudents = useMemo(() => {
    if (!globalSearch) return data.students;
    const q = globalSearch.toLowerCase();
    return data.students.filter(s => 
      s.firstName.toLowerCase().includes(q) || 
      s.lastName.toLowerCase().includes(q) || 
      s.id.toLowerCase().includes(q)
    );
  }, [data.students, globalSearch]);

  if (!isAuthenticated) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-50 antialiased">
      {/* Mobile Sidebar Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[40] md:hidden no-print"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}
      
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={(tab) => {
          setActiveTab(tab);
          setIsMobileMenuOpen(false);
        }} 
        onLogout={handleLogout} 
        schoolName={data.settings.schoolName}
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden relative">
        <Header 
          activeTab={activeTab} 
          settings={data.settings} 
          onMenuToggle={() => setIsMobileMenuOpen(true)}
          onSearchChange={setGlobalSearch}
          searchValue={globalSearch}
        />
        
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-10 relative">
          <div className="max-w-7xl mx-auto pb-20">
            {globalSearch && (
              <div className="mb-8 no-print bg-indigo-600 p-6 rounded-2xl shadow-xl shadow-indigo-500/20 text-white flex items-center justify-between animate-in slide-in-from-top-4">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                    <i className="fas fa-search text-sm"></i>
                  </div>
                  <div>
                    <h3 className="font-bold text-lg">Global Search Results</h3>
                    <p className="text-xs text-indigo-100 font-medium mt-1">Found {filteredStudents.length} entries matching "{globalSearch}"</p>
                  </div>
                </div>
                <button 
                  type="button"
                  onClick={() => setGlobalSearch('')}
                  className="px-6 py-2.5 bg-white text-indigo-600 text-xs font-bold rounded-xl hover:bg-indigo-50 transition-all shadow-lg"
                >
                  Clear Search
                </button>
              </div>
            )}

            {activeTab === 'dashboard' && <Dashboard data={data} />}
            
            {activeTab === 'students' && (
              <StudentRegister 
                students={filteredStudents} 
                feeItems={data.feeItems}
                payments={data.payments}
                settings={data.settings}
                onUpdate={(students) => updateData({ students })} 
              />
            )}
            
            {activeTab === 'fees' && (
              <FeeRegister 
                data={{...data, students: globalSearch ? filteredStudents : data.students}} 
                onAddPayments={handleAddPayments} 
              />
            )}

            {activeTab === 'statements' && (
              <FeeStatements
                data={{...data, students: globalSearch ? filteredStudents : data.students}}
              />
            )}
            
            {activeTab === 'reminders' && (
              <FeeReminders 
                data={data} 
              />
            )}
            
            {activeTab === 'settings' && (
              <Settings 
                data={data} 
                onUpdate={(settings, feeItems) => updateData({ settings, feeItems })} 
                onFullDataUpdate={(fullData) => setData(fullData)}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default App;