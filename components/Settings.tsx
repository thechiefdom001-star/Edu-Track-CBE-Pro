import React, { useState, useRef } from 'react';
import { AppData, AppSettings, FeeItem, Grade } from '../types';
import { GRADES, DEFAULT_REMINDER_TEMPLATE } from '../constants';

interface SettingsProps {
  data: AppData;
  onUpdate: (settings: AppSettings, feeItems: FeeItem[]) => void;
  onFullDataUpdate?: (data: AppData) => void;
}

const Settings: React.FC<SettingsProps> = ({ data, onUpdate, onFullDataUpdate }) => {
  const [isAddFeeModalOpen, setIsAddFeeModalOpen] = useState(false);
  const [editingFee, setEditingFee] = useState<FeeItem | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  const handleSettingsSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newSettings: AppSettings = {
      ...data.settings,
      schoolName: formData.get('schoolName') as string,
      schoolAddress: formData.get('schoolAddress') as string,
      schoolPhone: formData.get('schoolPhone') as string,
      schoolEmail: formData.get('schoolEmail') as string,
      currency: formData.get('currency') as string,
      academicYear: formData.get('academicYear') as string,
      reminderTemplate: formData.get('reminderTemplate') as string || DEFAULT_REMINDER_TEMPLATE,
    };
    onUpdate(newSettings, data.feeItems);
    alert('System settings updated successfully!');
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        onUpdate({ ...data.settings, schoolLogo: reader.result as string }, data.feeItems);
        alert('School logo updated.');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleToggleFee = (id: string) => {
    const newFees = data.feeItems.map(f => f.id === id ? { ...f, isActive: !f.isActive } : f);
    onUpdate(data.settings, newFees);
  };

  const executeDeleteFee = () => {
    if (confirmDeleteId) {
      const newFees = data.feeItems.filter(f => f.id !== confirmDeleteId);
      onUpdate(data.settings, newFees);
      setConfirmDeleteId(null);
      alert('Fee item removed from directory.');
    }
  };

  const handleSaveFee = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const termValue = formData.get('term');
    const feeData: FeeItem = {
      id: editingFee?.id || `FEE-${Date.now()}`,
      name: formData.get('name') as string,
      amount: Number(formData.get('amount')),
      category: formData.get('category') as string,
      isRequired: formData.get('isRequired') === 'on',
      isActive: editingFee ? editingFee.isActive : true,
      term: termValue ? (Number(termValue) as 1 | 2 | 3) : undefined,
      targetGrade: (formData.get('targetGrade') as Grade | 'all') || 'all',
    };

    if (editingFee) {
      onUpdate(data.settings, data.feeItems.map(f => f.id === editingFee.id ? feeData : f));
    } else {
      onUpdate(data.settings, [...data.feeItems, feeData]);
    }

    setIsAddFeeModalOpen(false);
    setEditingFee(null);
    alert('Fee item saved.');
  };

  const exportData = () => {
    try {
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(data));
      const downloadAnchorNode = document.createElement('a');
      downloadAnchorNode.setAttribute("href", dataStr);
      downloadAnchorNode.setAttribute("download", `edutrack_backup_${new Date().toISOString().split('T')[0]}.json`);
      document.body.appendChild(downloadAnchorNode);
      downloadAnchorNode.click();
      downloadAnchorNode.remove();
      alert('System backup exported successfully.');
    } catch (e) {
      alert('Failed to export data: ' + e);
    }
  };

  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!window.confirm('WARNING: Importing data will completely OVERWRITE your current school records (Students, Payments, and Settings). This cannot be undone. Do you wish to proceed?')) {
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const jsonString = event.target?.result as string;
        const importedData = JSON.parse(jsonString);
        
        // Critical validation
        if (!importedData || typeof importedData !== 'object' || (!importedData.students && !importedData.feeItems)) {
          throw new Error('The selected file does not appear to be a valid Edu-Track backup.');
        }

        const sanitizedData: AppData = {
          students: Array.isArray(importedData.students) ? importedData.students : [],
          payments: Array.isArray(importedData.payments) ? importedData.payments : [],
          feeItems: Array.isArray(importedData.feeItems) ? importedData.feeItems : data.feeItems,
          settings: (importedData.settings && typeof importedData.settings === 'object') 
            ? { ...data.settings, ...importedData.settings } 
            : data.settings
        };

        if (onFullDataUpdate) {
          onFullDataUpdate(sanitizedData);
          alert('SUCCESS: Full database restoration complete. ' + sanitizedData.students.length + ' students imported.');
        } else {
          alert('CRITICAL ERROR: Import handler not initialized.');
        }
      } catch (err) {
        alert('IMPORT FAILED: ' + (err instanceof Error ? err.message : 'Invalid JSON file structure.'));
      } finally {
        if (importInputRef.current) importInputRef.current.value = '';
      }
    };

    reader.onerror = () => {
      alert('FILE READ ERROR: The system could not read the selected file.');
    };

    reader.readAsText(file);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      <div className="space-y-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
            <i className="fas fa-school text-indigo-500"></i>
            School Profile
          </h3>
          
          <div className="mb-8 flex flex-col items-center gap-4 p-4 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
            <div className="w-24 h-24 rounded-2xl overflow-hidden bg-white border border-slate-100 flex items-center justify-center relative group">
              {data.settings.schoolLogo ? (
                <img src={data.settings.schoolLogo} alt="Logo" className="w-full h-full object-contain p-2" />
              ) : (
                <i className="fas fa-image text-slate-200 text-3xl"></i>
              )}
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity cursor-pointer"
              >
                <i className="fas fa-camera text-white"></i>
              </div>
            </div>
            <div className="text-center">
              <p className="text-xs font-bold text-slate-700">School Logo</p>
              <p className="text-[10px] text-slate-500 mt-1 uppercase tracking-widest font-bold">Standard Receipt Branding</p>
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/*" 
                onChange={handleLogoUpload} 
              />
            </div>
          </div>

          <form onSubmit={handleSettingsSubmit} className="space-y-4">
            <FormGroup label="School Name" name="schoolName" defaultValue={data.settings.schoolName} />
            <FormGroup label="Academic Year" name="academicYear" defaultValue={data.settings.academicYear} placeholder="e.g. 2024/2025" />
            <FormGroup label="Address" name="schoolAddress" defaultValue={data.settings.schoolAddress} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormGroup label="Phone Number" name="schoolPhone" defaultValue={data.settings.schoolPhone} />
              <FormGroup label="Email Address" name="schoolEmail" type="email" defaultValue={data.settings.schoolEmail} />
            </div>
            
            <div className="pt-4 border-t border-slate-100">
              <h4 className="text-xs font-black text-indigo-600 uppercase tracking-widest mb-3">Email Notification Template</h4>
              <div className="space-y-3">
                <textarea 
                  name="reminderTemplate" 
                  defaultValue={data.settings.reminderTemplate || DEFAULT_REMINDER_TEMPLATE}
                  rows={6}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-shadow font-medium"
                />
                <div className="bg-amber-50 border border-amber-100 p-3 rounded-lg">
                  <p className="text-[10px] font-bold text-amber-700 uppercase mb-1">Available Merge Fields:</p>
                  <p className="text-[10px] text-amber-600 leading-relaxed font-mono">
                    &#123;&#123;studentName&#125;&#125;, &#123;&#123;parentName&#125;&#125;, &#123;&#123;balanceAmount&#125;&#125;, &#123;&#123;dueDate&#125;&#125;, &#123;&#123;studentId&#125;&#125;, &#123;&#123;schoolName&#125;&#125;
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-4">
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Reporting Currency</label>
              <select name="currency" defaultValue={data.settings.currency} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none cursor-pointer">
                <option value="KES">Kenyan Shilling (KES)</option>
                <option value="USD">US Dollar (USD)</option>
                <option value="UGX">Ugandan Shilling (UGX)</option>
                <option value="TZS">Tanzanian Shilling (TZS)</option>
              </select>
            </div>
            <button type="submit" className="w-full bg-indigo-600 text-white py-3 rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 mt-4 active:scale-[0.98]">
              Finalize System Settings
            </button>
          </form>
        </div>

        <div className="bg-slate-900 text-white p-6 rounded-2xl border border-slate-800 shadow-xl">
          <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
            <i className="fas fa-database text-indigo-400"></i>
            Database Utility
          </h3>
          <p className="text-xs text-slate-400 mb-6">Backup your current records or restore from a previous system image.</p>
          <div className="space-y-3">
            <button 
              type="button"
              onClick={exportData}
              className="w-full flex items-center justify-between px-5 py-3 bg-slate-800 rounded-xl hover:bg-slate-700 transition-colors border border-slate-700"
            >
              <span className="text-sm font-semibold">Generate Backup (.JSON)</span>
              <i className="fas fa-download text-xs text-slate-500"></i>
            </button>
            <button 
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="w-full flex items-center justify-between px-5 py-3 bg-indigo-600/20 text-indigo-400 rounded-xl hover:bg-indigo-600/30 transition-colors border border-indigo-600/30"
            >
              <span className="text-sm font-semibold">Restore from File</span>
              <i className="fas fa-upload text-xs"></i>
            </button>
            <input 
              type="file" 
              ref={importInputRef} 
              className="hidden" 
              accept=".json" 
              onChange={handleImportData} 
            />
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-fit max-h-[700px]">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <i className="fas fa-tags text-indigo-500"></i>
            Fee Item Directory
          </h3>
          <button 
            type="button"
            onClick={() => { setEditingFee(null); setIsAddFeeModalOpen(true); }}
            className="p-2 bg-indigo-50 text-indigo-600 rounded-lg text-xs font-bold hover:bg-indigo-100 transition-colors"
          >
            <i className="fas fa-plus mr-1"></i> New Item
          </button>
        </div>
        <div className="space-y-3 overflow-y-auto pr-1">
          {data.feeItems.map(item => (
            <div key={item.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100 group">
              <div className="flex-1 min-w-0 pr-2">
                <p className="text-sm font-bold text-slate-900 truncate">{item.name}</p>
                <div className="flex flex-wrap items-center gap-2 mt-1">
                  <span className="text-xs text-slate-500 font-bold">
                    {data.settings.currency} {item.amount.toLocaleString()} 
                  </span>
                  <span className="text-[10px] bg-white border border-slate-200 text-slate-500 px-1.5 py-0.5 rounded font-bold uppercase tracking-tighter">
                    {item.category}
                  </span>
                  {item.term && (
                    <span className="text-[10px] bg-indigo-50 text-indigo-600 border border-indigo-100 px-1.5 py-0.5 rounded font-black uppercase">
                      Term {item.term}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="text-right flex flex-col items-end gap-1">
                  <button 
                    type="button"
                    onClick={() => handleToggleFee(item.id)}
                    className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded transition-colors ${item.isActive ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-500'}`}
                  >
                    {item.isActive ? 'Active' : 'Hidden'}
                  </button>
                </div>
                <div className="flex items-center border-l border-slate-200 ml-2 pl-2 gap-1">
                   <button 
                    type="button"
                    onClick={() => { setEditingFee(item); setIsAddFeeModalOpen(true); }}
                    className="p-2 text-slate-400 hover:text-indigo-600 transition-colors"
                  >
                    <i className="fas fa-edit text-xs"></i>
                  </button>
                  <button 
                    type="button"
                    onClick={() => setConfirmDeleteId(item.id)}
                    className="p-2 text-slate-400 hover:text-red-500 transition-colors"
                  >
                    <i className="fas fa-trash-alt text-xs"></i>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {confirmDeleteId && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md">
          <div className="bg-white w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden p-8 text-center animate-in zoom-in duration-200">
            <div className="w-20 h-20 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto text-4xl mb-6">
              <i className="fas fa-exclamation-triangle"></i>
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">Delete Fee Item?</h3>
            <p className="text-slate-500 text-sm mb-8 leading-relaxed">
              This will prevent this fee from being assigned to new students. Existing assignments will persist.
            </p>
            <div className="flex gap-4">
              <button 
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="flex-1 py-3 bg-slate-100 text-slate-600 font-bold rounded-xl hover:bg-slate-200 transition-colors"
              >
                Cancel
              </button>
              <button 
                type="button"
                onClick={executeDeleteFee}
                className="flex-1 py-3 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-colors shadow-lg"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {(isAddFeeModalOpen || editingFee) && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in duration-200">
            <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-bold text-slate-800">{editingFee ? 'Modify Fee Detail' : 'Configure New Fee'}</h3>
              <button 
                type="button"
                onClick={() => { setIsAddFeeModalOpen(false); setEditingFee(null); }} 
                className="text-slate-400 hover:text-slate-600"
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
            <form onSubmit={handleSaveFee} className="p-6 space-y-4">
              <FormGroup label="Fee Name" name="name" defaultValue={editingFee?.name} required />
              
              <div className="grid grid-cols-2 gap-4">
                <FormGroup label="Amount" name="amount" type="number" defaultValue={editingFee?.amount?.toString()} required />
                <FormGroup label="Category" name="category" defaultValue={editingFee?.category} placeholder="e.g. Activity" required />
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Target Term</label>
                    <select 
                      name="term" 
                      defaultValue={editingFee?.term || ''} 
                      className="w-full px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none cursor-pointer"
                    >
                      <option value="">Once-off / General</option>
                      <option value="1">Term 1</option>
                      <option value="2">Term 2</option>
                      <option value="3">Term 3</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Target Grade</label>
                    <select name="targetGrade" defaultValue={editingFee?.targetGrade || 'all'} className="w-full px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none cursor-pointer" required>
                      <option value="all">All Grades</option>
                      {GRADES.map(g => <option key={g.value} value={g.value}>{g.label}</option>)}
                    </select>
                  </div>
                </div>
              </div>

              <label className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl cursor-pointer hover:bg-slate-100 transition-colors">
                <input 
                  type="checkbox" 
                  name="isRequired" 
                  defaultChecked={editingFee?.isRequired}
                  className="w-4 h-4 text-indigo-600 rounded" 
                />
                <div className="flex-1">
                  <span className="text-xs font-bold text-slate-700">Mandatory Item</span>
                  <p className="text-[9px] text-slate-400 font-bold uppercase">Automated Assignment to Classes</p>
                </div>
              </label>

              <div className="pt-4">
                <button type="submit" className="w-full py-3 bg-indigo-600 text-white rounded-xl font-bold shadow-lg shadow-indigo-100 active:scale-[0.98]">
                  {editingFee ? 'Update Registry' : 'Save New Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

const FormGroup: React.FC<{ label: string; name: string; type?: string; defaultValue?: string; placeholder?: string; required?: boolean }> = ({ label, name, type = 'text', defaultValue = '', placeholder = '', required = false }) => (
  <div>
    <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">{label} {required && '*'}</label>
    <input 
      type={type} 
      name={name} 
      defaultValue={defaultValue}
      placeholder={placeholder}
      required={required}
      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-shadow"
    />
  </div>
);

export default Settings;