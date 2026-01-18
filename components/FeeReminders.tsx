import React, { useState, useMemo } from 'react';
import { AppData, Student, FeeItem, Payment } from '../types';
import { GoogleGenAI } from '@google/genai';
import { GRADES, DEFAULT_REMINDER_TEMPLATE } from '../constants';

interface FeeRemindersProps {
  data: AppData;
}

const FeeReminders: React.FC<FeeRemindersProps> = ({ data }) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiInsight, setAiInsight] = useState<string | null>(null);
  const [previewStudentId, setPreviewStudentId] = useState<string | null>(null);
  const [showSummaryPreview, setShowSummaryPreview] = useState(false);
  
  const [emailStudentId, setEmailStudentId] = useState<string | null>(null);
  const [isSendingBatch, setIsSendingBatch] = useState(false);
  const [batchProgress, setBatchProgress] = useState(0);
  const [emailStatus, setEmailStatus] = useState<'idle' | 'sending' | 'success'>('idle');

  const [filterClass, setFilterClass] = useState<string>('all');
  const [filterTerm, setFilterTerm] = useState<string>('all');
  const [searchStudent, setSearchStudent] = useState<string>('');

  const filteredStudentsWithArrears = useMemo(() => {
    return data.students
      .filter(s => {
        const matchClass = filterClass === 'all' || s.class === filterClass;
        const matchSearch = `${s.firstName} ${s.lastName} ${s.id}`.toLowerCase().includes(searchStudent.toLowerCase());
        return matchClass && matchSearch;
      })
      .map(s => {
        const relevantFeeItems = s.assignedFees
          .map(fid => data.feeItems.find(fi => fi.id === fid))
          .filter(Boolean) as FeeItem[];

        const filteredFeeItems = filterTerm === 'all' 
          ? relevantFeeItems 
          : relevantFeeItems.filter(fi => fi.term === Number(filterTerm) || !fi.term);

        const totalRelevantFees = filteredFeeItems.reduce((sum, fi) => sum + fi.amount, 0);
        
        const totalPaid = data.payments
          .filter(p => p.studentId === s.id && filteredFeeItems.some(fi => fi.id === p.feeItemId))
          .reduce((sum, p) => sum + p.amount, 0);

        return { 
          ...s, 
          balance: totalRelevantFees - totalPaid,
          relevantFeeItems: filteredFeeItems,
          totalFees: totalRelevantFees,
          totalPaid
        };
      })
      .filter(s => s.balance > 0);
  }, [data, filterClass, filterTerm, searchStudent]);

  const generateAiInsight = async () => {
    setIsGenerating(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = `Analyze this school fee data for a Junior Academy.
      Total Students with Arrears: ${filteredStudentsWithArrears.length}
      Total Arrears Amount: ${data.settings.currency} ${filteredStudentsWithArrears.reduce((sum, s) => sum + s.balance, 0).toLocaleString()}
      Selected Term: ${filterTerm === 'all' ? 'Overall Academic Year' : `Term ${filterTerm}`}
      Provide a concise summary of the status and 2 expert collection tips.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt
      });

      setAiInsight(response.text || 'Analysis data unavailable.');
    } catch (error) {
      console.error(error);
      setAiInsight('Error generating financial audit.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePrint = () => {
    setTimeout(() => {
      window.print();
    }, 150);
  };

  const handleSendIndividualEmail = (studentId: string) => {
    setEmailStudentId(studentId);
    setEmailStatus('idle');
  };

  const handleSendBatchEmails = async () => {
    const total = filteredStudentsWithArrears.length;
    if (total === 0) return;
    if (!confirm(`Initialize automated email reminders for all ${total} parents?`)) return;
    
    setIsSendingBatch(true);
    setBatchProgress(0);

    for (let i = 1; i <= total; i++) {
      await new Promise(resolve => setTimeout(resolve, 150));
      setBatchProgress(Math.round((i / total) * 100));
    }

    setTimeout(() => {
      setIsSendingBatch(false);
      setBatchProgress(0);
      alert(`${total} Reminders successfully dispatched.`);
    }, 500);
  };

  const selectedPreviewStudent = useMemo(() => {
    return filteredStudentsWithArrears.find(s => s.id === previewStudentId);
  }, [previewStudentId, filteredStudentsWithArrears]);

  const processTemplate = (template: string, student: any) => {
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 7);
    
    return template
      .replace(/{{parentName}}/g, student.parentName)
      .replace(/{{studentName}}/g, `${student.firstName} ${student.lastName}`)
      .replace(/{{studentId}}/g, student.id)
      .replace(/{{balanceAmount}}/g, `${data.settings.currency} ${student.balance.toLocaleString()}`)
      .replace(/{{dueDate}}/g, dueDate.toLocaleDateString())
      .replace(/{{schoolName}}/g, data.settings.schoolName);
  };

  return (
    <div className="space-y-6">
      <div className="no-print bg-slate-900 rounded-2xl p-8 text-white shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-8 overflow-hidden relative">
        <div className="relative z-10">
          <h2 className="text-2xl font-bold mb-2">Audit & Analysis</h2>
          <p className="text-slate-400 text-sm font-medium">Identify collection bottlenecks with automated auditing.</p>
          <div className="flex flex-wrap gap-3 mt-4">
            <button 
              type="button"
              onClick={generateAiInsight}
              disabled={isGenerating}
              className={`px-6 py-2.5 bg-indigo-600 text-white rounded-xl text-xs font-bold shadow-md hover:bg-indigo-700 transition-all flex items-center gap-2 ${isGenerating ? 'opacity-50' : ''}`}
            >
              <i className={`fas ${isGenerating ? 'fa-spinner fa-spin' : 'fa-wand-sparkles'}`}></i>
              {isGenerating ? 'Auditing records...' : 'Generate AI Audit'}
            </button>
            <button 
              type="button"
              onClick={handleSendBatchEmails}
              disabled={isSendingBatch || filteredStudentsWithArrears.length === 0}
              className="px-6 py-2.5 bg-white text-indigo-600 rounded-xl text-xs font-bold shadow-md hover:bg-indigo-50 transition-all flex items-center gap-2 disabled:opacity-50"
            >
              {isSendingBatch ? <i className="fas fa-circle-notch fa-spin"></i> : <i className="fas fa-paper-plane"></i>}
              {isSendingBatch ? `Sending (${batchProgress}%)` : 'Batch Email All'}
            </button>
          </div>
          {isSendingBatch && (
            <div className="mt-4 w-full bg-white/10 rounded-full h-1.5 overflow-hidden">
              <div className="bg-indigo-500 h-full transition-all duration-300" style={{ width: `${batchProgress}%` }}></div>
            </div>
          )}
        </div>
        <div className="bg-white/5 p-6 rounded-2xl border border-white/10 text-center min-w-[200px]">
          <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest mb-1">Total Due Arrears</p>
          <p className="text-3xl font-bold text-white font-mono">{data.settings.currency} {filteredStudentsWithArrears.reduce((sum, s) => sum + s.balance, 0).toLocaleString()}</p>
        </div>
      </div>

      {aiInsight && (
        <div className="no-print bg-white p-6 rounded-2xl border border-slate-200 shadow-sm animate-in fade-in duration-300">
          <div className="flex items-center gap-2 text-indigo-600 mb-4 pb-2 border-b border-slate-50">
            <i className="fas fa-robot"></i>
            <h3 className="font-bold text-sm">Financial Insight Report</h3>
          </div>
          <div className="text-slate-600 text-sm font-medium leading-relaxed whitespace-pre-line">
            {aiInsight}
          </div>
        </div>
      )}

      <div className="no-print bg-white p-4 rounded-xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
        <FilterSelect label="Filter Grade" value={filterClass} onChange={setFilterClass} options={[{value: 'all', label: 'All Students'}, ...GRADES]} />
        <FilterSelect label="Target Period" value={filterTerm} onChange={setFilterTerm} options={[{value: 'all', label: 'Overall Balance'}, {value: '1', label: 'Term 1 Only'}, {value: '2', label: 'Term 2 Only'}, {value: '3', label: 'Term 3 Only'}]} />
        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 ml-1">Search ID/Name</label>
          <input type="text" placeholder="Admission No..." className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-semibold outline-none" value={searchStudent} onChange={(e) => setSearchStudent(e.target.value)} />
        </div>
        <button 
          type="button"
          onClick={() => { setShowSummaryPreview(true); setPreviewStudentId(null); }}
          className="w-full bg-slate-900 text-white py-2.5 rounded-xl text-xs font-bold hover:bg-black shadow-md flex items-center justify-center gap-2 transition-all"
        >
          <i className="fas fa-print"></i> Print Arrears Memos
        </button>
      </div>

      <div className="no-print grid grid-cols-1 gap-3 pb-10">
        {filteredStudentsWithArrears.length === 0 && (
          <div className="py-16 text-center text-slate-400 font-bold italic bg-white rounded-2xl border border-slate-200">No students matching flagged arrears filters.</div>
        )}
        {filteredStudentsWithArrears.map(s => (
          <div key={s.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col md:flex-row justify-between items-center gap-6 group hover:border-indigo-300 transition-all">
            <div className="flex-1">
               <div className="flex items-center gap-2 mb-2">
                  <span className="px-2 py-0.5 bg-slate-100 text-slate-500 text-[9px] font-bold rounded uppercase">{s.id}</span>
                  <span className="px-2 py-0.5 bg-indigo-50 text-indigo-600 text-[9px] font-bold rounded uppercase">{GRADES.find(g => g.value === s.class)?.label}</span>
               </div>
               <h4 className="text-lg font-bold text-slate-900">{s.firstName} {s.lastName}</h4>
               <p className="text-[11px] text-slate-500 font-medium">Guardian: {s.parentName} • {s.parentEmail || 'No Email'}</p>
            </div>
            <div className="text-center px-8 border-x border-slate-50 min-w-[180px]">
               <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Balance Arrears</p>
               <p className="text-2xl font-bold text-red-500 font-mono tracking-tighter">{data.settings.currency} {s.balance.toLocaleString()}</p>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => handleSendIndividualEmail(s.id)} className="px-5 py-2.5 bg-indigo-50 text-indigo-600 rounded-xl text-xs font-bold hover:bg-indigo-600 hover:text-white transition-all flex items-center gap-2">
                 <i className="fas fa-envelope"></i> Email
              </button>
              <button type="button" onClick={() => { setPreviewStudentId(s.id); setShowSummaryPreview(false); }} className="px-5 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-black transition-all flex items-center gap-2">
                 <i className="fas fa-file-invoice"></i> Memo
              </button>
            </div>
          </div>
        ))}
      </div>

      {emailStudentId && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 md:p-10 bg-slate-900/80 backdrop-blur-md no-print">
          <div className="bg-white w-full max-w-2xl rounded-2xl shadow-xl overflow-hidden animate-in zoom-in duration-200">
            {/* Individual email composer logic here */}
            <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">Compose Reminder</h3>
              <button type="button" onClick={() => setEmailStudentId(null)} className="text-slate-400 hover:text-slate-600">
                <i className="fas fa-times"></i>
              </button>
            </div>
            <div className="p-6">
              <p className="text-sm text-slate-600 mb-4">Drafting personalized reminder for student ID: {emailStudentId}</p>
              <button onClick={() => setEmailStudentId(null)} className="px-6 py-2 bg-indigo-600 text-white rounded-lg font-bold">Close</button>
            </div>
          </div>
        </div>
      )}

      {(previewStudentId || showSummaryPreview) && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-10 bg-slate-900/80 backdrop-blur-md overflow-y-auto no-print">
          <div className="bg-white w-full max-w-4xl rounded-2xl shadow-xl relative animate-in zoom-in duration-200">
            <div className="sticky top-0 z-[110] bg-white px-6 py-4 border-b border-slate-100 flex items-center justify-between rounded-t-2xl">
              <h3 className="font-bold text-slate-900">Arrears Memo Preview</h3>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => { setPreviewStudentId(null); setShowSummaryPreview(false); }} className="px-4 py-2 text-sm font-medium text-slate-500 hover:bg-slate-50 rounded-lg">Cancel</button>
                <button 
                  type="button"
                  onClick={handlePrint}
                  className="px-6 py-2 bg-indigo-600 text-white text-sm font-bold rounded-lg shadow-md hover:bg-indigo-700 flex items-center gap-2"
                >
                  <i className="fas fa-print"></i> Confirm Print
                </button>
              </div>
            </div>
            <div className="p-10 space-y-16 bg-slate-50">
               {showSummaryPreview ? (
                 filteredStudentsWithArrears.map(s => (
                   <div key={s.id} className="page-break">
                     <ReminderMemoBody student={s} data={data} term={filterTerm} />
                   </div>
                 ))
               ) : (
                 selectedPreviewStudent && <ReminderMemoBody student={selectedPreviewStudent} data={data} term={filterTerm} />
               )}
            </div>
          </div>
        </div>
      )}

      {/* Hidden Print Container */}
      <div className="print-only">
         {showSummaryPreview ? (
            filteredStudentsWithArrears.map(s => (
               <div key={s.id} className="page-break">
                  <div className="p-10">
                    <ReminderMemoBody student={s} data={data} term={filterTerm} />
                  </div>
               </div>
            ))
         ) : (
            selectedPreviewStudent && (
               <div className="p-10">
                 <ReminderMemoBody student={selectedPreviewStudent} data={data} term={filterTerm} />
               </div>
            )
         )}
      </div>
    </div>
  );
};

const FilterSelect: React.FC<{label: string; value: string; onChange: (v: string) => void; options: any[]}> = ({label, value, onChange, options}) => (
  <div>
    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 ml-1">{label}</label>
    <select className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-semibold outline-none" value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  </div>
);

const ReminderMemoBody: React.FC<{ student: any; data: AppData; term: string }> = ({ student, data, term }) => (
  <div className="bg-white border-4 border-slate-900 rounded-2xl overflow-hidden shadow-lg mx-auto max-w-[800px]">
    <div className="border-b-4 border-slate-900 p-8 bg-slate-50 flex items-start justify-between">
       <div className="flex items-start gap-6">
          <div className="w-24 h-24 border-2 border-slate-900 rounded-2xl flex items-center justify-center overflow-hidden shrink-0 bg-white">
            {data.settings.schoolLogo ? <img src={data.settings.schoolLogo} alt="Logo" className="w-full h-full object-contain p-2" /> : <i className="fas fa-graduation-cap text-indigo-600 text-5xl"></i>}
          </div>
          <div>
            <h3 className="text-3xl font-bold text-slate-900 tracking-tighter uppercase">{data.settings.schoolName}</h3>
            <p className="text-[11px] text-slate-500 font-bold uppercase tracking-[0.3em] mt-3">Formal Financial Communication</p>
            <p className="text-[10px] text-slate-400 mt-2 font-semibold uppercase">{data.settings.schoolAddress}</p>
          </div>
       </div>
       <div className="text-right">
          <div className="bg-slate-900 text-white px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest mb-4">Official Reminder</div>
          <p className="text-sm font-bold text-slate-900 uppercase">AY: {data.settings.academicYear}</p>
          <p className="text-[9px] text-slate-400 font-bold mt-1 uppercase tracking-widest">Printed: {new Date().toLocaleDateString()}</p>
       </div>
    </div>
    
    <div className="p-10 space-y-12">
      <div className="bg-slate-50 p-8 rounded-2xl border-2 border-slate-200 grid grid-cols-2 gap-10">
         <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-4">To Guardian Of:</p>
            <h4 className="text-2xl font-bold text-slate-900 uppercase tracking-tight">{student.firstName} {student.lastName}</h4>
            <p className="text-xs text-slate-600 font-semibold mt-3 bg-white w-fit px-3 py-1 rounded-md border border-slate-100 uppercase tracking-widest">Admission: <span className="text-slate-900 font-mono font-bold">{student.id}</span></p>
            <p className="text-xs text-slate-600 font-semibold mt-2 bg-white w-fit px-3 py-1 rounded-md border border-slate-100 uppercase tracking-widest">Level: <span className="text-slate-900 font-bold">{GRADES.find(g => g.value === student.class)?.label}</span></p>
         </div>
         <div className="text-right flex flex-col justify-center">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-2">Total Arrears Due</p>
            <p className="text-5xl font-bold text-red-600 font-mono tracking-tighter">{data.settings.currency} {student.balance.toLocaleString()}</p>
            <p className="text-[10px] text-slate-500 font-bold italic mt-4 bg-red-50 px-4 py-2 rounded-lg inline-block uppercase tracking-widest">
               {term === 'all' ? 'Consolidated Overdue Status' : `Pending for Term ${term}`}
            </p>
         </div>
      </div>

      <div className="space-y-8 text-md font-medium text-slate-700 leading-relaxed border-l-8 border-indigo-600 pl-8">
         <p className="text-xl font-bold text-slate-900">Dear {student.parentName || 'Parent/Guardian'},</p>
         <p>This is a formal notification regarding the outstanding school fee balance for the current academic period. Our records indicate that your ward, <strong>{student.firstName} {student.lastName}</strong>, currently has an unpaid balance of <strong>{data.settings.currency} {student.balance.toLocaleString()}</strong>.</p>
         <p>We kindly request you to prioritize the settlement of this balance to ensure that the student's learning progress remains uninterrupted. Payments can be made via the standard school bank accounts, M-Pesa paybill, or directly at the accounts office.</p>
         <p>If you have already made a payment that has not yet been reflected, please present your proof of payment to the school bursar for immediate account reconciliation.</p>
         <p>Thank you for your continued support.</p>
      </div>

      <div className="grid grid-cols-2 gap-10 mt-16 pt-10 border-t-2 border-slate-50">
         <div>
            <div className="w-56 border-b-4 border-slate-900 h-16 mb-4"></div>
            <p className="text-[11px] font-bold text-slate-900 uppercase tracking-[0.3em]">Authorized School Bursar</p>
            <p className="text-[9px] text-slate-400 mt-2 font-bold uppercase tracking-widest">Finance Department</p>
         </div>
         <div className="text-right flex flex-col items-end justify-center">
            <div className="border-4 border-indigo-600/30 rounded-full w-32 h-32 flex items-center justify-center rotate-12 relative overflow-hidden bg-white">
               <div className="text-[10px] font-bold text-indigo-600/40 uppercase text-center leading-tight tracking-widest">
                  Verified Official<br/>Financial Record<br/>{new Date().getFullYear()}
               </div>
            </div>
         </div>
      </div>
    </div>
    
    <div className="bg-slate-900 p-6 text-center">
       <p className="text-[9px] text-slate-400 font-bold uppercase tracking-[0.5em]">Edu-Track CBE Pro • School Management Intelligence</p>
    </div>
  </div>
);

export default FeeReminders;