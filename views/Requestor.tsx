import React, { useState, useEffect } from 'react';
import { useApp } from '../store';
import { RequestStatus, QuarterlyBudget } from '../types';
import { BUDGET_GROUPS, CATEGORIES, SESSIONS } from '../constants';
import { Card, Button, Input, Select, Label, Badge, formatCurrency, cn } from '../components/ui';
import { PlusCircle, Clock, CheckCircle, XCircle, Search, LayoutDashboard, List, Upload, Paperclip, Eye, ShieldCheck, Landmark, Calendar, AlertTriangle, FileText, PieChart, ChevronRight, Sparkles, Loader2, Send, FilePenLine } from 'lucide-react';
import { enhanceDescription } from '../lib/gemini';

const Requestor: React.FC = () => {
  const { user, requests, addRequest, selectedRequest, setSelectedRequest, getBudgetStats, getQuarter, budgets, budgetRequests, addBudgetRequest } = useApp();
  
  const [mainView, setMainView] = useState<'requests' | 'budgets'>('requests');
  const [subView, setSubView] = useState<'dashboard' | 'new' | 'history'>('dashboard');
  const [budgetSubView, setBudgetSubView] = useState<'utilisation' | 'request'>('utilisation');
  const [budgetSession, setBudgetSession] = useState(SESSIONS[0]);
  
  const [formData, setFormData] = useState({
    category: CATEGORIES[0],
    description: '',
    amount: '',
    session: SESSIONS[0],
    expenseDate: new Date().toISOString().split('T')[0]
  });

  const myRequests = requests.filter(r => r.schoolId === user?.schoolId);

  const getConsumed = (category: string, quarter: keyof QuarterlyBudget) => {
    return requests
      .filter(r => 
        r.schoolId === user?.schoolId && 
        r.category === category && 
        r.status !== RequestStatus.REJECTED &&
        getQuarter(r.expenseDate) === quarter &&
        r.session === budgetSession
      )
      .reduce((sum, r) => sum + r.amount, 0);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.schoolId || !user?.name) return;
    addRequest({
      schoolId: user.schoolId,
      schoolName: user.name,
      category: formData.category,
      description: formData.description,
      amount: Number(formData.amount),
      session: formData.session,
      expenseDate: formData.expenseDate,
    });
    setSubView('dashboard');
  };

  return (
    <div className="flex gap-6 -mx-4 sm:-mx-6 lg:-mx-8">
      <div className="w-64 flex-shrink-0 bg-white border-r border-gray-200 min-h-[calc(100vh-4rem)] p-4 space-y-2">
         <button onClick={() => setMainView('requests')} className={cn("w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors", mainView === 'requests' ? "bg-blue-50 text-blue-700" : "text-gray-600 hover:bg-gray-50")}>
            <FileText className="w-5 h-5" /> Expense Portal
         </button>
         <button onClick={() => setMainView('budgets')} className={cn("w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors", mainView === 'budgets' ? "bg-blue-50 text-blue-700" : "text-gray-600 hover:bg-gray-50")}>
            <PieChart className="w-5 h-5" /> Fund Tracking
         </button>
      </div>

      <div className="flex-1 p-6">
        {mainView === 'requests' && (
          <div className="space-y-6">
            <div className="flex gap-2 pb-4">
              <Button variant={subView === 'dashboard' ? 'primary' : 'outline'} onClick={() => setSubView('dashboard')}>Active Tasks</Button>
              <Button variant={subView === 'new' ? 'primary' : 'outline'} onClick={() => setSubView('new')}><PlusCircle className="w-4 h-4" /> New Requisition</Button>
            </div>

            {subView === 'new' && (
              <Card className="max-w-xl mx-auto p-8">
                <h2 className="text-2xl font-bold mb-6">Raise Fund Requisition</h2>
                <form onSubmit={handleFormSubmit} className="space-y-4">
                   <div className="grid grid-cols-2 gap-4">
                     <div>
                       <Label>Fiscal Year</Label>
                       <Select value={formData.session} onChange={(e) => setFormData({...formData, session: e.target.value})}>
                          {SESSIONS.map(s => <option key={s} value={s}>{s}</option>)}
                       </Select>
                     </div>
                     <div>
                       <Label>Date of Expense</Label>
                       <Input type="date" value={formData.expenseDate} onChange={(e) => setFormData({...formData, expenseDate: e.target.value})} />
                     </div>
                   </div>
                   <div>
                     <Label>Expense Heading</Label>
                     <Select value={formData.category} onChange={(e) => setFormData({...formData, category: e.target.value})}>
                        {BUDGET_GROUPS.map(group => (
                          <optgroup key={group.name} label={group.name}>
                             {group.items.map(item => <option key={item} value={item}>{item}</option>)}
                          </optgroup>
                        ))}
                     </Select>
                   </div>
                   <div>
                     <Label>Justification</Label>
                     <textarea className="w-full border p-3 rounded-xl min-h-[100px]" value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} />
                   </div>
                   <div>
                     <Label>Net Amount</Label>
                     <Input type="number" value={formData.amount} onChange={(e) => setFormData({...formData, amount: e.target.value})} />
                   </div>
                   <div className="flex justify-end gap-2 pt-4">
                      <Button variant="outline" type="button" onClick={() => setSubView('dashboard')}>Cancel</Button>
                      <Button type="submit">Submit for Approval</Button>
                   </div>
                </form>
              </Card>
            )}

            {subView === 'dashboard' && (
              <Card className="p-6">
                <h3 className="text-lg font-bold mb-4">My Submissions</h3>
                <div className="overflow-x-auto">
                   <table className="w-full text-sm text-left">
                     <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
                        <tr>
                          <th className="px-4 py-3">Reference</th>
                          <th className="px-4 py-3">Heading</th>
                          <th className="px-4 py-3">Amount</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3">Action</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-gray-100">
                        {myRequests.map(req => (
                          <tr key={req.id}>
                             <td className="px-4 py-3 font-medium">{req.id}</td>
                             <td className="px-4 py-3">{req.category}</td>
                             <td className="px-4 py-3 font-bold">{formatCurrency(req.amount)}</td>
                             <td className="px-4 py-3"><Badge status={req.status} /></td>
                             <td className="px-4 py-3"><button onClick={() => setSelectedRequest(req)} className="p-2 hover:bg-gray-100 rounded-full"><Eye className="w-4 h-4 text-blue-600" /></button></td>
                          </tr>
                        ))}
                     </tbody>
                   </table>
                </div>
              </Card>
            )}
          </div>
        )}

        {mainView === 'budgets' && (
           <Card className="p-6">
              <div className="flex justify-between items-center mb-6">
                 <h2 className="text-xl font-bold">Quarterly Fund Monitoring</h2>
                 <Select value={budgetSession} onChange={(e) => setBudgetSession(e.target.value)} className="w-40">
                   {SESSIONS.map(s => <option key={s} value={s}>{s}</option>)}
                 </Select>
              </div>
              <div className="overflow-x-auto">
                 <table className="w-full text-[10px] text-left border-collapse min-w-[1000px]">
                    <thead className="bg-slate-50 text-slate-500 uppercase">
                       <tr>
                          <th className="px-3 py-3 border w-48 sticky left-0 bg-slate-50 z-10">Budget Head</th>
                          {['Q1', 'Q2', 'Q3', 'Q4'].map(q => (
                             <th key={q} colSpan={3} className="px-2 py-3 border text-center font-bold">{q} Utilisation</th>
                          ))}
                          <th className="px-3 py-3 border text-right">Year Total</th>
                       </tr>
                    </thead>
                    <tbody>
                       {BUDGET_GROUPS.map(group => (
                          <React.Fragment key={group.name}>
                             <tr className="bg-blue-600 text-white font-bold"><td colSpan={14} className="px-3 py-1.5">{group.name}</td></tr>
                             {group.items.map(cat => {
                                const schoolBudget = budgets[user?.schoolId || ''] || {};
                                const row = schoolBudget[cat] || { q1: 0, q2: 0, q3: 0, q4: 0 };
                                return (
                                   <tr key={cat} className="hover:bg-slate-50 transition-colors">
                                      <td className="px-3 py-1.5 border font-medium sticky left-0 bg-white z-10">{cat}</td>
                                      {(['q1', 'q2', 'q3', 'q4'] as const).map(q => {
                                         const appr = row[q];
                                         const cons = getConsumed(cat, q);
                                         const bal = appr - cons;
                                         return (
                                            <React.Fragment key={q}>
                                               <td className="px-2 py-1.5 border text-right">{formatCurrency(appr).replace('₹', '')}</td>
                                               <td className="px-2 py-1.5 border text-right text-blue-600">{formatCurrency(cons).replace('₹', '')}</td>
                                               <td className={cn("px-2 py-1.5 border text-right font-bold", bal >= 0 ? "text-green-600" : "text-red-600")}>{formatCurrency(bal).replace('₹', '')}</td>
                                            </React.Fragment>
                                         );
                                      })}
                                      <td className="px-3 py-1.5 border text-right font-bold bg-slate-50">{formatCurrency(row.q1+row.q2+row.q3+row.q4)}</td>
                                   </tr>
                                );
                             })}
                          </React.Fragment>
                       ))}
                    </tbody>
                 </table>
              </div>
           </Card>
        )}
      </div>

      {/* Details Modal */}
      {selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
           <Card className="w-full max-w-lg p-6 animate-in fade-in zoom-in duration-200">
              <div className="flex justify-between items-center mb-6">
                 <h3 className="text-xl font-bold">{selectedRequest.id}</h3>
                 <button onClick={() => setSelectedRequest(null)}><XCircle className="w-6 h-6 text-gray-400" /></button>
              </div>
              <div className="space-y-4">
                 <div className="p-4 bg-gray-50 rounded-xl">
                    <div className="text-xs text-gray-500 uppercase font-bold">Category</div>
                    <div className="font-semibold">{selectedRequest.category}</div>
                 </div>
                 <p className="text-sm italic text-gray-600 border-l-4 border-blue-200 pl-3">"{selectedRequest.description}"</p>
                 <div className="grid grid-cols-2 gap-4">
                    <div><Label>Amount</Label><div className="text-lg font-bold">{formatCurrency(selectedRequest.amount)}</div></div>
                    <div><Label>Status</Label><Badge status={selectedRequest.status} /></div>
                 </div>
                 {selectedRequest.approverComments && (
                    <div className="p-3 bg-yellow-50 rounded-xl border border-yellow-200 text-xs">
                       <span className="font-bold">Admin Feedback:</span> {selectedRequest.approverComments}
                    </div>
                 )}
              </div>
              <div className="mt-8 flex justify-end">
                 <Button onClick={() => setSelectedRequest(null)} variant="outline">Close</Button>
              </div>
           </Card>
        </div>
      )}
    </div>
  );
};

export default Requestor;