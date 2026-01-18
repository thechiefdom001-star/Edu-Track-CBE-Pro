import React, { useState, useMemo } from 'react';
import { AppData, Student, Payment, FeeItem, Grade } from '../types';
import { GRADES } from '../constants';

interface FeeStatementsProps {
  data: AppData;
}

const FeeStatements: React.FC<FeeStatementsProps> = ({ data }) => {
  const [filterClass, setFilterClass] = useState<string>('all');
  const [filterTerm, setFilterTerm] = useState<string>('all');
  const [previewStudentId, setPreviewStudentId] = useState<string | null>(null);
  const [showBatchPreview, setShowBatchPreview] = useState(false);

  const filteredStudents = useMemo(() => {
    return data.students.filter(s => filterClass === 'all' || s.class === filterClass);
  }, [data.students, filterClass]);

  // Robust direct print call
  const handlePrint = () => {
    window.print();
  };

  const selectedPreviewStudent = useMemo(() => {
    return data.students.find(s => s.id === previewStudentId);
  }, [previewStudentId, data.students]);

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex flex-wrap items-center gap-4 w-full sm:w-auto">
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Grade Level</label>
            <select 
              className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm font-semibold focus:ring-2 focus:ring-indigo-500 transition-all outline-none cursor-pointer"
              value={filterClass}
              onChange={(e) => setFilterClass(e.target.value)}
            >
              <option value="all">All Grades</option>
              {GRADES.map(g => <option key={g.value} value={g.value}>{g.label}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Academic Term</label>
            <select 
              className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm font-semibold focus:ring-2 focus:ring-indigo-500 transition-all outline-none cursor-pointer"
              value={filterTerm}
              onChange={(e) => setFilterTerm(e.target.value)}
            >
              <option value="all">Full Academic Year</option>
              <option value="1">Term 1 (Incl. General)</option>
              <option value="2">Term 2 (Incl. General)</option>
              <option value="3">Term 3 (Incl. General)</option>
            </select>
          </div>
        </div>
        <button 
          type="button"
          onClick={() => { setShowBatchPreview(true); setPreviewStudentId(null); }}
          disabled={filteredStudents.length === 0}
          className="w-full sm:w-auto bg-indigo-600 text-white px-6 py-2.5 rounded-xl text-sm font-bold hover:bg-indigo-700 transition-all shadow-md disabled:opacity-50 flex items-center justify-center gap-2"
        >
          <i className="fas fa-print"></i> Batch Print Statements
        </button>
      </div>

      <div className="no-print grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 pb-10">
        {filteredStudents.length === 0 && (
          <div className="col-span-full bg-white p-12 rounded-2xl border-2 border-dashed border-slate-200 text-center text-slate-400">
            <p className="font-semibold text-sm italic">No students found for current filters.</p>
          </div>
        )}
        {filteredStudents.map((student) => {
          const totalPaid = data.payments.filter(p => p.studentId === student.id).reduce((s, p) => s + p.amount, 0);
          return (
            <div key={student.id} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between hover:border-indigo-300 transition-all group relative overflow-hidden">
              <div className="absolute top-0 right-0 p-3">
                 <span className="text-[8px] font-black text-slate-300 uppercase tracking-widest">#{student.id}</span>
              </div>
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-12 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-500 font-bold border border-indigo-100">
                  <i className="fas fa-user-graduate"></i>
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 leading-none">{student.firstName} {student.lastName}</h4>
                  <p className="text-[10px] text-slate-400 font-bold mt-1.5">{GRADES.find(g => g.value === student.class)?.label}</p>
                </div>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl mb-4 flex justify-between items-center border border-slate-100">
                 <span className="text-[10px] font-bold text-slate-400 uppercase">Total Paid</span>
                 <span className="text-sm font-black text-indigo-600">{data.settings.currency} {totalPaid.toLocaleString()}</span>
              </div>
              <button 
                type="button"
                onClick={() => { setPreviewStudentId(student.id); setShowBatchPreview(false); }}
                className="w-full py-2.5 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-black transition-all flex items-center justify-center gap-2 shadow-lg shadow-slate-200"
              >
                <i className="fas fa-eye"></i> View Statement
              </button>
            </div>
          );
        })}
      </div>

      {(previewStudentId || showBatchPreview) && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-10 bg-slate-900/80 backdrop-blur-md overflow-y-auto no-print">
           <div className="bg-white w-full max-w-4xl rounded-3xl shadow-2xl relative animate-in zoom-in duration-300 min-h-screen my-8">
              <div className="sticky top-0 z-[110] bg-white/90 backdrop-blur-md px-6 py-4 border-b border-slate-100 flex items-center justify-between rounded-t-3xl">
                 <div>
                   <h3 className="font-bold text-slate-900">Statement Preview</h3>
                   <p className="text-[10px] text-slate-500 font-medium">Verified Financial Instrument • Academic Year {data.settings.academicYear}</p>
                 </div>
                 <div className="flex items-center gap-3">
                    <button type="button" onClick={() => { setPreviewStudentId(null); setShowBatchPreview(false); }} className="px-5 py-2 text-sm font-bold text-slate-500 hover:bg-slate-50 rounded-xl transition-colors">Close Preview</button>
                    <button 
                      type="button"
                      onClick={handlePrint}
                      className="px-8 py-2.5 bg-indigo-600 text-white text-sm font-bold rounded-xl shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all flex items-center gap-2 active:scale-95 cursor-pointer"
                    >
                      <i className="fas fa-print"></i> Generate Document
                    </button>
                 </div>
              </div>
              <div className="p-8 md:p-12 space-y-16">
                 {showBatchPreview ? (
                   filteredStudents.map(s => (
                     <div key={s.id} className="page-break-container border-b-2 border-dashed border-slate-100 pb-16 last:border-0 last:pb-0">
                       <StatementCardBody student={s} data={data} term={filterTerm} />
                     </div>
                   ))
                 ) : (
                   selectedPreviewStudent && <StatementCardBody student={selectedPreviewStudent} data={data} term={filterTerm} />
                 )}
              </div>
           </div>
        </div>
      )}

      {/* Actual Hidden Print Layout - Used by window.print() */}
      <div className="print-only">
         {showBatchPreview ? (
            filteredStudents.map(student => (
               <div key={student.id} className="page-break">
                  <div className="p-10">
                    <StatementCardBody student={student} data={data} term={filterTerm} />
                  </div>
               </div>
            ))
         ) : (
            selectedPreviewStudent && (
               <div className="p-10">
                 <StatementCardBody student={selectedPreviewStudent} data={data} term={filterTerm} />
               </div>
            )
         )}
      </div>
    </div>
  );
};

const StatementCardBody: React.FC<{ student: Student; data: AppData; term: string }> = ({ student, data, term }) => {
  const assignedFeeItems = useMemo(() => {
    const allAssigned = student.assignedFees.map(id => data.feeItems.find(f => f.id === id)).filter(Boolean) as FeeItem[];
    if (term === 'all') return allAssigned;
    return allAssigned.filter(fi => fi.term === Number(term) || !fi.term);
  }, [student, data.feeItems, term]);

  const totalFees = assignedFeeItems.reduce((sum, item) => sum + item.amount, 0);
  
  const ledger = useMemo(() => {
    return data.payments
      .filter(p => p.studentId === student.id && assignedFeeItems.some(fi => fi.id === p.feeItemId))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [data.payments, student.id, assignedFeeItems]);

  const totalPaid = ledger.reduce((sum, p) => sum + p.amount, 0);
  const balance = totalFees - totalPaid;

  const className = GRADES.find(g => g.value === student.class)?.label || student.class;

  return (
    <div className="bg-white border-2 border-slate-100 rounded-3xl overflow-hidden print:border-4 print:border-slate-900 mx-auto max-w-[800px] shadow-sm">
      <div className="p-10 bg-slate-900 text-white flex justify-between items-center">
        <div className="flex items-center gap-6">
          <div className="w-20 h-20 bg-white rounded-2xl flex items-center justify-center overflow-hidden shrink-0 border-4 border-slate-800 shadow-xl">
            {data.settings.schoolLogo ? (
              <img src={data.settings.schoolLogo} alt="Logo" className="w-full h-full object-contain p-2" />
            ) : (
              <i className="fas fa-graduation-cap text-indigo-600 text-4xl"></i>
            )}
          </div>
          <div>
            <h3 className="text-2xl font-black leading-tight uppercase tracking-tight">{data.settings.schoolName}</h3>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em] mt-1">{data.settings.schoolAddress}</p>
          </div>
        </div>
        <div className="text-right">
          <h2 className="text-4xl font-black uppercase tracking-tighter text-indigo-400">Ledger</h2>
          <p className="text-[10px] text-slate-500 font-black mt-1 uppercase tracking-widest">{data.settings.academicYear} Statement</p>
        </div>
      </div>

      <div className="p-10 grid grid-cols-1 md:grid-cols-2 gap-12 bg-slate-50/50 border-b border-slate-100">
        <div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Student Information</p>
          <div className="space-y-1">
            <h4 className="text-2xl font-black text-slate-900">{student.firstName} {student.lastName}</h4>
            <p className="text-xs font-bold text-slate-500 uppercase">Admission Number: <span className="text-slate-900 font-mono">{student.id}</span></p>
            <p className="text-xs font-bold text-slate-500 uppercase">Class: <span className="text-slate-900">{className}</span></p>
          </div>
        </div>
        <div className="md:text-right">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Guardian Contact</p>
          <div className="space-y-1">
            <p className="text-lg font-bold text-slate-900">{student.parentName}</p>
            <p className="text-xs font-bold text-slate-500">{student.parentPhone}</p>
            <p className="text-xs font-bold text-slate-500 truncate max-w-[250px] md:ml-auto">{student.parentEmail || 'NO_EMAIL_RECORDED'}</p>
          </div>
        </div>
      </div>

      <div className="p-10 space-y-10">
        <div>
          <h4 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] mb-6 flex items-center gap-2">
            <i className="fas fa-file-invoice text-indigo-500"></i>
            Assigned Fees & Billable Charges
          </h4>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-100/50 border-y border-slate-200">
                <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-widest">Fee Description</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-widest text-right">Amount ({data.settings.currency})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {assignedFeeItems.map((item) => (
                <tr key={item.id}>
                  <td className="px-6 py-4">
                    <p className="text-xs font-bold text-slate-800">{item.name}</p>
                    {item.term && <span className="text-[9px] font-black text-indigo-500 bg-indigo-50 px-1.5 py-0.5 rounded uppercase mt-1 inline-block">Term {item.term}</span>}
                    {!item.term && <span className="text-[9px] font-black text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded uppercase mt-1 inline-block">General</span>}
                  </td>
                  <td className="px-6 py-4 text-right font-mono font-bold text-slate-900 text-sm">{item.amount.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div>
          <h4 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] mb-6 flex items-center gap-2">
            <i className="fas fa-history text-green-500"></i>
            Payment History & Credits
          </h4>
          {ledger.length > 0 ? (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-green-50/50 border-y border-green-100">
                  <th className="px-6 py-4 text-[10px] font-black text-green-600 uppercase tracking-widest">Date / Receipt</th>
                  <th className="px-6 py-4 text-[10px] font-black text-green-600 uppercase tracking-widest">Detail</th>
                  <th className="px-6 py-4 text-[10px] font-black text-green-600 uppercase tracking-widest text-right">Credit ({data.settings.currency})</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-green-50">
                {ledger.map((p) => {
                  const fee = data.feeItems.find(fi => fi.id === p.feeItemId);
                  return (
                    <tr key={p.id} className="text-xs">
                      <td className="px-6 py-4">
                        <p className="font-bold text-slate-800">{new Date(p.date).toLocaleDateString()}</p>
                        <p className="text-[9px] text-slate-400 font-mono uppercase mt-0.5">{p.receiptNo}</p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-semibold text-slate-700">{fee?.name || 'General Payment'}</p>
                        <p className="text-[9px] text-slate-400 uppercase mt-0.5">Via {p.method} {p.reference ? `(${p.reference})` : ''}</p>
                      </td>
                      <td className="px-6 py-4 text-right font-mono font-black text-green-600">{p.amount.toLocaleString()}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <div className="bg-slate-50 border border-slate-100 rounded-2xl p-8 text-center">
               <i className="fas fa-receipt text-slate-300 text-3xl mb-3 opacity-20"></i>
               <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">No verified payments recorded for selected period</p>
            </div>
          )}
        </div>
      </div>

      <div className="p-10 bg-slate-900 text-white flex flex-col md:flex-row justify-between items-center gap-8">
        <div className="grid grid-cols-2 gap-8 w-full md:w-auto">
          <div>
            <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Total Charges</p>
            <p className="text-xl font-mono font-bold">{data.settings.currency} {totalFees.toLocaleString()}</p>
          </div>
          <div>
            <p className="text-[9px] font-black text-green-500 uppercase tracking-widest mb-1">Total Credits</p>
            <p className="text-xl font-mono font-bold text-green-400">{data.settings.currency} {totalPaid.toLocaleString()}</p>
          </div>
        </div>
        <div className="text-center md:text-right bg-white/10 p-6 rounded-3xl border border-white/10 w-full md:w-auto">
          <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-1">Net Balance Due</p>
          <p className="text-4xl font-mono font-black tracking-tighter">
            {data.settings.currency} {balance.toLocaleString()}
          </p>
        </div>
      </div>
      
      <div className="p-8 text-center bg-white border-t border-slate-50">
        <p className="text-[9px] text-slate-300 font-black uppercase tracking-[0.4em]">Official Academic Account Statement • Generated: {new Date().toLocaleString()} • Edu-Track Pro Intelligence</p>
      </div>
    </div>
  );
};

export default FeeStatements;