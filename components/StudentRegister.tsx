import React, { useState, useMemo, useEffect } from 'react';
import { Student, FeeItem, Payment, Grade, AppSettings } from '../types';
import { GRADES } from '../constants';

interface StudentRegisterProps {
  students: Student[];
  feeItems: FeeItem[];
  payments: Payment[];
  settings: AppSettings;
  onUpdate: (students: Student[]) => void;
}

const StudentRegister: React.FC<StudentRegisterProps> = ({ students, feeItems, payments, settings, onUpdate }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [filterClass, setFilterClass] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [showPrintView, setShowPrintView] = useState(false);
  
  const [selectedFees, setSelectedFees] = useState<string[]>([]);
  const [selectedGrade, setSelectedGrade] = useState<Grade>('grade7');

  useEffect(() => {
    if (editingStudent) {
      setSelectedFees(editingStudent.assignedFees);
      setSelectedGrade(editingStudent.class);
    } else {
      const initialGrade = 'grade7';
      setSelectedGrade(initialGrade);
      const autoFees = feeItems
        .filter(f => f.isActive && (f.isRequired || f.targetGrade === initialGrade || f.targetGrade === 'all'))
        .map(f => f.id);
      setSelectedFees(autoFees);
    }
  }, [editingStudent, isModalOpen, feeItems]);

  const handleGradeChange = (val: Grade) => {
    setSelectedGrade(val);
    const relevantFees = feeItems
      .filter(f => f.isActive && (f.isRequired || f.targetGrade === val || f.targetGrade === 'all'))
      .map(f => f.id);
    setSelectedFees(relevantFees);
  };

  const filteredStudents = useMemo(() => {
    return students.filter(s => {
      const matchClass = filterClass === 'all' || s.class === filterClass;
      const matchSearch = `${s.firstName} ${s.lastName} ${s.id}`.toLowerCase().includes(search.toLowerCase());
      return matchClass && matchSearch;
    });
  }, [students, filterClass, search]);

  const handleSave = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const studentData: Student = {
      id: editingStudent?.id || `ETJA${Math.floor(1000 + Math.random() * 9000)}`,
      firstName: formData.get('firstName') as string,
      lastName: formData.get('lastName') as string,
      class: formData.get('class') as Grade,
      dob: formData.get('dob') as string,
      parentName: formData.get('parentName') as string,
      parentPhone: formData.get('parentPhone') as string,
      parentEmail: formData.get('parentEmail') as string,
      parentAddress: formData.get('parentAddress') as string,
      assignedFees: selectedFees,
      dateAdded: editingStudent?.dateAdded || new Date().toISOString(),
    };

    if (editingStudent) {
      onUpdate(students.map(s => s.id === editingStudent.id ? studentData : s));
      alert('Student records updated successfully!');
    } else {
      onUpdate([...students, studentData]);
      alert('New student registered successfully!');
    }
    setIsModalOpen(false);
    setEditingStudent(null);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('CRITICAL: This will permanently remove this student and their associated fee records. Proceed?')) {
      onUpdate(students.filter(s => s.id !== id));
      alert('Student record deleted.');
    }
  };

  const toggleFee = (id: string, required: boolean) => {
    if (required) return;
    setSelectedFees(prev => 
      prev.includes(id) ? prev.filter(fid => fid !== id) : [...prev, id]
    );
  };

  const handlePrintRegister = () => {
    setShowPrintView(true);
    setTimeout(() => {
      window.print();
      setShowPrintView(false);
    }, 200);
  };

  const visibleFees = useMemo(() => {
    return feeItems.filter(f => 
      f.isActive && (f.isRequired || f.targetGrade === selectedGrade || f.targetGrade === 'all')
    );
  }, [feeItems, selectedGrade]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm no-print">
        <div className="flex flex-1 items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
              <i className="fas fa-search text-sm"></i>
            </span>
            <input 
              type="text" 
              placeholder="Search students..." 
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select 
            className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            value={filterClass}
            onChange={(e) => setFilterClass(e.target.value)}
          >
            <option value="all">All Grades</option>
            {GRADES.map(g => <option key={g.value} value={g.value}>{g.label}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <button 
            type="button"
            onClick={handlePrintRegister}
            className="bg-slate-100 text-slate-700 px-5 py-2 rounded-lg text-sm font-semibold hover:bg-slate-200 transition-all flex items-center gap-2"
          >
            <i className="fas fa-print"></i>
            Print Register
          </button>
          <button 
            type="button"
            onClick={() => { setEditingStudent(null); setIsModalOpen(true); }}
            className="bg-indigo-600 text-white px-5 py-2 rounded-lg text-sm font-semibold hover:bg-indigo-700 transition-colors flex items-center gap-2 shadow-lg shadow-indigo-100"
          >
            <i className="fas fa-plus"></i>
            Register Student
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden no-print">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-[11px] uppercase tracking-wider font-semibold border-b border-slate-200">
                <th className="px-6 py-4">ID</th>
                <th className="px-6 py-4">Student</th>
                <th className="px-6 py-4">Grade</th>
                <th className="px-6 py-4">Balance Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-400 italic font-medium">No records found matching criteria</td>
                </tr>
              )}
              {filteredStudents.map(s => {
                const totalFees = s.assignedFees.reduce((sum, feeId) => {
                  const item = feeItems.find(fi => fi.id === feeId);
                  return sum + (item?.amount || 0);
                }, 0);
                const totalPaid = payments.filter(p => p.studentId === s.id).reduce((sum, p) => sum + p.amount, 0);
                const balance = totalFees - totalPaid;
                const status = balance <= 0 ? 'bg-green-100 text-green-700' : (totalPaid > 0 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700');
                const statusLabel = balance <= 0 ? 'Fully Paid' : (totalPaid > 0 ? 'Partial Arrears' : 'Unpaid');

                return (
                  <tr key={s.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4 text-xs font-mono text-slate-500">{s.id}</td>
                    <td className="px-6 py-4">
                      <p className="text-sm font-bold text-slate-900">{s.firstName} {s.lastName}</p>
                      <p className="text-[10px] text-slate-400">Added: {new Date(s.dateAdded).toLocaleDateString()}</p>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">{GRADES.find(g => g.value === s.class)?.label}</td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className={`w-fit px-2 py-1 rounded-full text-[10px] font-bold uppercase ${status}`}>
                          {statusLabel}
                        </span>
                        <p className="text-xs font-black text-slate-700 mt-1">Bal: {settings.currency} {balance.toLocaleString()}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button 
                          onClick={() => { setEditingStudent(s); setIsModalOpen(true); }}
                          className="p-2 text-slate-400 hover:text-indigo-600 transition-colors" title="Edit"
                        >
                          <i className="fas fa-edit text-xs"></i>
                        </button>
                        <button 
                          onClick={() => handleDelete(s.id)}
                          className="p-2 text-slate-400 hover:text-red-600 transition-colors" title="Delete"
                        >
                          <i className="fas fa-trash text-xs"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* PRINT VIEW (ONLY VISIBLE DURING PRINT) */}
      <div className="print-only">
        <div className="p-10">
          <div className="flex items-center justify-between mb-8 pb-6 border-b-2 border-slate-900">
            <div>
              <h1 className="text-2xl font-black uppercase">{settings.schoolName}</h1>
              <p className="text-xs font-bold text-slate-500">Official Student Register • Academic Year {settings.academicYear}</p>
            </div>
            <div className="text-right">
               <p className="text-[10px] font-bold uppercase text-slate-400">Date Printed: {new Date().toLocaleDateString()}</p>
               <p className="text-[10px] font-bold uppercase text-slate-400">Total Students: {filteredStudents.length}</p>
            </div>
          </div>
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="bg-slate-100 border-b-2 border-slate-900">
                <th className="px-4 py-3 font-black">ID</th>
                <th className="px-4 py-3 font-black">Student Name</th>
                <th className="px-4 py-3 font-black">Grade</th>
                <th className="px-4 py-3 font-black">Guardian</th>
                <th className="px-4 py-3 font-black">Phone</th>
                <th className="px-4 py-3 font-black text-right">Account Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredStudents.map(s => {
                const totalFees = s.assignedFees.reduce((sum, feeId) => {
                  const item = feeItems.find(fi => fi.id === feeId);
                  return sum + (item?.amount || 0);
                }, 0);
                const totalPaid = payments.filter(p => p.studentId === s.id).reduce((sum, p) => sum + p.amount, 0);
                const balance = totalFees - totalPaid;
                return (
                  <tr key={s.id}>
                    <td className="px-4 py-3 font-mono">{s.id}</td>
                    <td className="px-4 py-3 font-bold">{s.firstName} {s.lastName}</td>
                    <td className="px-4 py-3">{GRADES.find(g => g.value === s.class)?.label}</td>
                    <td className="px-4 py-3">{s.parentName}</td>
                    <td className="px-4 py-3">{s.parentPhone}</td>
                    <td className="px-4 py-3 text-right font-bold">{settings.currency} {balance.toLocaleString()}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm no-print">
          <div className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200 max-h-[90vh] flex flex-col">
            <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-bold text-slate-800">{editingStudent ? 'Edit Student Details' : 'Welcome! Register New Student'}</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <i className="fas fa-times"></i>
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 overflow-y-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormGroup label="First Name" name="firstName" defaultValue={editingStudent?.firstName} required />
                <FormGroup label="Last Name" name="lastName" defaultValue={editingStudent?.lastName} required />
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Grade / Class</label>
                  <select 
                    name="class" 
                    value={selectedGrade}
                    onChange={(e) => handleGradeChange(e.target.value as Grade)} 
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none" 
                    required
                  >
                    {GRADES.map(g => <option key={g.value} value={g.value}>{g.label}</option>)}
                  </select>
                </div>
                <FormGroup label="Date of Birth" name="dob" type="date" defaultValue={editingStudent?.dob} />
                <FormGroup label="Parent Name" name="parentName" defaultValue={editingStudent?.parentName} required />
                <FormGroup label="Parent Phone" name="parentPhone" defaultValue={editingStudent?.parentPhone} required />
                <FormGroup label="Parent Email" name="parentEmail" type="email" defaultValue={editingStudent?.parentEmail} />
                <FormGroup label="Home Address" name="parentAddress" defaultValue={editingStudent?.parentAddress} />
              </div>

              <div className="mt-6">
                <div className="flex items-center justify-between mb-3 border-b border-indigo-100 pb-2">
                  <p className="text-xs font-black text-indigo-600 uppercase tracking-widest">
                    Fee Structure for {GRADES.find(g => g.value === selectedGrade)?.label}
                  </p>
                  <p className="text-[10px] text-slate-500 font-bold uppercase">
                    Unpaid Total: {settings.currency} {visibleFees.filter(f => selectedFees.includes(f.id)).reduce((s,f) => s+f.amount, 0).toLocaleString()}
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {visibleFees.map(fee => {
                    const isChecked = selectedFees.includes(fee.id);
                    return (
                      <label 
                        key={fee.id} 
                        className={`flex items-center gap-3 p-3 rounded-xl border transition-all cursor-pointer ${
                          isChecked 
                            ? 'bg-indigo-50 border-indigo-200 shadow-sm' 
                            : 'bg-white border-slate-100 hover:border-slate-200'
                        }`}
                      >
                        <input 
                          type="checkbox" 
                          checked={isChecked}
                          onChange={() => toggleFee(fee.id, fee.isRequired)}
                          disabled={fee.isRequired}
                          className="w-4 h-4 text-indigo-600 focus:ring-indigo-500 border-slate-300 rounded"
                        />
                        <div className="flex-1">
                          <p className="text-xs font-bold text-slate-800">{fee.name}</p>
                          <p className="text-[10px] text-slate-500 uppercase tracking-tighter">{settings.currency} {fee.amount.toLocaleString()} • {fee.category}</p>
                        </div>
                        {fee.isRequired && <span className="text-[8px] font-black text-red-500 border border-red-500 px-1 rounded uppercase">Mandatory</span>}
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="mt-8 flex items-center justify-end gap-3 border-t border-slate-100 pt-6">
                <button 
                  type="button" 
                  onClick={() => setIsModalOpen(false)}
                  className="px-6 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 rounded-lg"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-6 py-2 text-sm font-semibold bg-indigo-600 text-white rounded-lg shadow-md hover:bg-indigo-700 transition-colors"
                >
                  {editingStudent ? 'Update Student' : 'Assign & Register'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

const FormGroup: React.FC<{ label: string; name: string; type?: string; defaultValue?: string; required?: boolean }> = ({ label, name, type = 'text', defaultValue = '', required = false }) => (
  <div>
    <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">{label} {required && <span className="text-red-500">*</span>}</label>
    <input 
      type={type} 
      name={name} 
      defaultValue={defaultValue}
      required={required}
      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-shadow"
    />
  </div>
);

export default StudentRegister;