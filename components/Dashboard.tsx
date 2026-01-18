
import React, { useMemo, useState } from 'react';
import { AppData, Payment, FeeItem } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface DashboardProps {
  data: AppData;
}

const Dashboard: React.FC<DashboardProps> = ({ data }) => {
  const [filterTerm, setFilterTerm] = useState<string>('all');

  const stats = useMemo(() => {
    const totalStudents = data.students.length;
    
    // Filter payments by term if necessary
    const filteredPayments = filterTerm === 'all' 
      ? data.payments 
      : data.payments.filter(p => {
          const fee = data.feeItems.find(fi => fi.id === p.feeItemId);
          return fee?.term === Number(filterTerm);
        });

    const totalCollected = filteredPayments.reduce((sum, p) => sum + p.amount, 0);
    
    let totalArrears = 0;
    let studentsWithArrears = 0;

    data.students.forEach(student => {
      const relevantFees = student.assignedFees
        .map(fid => data.feeItems.find(fi => fi.id === fid))
        .filter(Boolean) as FeeItem[];

      const filteredFeeItems = filterTerm === 'all'
        ? relevantFees
        : relevantFees.filter(fi => fi.term === Number(filterTerm));

      const studentTotalFees = filteredFeeItems.reduce((sum, fee) => sum + fee.amount, 0);
      
      const studentPaid = data.payments
        .filter(p => p.studentId === student.id && (filterTerm === 'all' || filteredFeeItems.some(fi => fi.id === p.feeItemId)))
        .reduce((sum, p) => sum + p.amount, 0);
      
      const balance = studentTotalFees - studentPaid;
      if (balance > 0) {
        totalArrears += balance;
        studentsWithArrears++;
      }
    });

    return { totalStudents, totalCollected, totalArrears, studentsWithArrears, filteredPayments };
  }, [data, filterTerm]);

  const chartData = useMemo(() => {
    const categories: Record<string, number> = {};
    stats.filteredPayments.forEach(p => {
      const item = data.feeItems.find(fi => fi.id === p.feeItemId);
      const cat = item?.category || 'Other';
      categories[cat] = (categories[cat] || 0) + p.amount;
    });
    return Object.entries(categories).map(([name, value]) => ({ name, value }));
  }, [data, stats.filteredPayments]);

  const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">System Overview</h2>
          <p className="text-xs text-slate-500 font-medium">Real-time financial status for {data.settings.schoolName}</p>
        </div>
        <div className="flex items-center gap-2 bg-white p-1.5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Analysis Period:</span>
          <select 
            value={filterTerm}
            onChange={(e) => setFilterTerm(e.target.value)}
            className="text-xs font-bold text-indigo-600 bg-indigo-50 px-3 py-1.5 rounded-lg border-none focus:ring-0 cursor-pointer"
          >
            <option value="all">Full Academic Year</option>
            <option value="1">Term 1 Only</option>
            <option value="2">Term 2 Only</option>
            <option value="3">Term 3 Only</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon="fa-user-graduate" color="bg-blue-100 text-blue-600" label="Students" value={stats.totalStudents} />
        <StatCard icon="fa-hand-holding-dollar" color="bg-green-100 text-green-600" label="Fees Collected" value={`${data.settings.currency} ${stats.totalCollected.toLocaleString()}`} />
        <StatCard icon="fa-triangle-exclamation" color="bg-amber-100 text-amber-600" label="Arrears Count" value={stats.studentsWithArrears} />
        <StatCard icon="fa-receipt" color="bg-red-100 text-red-600" label="Total Arrears" value={`${data.settings.currency} ${stats.totalArrears.toLocaleString()}`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-slate-800">Collection by Category</h3>
            <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest bg-indigo-50 px-2 py-1 rounded">
              {filterTerm === 'all' ? 'All Terms' : `Term ${filterTerm}`}
            </span>
          </div>
          <div className="h-64">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `${v/1000}k`} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    cursor={{ fill: '#f8fafc' }}
                  />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]} barSize={40}>
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 italic">
                <i className="fas fa-chart-bar text-4xl mb-2 opacity-20"></i>
                <p>No collection data for this period</p>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-800">Recent Transactions</h3>
            <span className="text-[9px] font-bold text-slate-400 uppercase">{data.settings.academicYear}</span>
          </div>
          <div className="flex-1 overflow-y-auto space-y-4 pr-1">
            {stats.filteredPayments.length === 0 && <p className="text-slate-400 text-sm italic text-center py-8">No payments recorded for this period</p>}
            {[...stats.filteredPayments].reverse().slice(0, 10).map(payment => {
              const student = data.students.find(s => s.id === payment.studentId);
              const fee = data.feeItems.find(f => f.id === payment.feeItemId);
              return (
                <div key={payment.id} className="flex items-center justify-between border-b border-slate-50 pb-3 last:border-0">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{student?.firstName} {student?.lastName}</p>
                    <p className="text-[10px] text-slate-500 truncate">
                      {fee?.name} {fee?.term ? `(T${fee.term})` : ''} • {new Date(payment.date).toLocaleDateString()}
                    </p>
                  </div>
                  <p className="text-sm font-bold text-green-600 shrink-0">+{data.settings.currency} {payment.amount.toLocaleString()}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

const StatCard: React.FC<{ icon: string; color: string; label: string; value: string | number }> = ({ icon, color, label, value }) => (
  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
    <div className={`w-12 h-12 rounded-lg flex items-center justify-center text-xl ${color}`}>
      <i className={`fas ${icon}`}></i>
    </div>
    <div>
      <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">{label}</p>
      <p className="text-xl font-bold text-slate-900">{value}</p>
    </div>
  </div>
);

export default Dashboard;
