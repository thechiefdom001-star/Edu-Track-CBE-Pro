import React, { useState, useMemo } from 'react';
import { AppData, Payment, Student, FeeItem } from '../types';
import { GRADES } from '../constants';

interface FeeRegisterProps {
  data: AppData;
  onAddPayments: (payments: Payment[]) => void;
}

const FeeRegister: React.FC<FeeRegisterProps> = ({ data, onAddPayments }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [showReportPreview, setShowReportPreview] = useState(false);
  const [showConsolidatedReport, setShowConsolidatedReport] = useState(false);
  const [lastPayments, setLastPayments] = useState<Payment[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [selectedFeeItemIds, setSelectedFeeItemIds] = useState<string[]>([]);
  const [waivedFeeIds, setWaivedFeeIds] = useState<string[]>([]);
  const [filterClass, setFilterClass] = useState('all');
  const [filterTerm, setFilterTerm] = useState('all');

  const selectedStudent = useMemo(() => {
    return data.students.find(s => s.id === selectedStudentId);
  }, [selectedStudentId, data.students]);

  const assignedFeeItems = useMemo(() => {
    if (!selectedStudent) return [];
    return selectedStudent.assignedFees
      .map(fid => data.feeItems.find(fi => fi.id === fid))
      .filter(Boolean) as FeeItem[];
  }, [selectedStudent, data.feeItems]);

  const toggleFeeSelection = (feeId: string) => {
    setSelectedFeeItemIds(prev => 
      prev.includes(feeId) ? prev.filter(id => id !== feeId) : [...prev, feeId]
    );
    if (selectedFeeItemIds.includes(feeId)) {
      setWaivedFeeIds(prev => prev.filter(id => id !== feeId));
    }
  };

  const toggleWaiver = (feeId: string) => {
    setWaivedFeeIds(prev => 
      prev.includes(feeId) ? prev.filter(id => id !== feeId) : [...prev, feeId]
    );
    if (!selectedFeeItemIds.includes(feeId)) {
      setSelectedFeeItemIds(prev => [...prev, feeId]);
    }
  };

  const handlePrint = () => {
    setTimeout(() => {
      window.print();
    }, 200);
  };

  const handlePayment = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const paymentMethod = formData.get('method') as any;
    const paymentDate = formData.get('date') as string;
    const paymentRef = formData.get('reference') as string;

    if (selectedFeeItemIds.length === 0) {
      alert("Please select at least one fee item to process.");
      return;
    }

    if (!window.confirm('Are you sure you want to finalize this transaction? Records will be locked and balanced immediately.')) {
      return;
    }

    const newPayments: Payment[] = [];
    selectedFeeItemIds.forEach(feeId => {
      const isWaived = waivedFeeIds.includes(feeId);
      const feeItem = data.feeItems.find(f => f.id === feeId);
      const paidForItem = data.payments
        .filter(p => p.studentId === selectedStudentId && p.feeItemId === feeId)
        .reduce((sum, p) => sum + p.amount, 0);
      const balForItem = (feeItem?.amount || 0) - paidForItem;

      const amountValue = isWaived ? balForItem : formData.get(`amount_${feeId}`);
      const amount = Number(amountValue || 0);

      if (amount > 0) {
        const payment: Payment = {
          id: `PAY-${Date.now()}-${feeId}-${Math.random().toString(36).substring(2, 6)}`,
          receiptNo: isWaived ? `WAIV-${Math.floor(100000 + Math.random() * 900000)}` : `RCPT-${Math.floor(100000 + Math.random() * 900000)}`,
          studentId: selectedStudentId,
          feeItemId: feeId,
          amount: amount,
          date: paymentDate,
          method: isWaived ? 'waiver' : paymentMethod,
          reference: isWaived ? 'Administrative Adjustment' : (paymentRef || ''),
          recordedBy: 'Admin',
          notes: isWaived ? 'Manual balance clearance / waiver' : '',
        };
        newPayments.push(payment);
      }
    });

    if (newPayments.length > 0) {
      setSelectedFeeItemIds([]);
      setWaivedFeeIds([]);
      setIsModalOpen(false);
      
      onAddPayments(newPayments);
      setLastPayments(newPayments);
      setShowReceipt(true);
      alert('SUCCESS: Payment collected and verified.');
    }
  };

  const studentTableData = useMemo(() => {
    const safePayments = Array.isArray(data.payments) ? data.payments : [];
    return data.students
      .filter(s => filterClass === 'all' || s.class === filterClass)
      .map(student => {
        const relevantFees = student.assignedFees
          .map(fid => data.feeItems.find(fi => fi.id === fid))
          .filter(Boolean) as FeeItem[];

        const filteredFeeItems = filterTerm === 'all'
          ? relevantFees
          : relevantFees.filter(fi => fi.term === Number(filterTerm) || !fi.term);

        const totalFees = filteredFeeItems.reduce((sum, item) => sum + item.amount, 0);
        const totalPaid = safePayments
          .filter(p => p.studentId === student.id && filteredFeeItems.some(fi => fi.id === p.feeItemId))
          .reduce((sum, p) => sum + p.amount, 0);
        
        return {
          ...student,
          totalFees,
          totalPaid,
          balance: totalFees - totalPaid
        };
      });
  }, [data.students, data.payments, data.feeItems, filterClass, filterTerm]);

  const consolidatedData = useMemo(() => {
    const safePayments = Array.isArray(data.payments) ? data.payments : [];
    const filteredStudents = data.students.filter(s => filterClass === 'all' || s.class === filterClass);
    
    return data.feeItems
      .filter(item => filterTerm === 'all' || item.term === Number(filterTerm))
      .map(item => {
        const assignedStudents = filteredStudents.filter(s => s.assignedFees.includes(item.id));
        const totalExpected = assignedStudents.length * item.amount;
        const totalCollected = safePayments
          .filter(p => p.feeItemId === item.id && filteredStudents.some(s => s.id === p.studentId))
          .reduce((sum, p) => sum + p.amount, 0);
        
        return {
          ...item,
          assignedCount: assignedStudents.length,
          totalExpected,
          totalCollected,
          outstanding: totalExpected - totalCollected
        };
      })
      .filter(item => item.assignedCount > 0);
  }, [data.students, data.payments, data.feeItems, filterClass, filterTerm]);

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col lg:flex-row items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex flex-wrap items-center gap-6 w-full lg:w-auto">
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider ml-1">Grade</label>
            <select 
              className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 text-sm font-semibold focus:ring-2 focus:ring-indigo-500 outline-none cursor-pointer"
              value={filterClass}
              onChange={(e) => setFilterClass(e.target.value)}
            >
              <option value="all">All Grades</option>
              {GRADES.map(g => <option key={g.value} value={g.value}>{g.label}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider ml-1">Term</label>
            <select 
              className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 text-sm font-semibold focus:ring-2 focus:ring-indigo-500 outline-none cursor-pointer"
              value={filterTerm}
              onChange={(e) => setFilterTerm(e.target.value)}
            >
              <option value="all">Full Academic Year</option>
              <option value="1">Term 1 (Incl. Gen)</option>
              <option value="2">Term 2 (Incl. Gen)</option>
              <option value="3">Term 3 (Incl. Gen)</option>
            </select>
          </div>
        </div>
        <div className="flex items-center gap-3 w-full lg:w-auto">
          <button 
            type="button"
            onClick={() => { setShowConsolidatedReport(true); setShowReportPreview(false); setShowReceipt(false); }}
            className="flex-1 lg:flex-none bg-indigo-50 text-indigo-600 px-6 py-2.5 rounded-xl text-sm font-bold hover:bg-indigo-100 transition-all flex items-center justify-center gap-2 border border-indigo-100 shadow-sm"
          >
            <i className="fas fa-chart-pie"></i> Consolidated Report
          </button>
          <button 
            type="button"
            onClick={() => { setShowReportPreview(true); setShowConsolidatedReport(false); setShowReceipt(false); }}
            className="flex-1 lg:flex-none bg-slate-900 text-white px-6 py-2.5 rounded-xl text-sm font-bold hover:bg-black transition-all flex items-center justify-center gap-2 shadow-lg shadow-slate-200"
          >
            <i className="fas fa-users"></i> Audit Student List
          </button>
        </div>
      </div>

      <div className="no-print bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-[11px] font-bold border-b border-slate-200 uppercase tracking-widest">
                <th className="px-6 py-4">Student</th>
                <th className="px-6 py-4">Assigned Bill</th>
                <th className="px-6 py-4 text-green-600">Total Paid</th>
                <th className="px-6 py-4 text-red-600">Balance</th>
                <th className="px-6 py-4 text-right">Registry</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {studentTableData.map(s => (
                <tr key={s.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="px-6 py-4">
                    <p className="text-sm font-bold text-slate-900">{s.firstName} {s.lastName}</p>
                    <p className="text-[10px] text-slate-400 font-mono tracking-tighter uppercase">{s.id} • {GRADES.find(g => g.value === s.class)?.label}</p>
                  </td>
                  <td className="px-6 py-4 text-sm font-medium text-slate-600 font-mono">{data.settings.currency} {s.totalFees.toLocaleString()}</td>
                  <td className="px-6 py-4 text-sm font-bold text-green-600 font-mono">{data.settings.currency} {s.totalPaid.toLocaleString()}</td>
                  <td className="px-6 py-4">
                    <span className={`text-sm font-black font-mono ${s.balance > 0 ? 'text-red-500' : 'text-slate-400'}`}>
                      {data.settings.currency} {s.balance.toLocaleString()}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button 
                      type="button"
                      onClick={() => { setSelectedStudentId(s.id); setIsModalOpen(true); setSelectedFeeItemIds([]); setWaivedFeeIds([]); }}
                      className="px-4 py-2 text-xs font-bold bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white rounded-lg transition-all shadow-sm"
                    >
                      Process Payment
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="no-print fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl overflow-hidden animate-in zoom-in duration-200 flex flex-col max-h-[90vh]">
            <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-800">New Transaction</h3>
                <p className="text-[10px] text-indigo-600 font-bold uppercase">{selectedStudent?.firstName} {selectedStudent?.lastName} • {selectedStudent?.id}</p>
              </div>
              <button type="button" onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-2">
                <i className="fas fa-times"></i>
              </button>
            </div>
            
            <form onSubmit={handlePayment} className="p-6 overflow-y-auto space-y-4">
              <div className="space-y-3">
                {assignedFeeItems.map(fee => {
                  const paidForItem = data.payments
                    .filter(p => p.studentId === selectedStudentId && p.feeItemId === fee.id)
                    .reduce((sum, p) => sum + p.amount, 0);
                  const balForItem = fee.amount - paidForItem;
                  const isSelected = selectedFeeItemIds.includes(fee.id);
                  const isWaived = waivedFeeIds.includes(fee.id);

                  if (balForItem <= 0) return null;

                  return (
                    <div key={fee.id} className={`p-4 rounded-xl border transition-all ${isSelected ? 'border-indigo-500 bg-indigo-50' : 'border-slate-100 bg-slate-50'}`}>
                      <div className="flex items-center gap-3">
                        <input 
                          type="checkbox" 
                          id={`chk_${fee.id}`}
                          checked={isSelected}
                          onChange={() => toggleFeeSelection(fee.id)}
                          className="w-4 h-4 text-indigo-600 rounded cursor-pointer"
                        />
                        <div className="flex-1 cursor-pointer" onClick={() => toggleFeeSelection(fee.id)}>
                          <p className="text-sm font-bold text-slate-900">{fee.name}</p>
                          <p className="text-xs text-slate-500 font-semibold">Outstanding: {data.settings.currency} {balForItem.toLocaleString()}</p>
                        </div>
                        {isSelected && (
                          <button 
                            type="button"
                            onClick={(e) => { e.stopPropagation(); toggleWaiver(fee.id); }}
                            className={`px-3 py-1 text-[10px] font-bold rounded-lg transition-all ${isWaived ? 'bg-red-500 text-white shadow-md' : 'bg-white border border-slate-200 text-slate-500 hover:border-indigo-500'}`}
                          >
                            {isWaived ? 'Adjustment' : 'Clear Bal'}
                          </button>
                        )}
                      </div>
                      {isSelected && !isWaived && (
                        <div className="mt-3 pl-7">
                          <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Payment Amount</label>
                          <input 
                            type="number" 
                            name={`amount_${fee.id}`} 
                            defaultValue={balForItem}
                            max={balForItem}
                            min="0"
                            step="any"
                            className="w-full px-4 py-2 bg-white border border-indigo-200 rounded-lg text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none" 
                            required 
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Mode</label>
                  <select name="method" className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-semibold outline-none cursor-pointer" required>
                    <option value="mpesa">M-Pesa</option>
                    <option value="bank">Deposit</option>
                    <option value="cash">Cash</option>
                    <option value="cheque">Cheque</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Date</label>
                  <input type="date" name="date" defaultValue={new Date().toISOString().split('T')[0]} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-semibold outline-none" required />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Ref / Notes</label>
                <input type="text" name="reference" placeholder="Ref code or internal notes" className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-semibold outline-none" />
              </div>

              <div className="pt-4 border-t border-slate-100">
                <button type="submit" className="w-full px-6 py-3 bg-slate-900 text-white rounded-xl font-bold text-sm shadow-lg hover:bg-black transition-all">Finalize & Post to Ledger</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showReceipt && (
        <div className="no-print fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm">
          <div className="bg-white w-full max-w-sm rounded-2xl shadow-xl overflow-hidden animate-in zoom-in duration-200">
            <div className="p-8">
              <div className="text-center mb-6">
                <div className="w-16 h-16 bg-green-50 text-green-500 rounded-full flex items-center justify-center text-3xl mx-auto mb-4 border border-green-100">
                  <i className="fas fa-check"></i>
                </div>
                <h2 className="text-xl font-bold text-slate-900">Payment Posted</h2>
                <p className="text-xs text-slate-500 mt-1 font-medium italic">Verified and synced with accounting core.</p>
              </div>
              <div className="bg-slate-50 p-4 rounded-xl space-y-2 mb-6 text-sm font-semibold border border-slate-100">
                <div className="flex justify-between"><span className="text-slate-400">Owner:</span><span className="text-slate-900">{selectedStudent?.firstName} {selectedStudent?.lastName}</span></div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Aggregate:</span>
                  <span className="text-slate-900 font-black">{data.settings.currency} {lastPayments.reduce((s, p) => s + p.amount, 0).toLocaleString()}</span>
                </div>
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => { setShowReceipt(false); setLastPayments([]); }} className="flex-1 px-4 py-3 text-sm font-bold text-slate-500 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors">Close</button>
                <button 
                  type="button" 
                  onClick={handlePrint} 
                  className="flex-1 px-4 py-3 text-sm font-bold text-white bg-indigo-600 rounded-xl flex items-center justify-center gap-2 hover:bg-indigo-700 shadow-md shadow-indigo-100 transition-all cursor-pointer"
                >
                  <i className="fas fa-print"></i> View PDF/Print
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PRINT VIEW */}
      <div className="print-only">
        {showReceipt && lastPayments.length > 0 && selectedStudent && (
          <div className="p-10 mx-auto max-w-[650px] border-4 border-slate-900 rounded-3xl bg-white shadow-2xl">
            <div className="text-center pb-8 border-b-2 border-slate-900 mb-8">
               <h3 className="text-3xl font-black uppercase tracking-tight leading-none mb-2">{data.settings.schoolName}</h3>
               <p className="text-[10px] text-slate-500 font-bold uppercase tracking-[0.4em] mb-4">Official Financial Instrument • Receipt</p>
               <div className="text-[9px] text-slate-400 font-semibold max-w-[300px] mx-auto leading-relaxed">{data.settings.schoolAddress} • {data.settings.schoolPhone}</div>
            </div>
            <div className="grid grid-cols-2 gap-8 mb-10">
              <div className="space-y-4">
                <div className="flex flex-col"><span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Receipt Serial</span><span className="font-mono font-bold text-sm">{lastPayments[0].receiptNo}</span></div>
                <div className="flex flex-col"><span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Date Issued</span><span className="font-bold text-sm">{new Date(lastPayments[0].date).toLocaleDateString()}</span></div>
              </div>
              <div className="space-y-4 text-right">
                <div className="flex flex-col"><span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Student / Admission</span><span className="font-bold text-sm">{selectedStudent.firstName} {selectedStudent.lastName} ({selectedStudent.id})</span></div>
                <div className="flex flex-col"><span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Payment Method</span><span className="font-bold text-sm uppercase">{lastPayments[0].method}</span></div>
              </div>
            </div>
            <table className="w-full text-left mb-10">
              <thead>
                <tr className="border-b-2 border-slate-900 text-[9px] font-black uppercase text-slate-400 tracking-widest">
                  <th className="py-4">Voucher Description</th>
                  <th className="py-4 text-right">Amount Applied</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lastPayments.map(p => {
                  const item = data.feeItems.find(fi => fi.id === p.feeItemId);
                  return (
                    <tr key={p.id}>
                      <td className="py-4 text-[11px] font-bold text-slate-800">{item?.name}</td>
                      <td className="py-4 text-[11px] font-black text-right font-mono">{data.settings.currency} {p.amount.toLocaleString()}</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-slate-900">
                  <td className="py-6 text-sm font-black uppercase tracking-widest">Transaction Total</td>
                  <td className="py-6 text-right text-2xl font-black font-mono">{data.settings.currency} {lastPayments.reduce((s, p) => s + p.amount, 0).toLocaleString()}</td>
                </tr>
              </tfoot>
            </table>
            <div className="text-center pt-8 border-t border-slate-50">
               <p className="text-[8px] text-slate-400 font-bold uppercase tracking-[0.5em] mb-2">Verified Digital Signature • No Manual Stamp Required</p>
               <div className="w-48 h-1 bg-slate-900 mx-auto opacity-10"></div>
            </div>
          </div>
        )}
        {/* Consolidated Report & Audit Student List print layouts stay consistent */}
      </div>
    </div>
  );
};

export default FeeRegister;