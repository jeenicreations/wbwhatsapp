import React, { useEffect, useRef, useState } from 'react';
import {
  Building2,
  Users,
  Plus,
  Pencil,
  Trash2,
  Upload,
  KeyRound,
  PauseCircle,
  PlayCircle,
} from 'lucide-react';
import Layout from '../components/Layout';
import BrandBadge from '../components/BrandBadge';
import Modal from '../components/Modal';
import { useToast } from '../components/Toast';
import { parseCSVFile, downloadCSVTemplate } from '../lib/csv';
import {
  subscribeCompanies,
  subscribeEmployees,
  subscribeSystemSettings,
  saveCompany,
  deleteCompany,
  saveEmployee,
  toggleEmployeeActive,
  deleteEmployee,
  bulkImportEmployees,
  updateMetaVerifyToken,
} from '../services/dataService';

export default function AdminSettings() {
  const { pushToast } = useToast();
  const empCsvRef = useRef(null);

  const [activeTab, setActiveTab] = useState('companies');
  const [companies, setCompanies] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [settings, setSettings] = useState({ lastEmployeeIndex: 0, metaVerifyToken: '' });
  const [verifyTokenInput, setVerifyTokenInput] = useState('');

  // Company modal
  const [companyModalOpen, setCompanyModalOpen] = useState(false);
  const [companyForm, setCompanyForm] = useState({
    id: null,
    name: '',
    pageId: '',
    adAccountId: '',
    whatsappPhoneNumberId: '',
    defaultPrice: '',
    isActive: true,
  });

  // Employee modal
  const [empModalOpen, setEmpModalOpen] = useState(false);
  const [empForm, setEmpForm] = useState({
    id: null,
    name: '',
    email: '',
    phone: '',
    role: 'employee',
    assignedBrands: ['*'],
    isActive: true,
  });

  useEffect(() => {
    const u1 = subscribeCompanies(setCompanies);
    const u2 = subscribeEmployees(setEmployees);
    const u3 = subscribeSystemSettings((s) => {
      setSettings(s);
      setVerifyTokenInput(s.metaVerifyToken || '');
    });
    return () => {
      u1();
      u2();
      u3();
    };
  }, []);

  const openNewCompany = () => {
    setCompanyForm({
      id: null,
      name: '',
      pageId: '',
      adAccountId: '',
      whatsappPhoneNumberId: '',
      defaultPrice: '₹2,999',
      isActive: true,
    });
    setCompanyModalOpen(true);
  };

  const openEditCompany = (c) => {
    setCompanyForm({
      id: c.id,
      name: c.name || '',
      pageId: c.pageId || '',
      adAccountId: c.adAccountId || '',
      whatsappPhoneNumberId: c.whatsappPhoneNumberId || '',
      defaultPrice: c.defaultPrice || '',
      isActive: c.isActive ?? true,
    });
    setCompanyModalOpen(true);
  };

  const handleSaveCompany = async (e) => {
    e.preventDefault();
    try {
      await saveCompany(companyForm);
      pushToast(companyForm.id ? 'Company updated.' : 'New AI company added.');
      setCompanyModalOpen(false);
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const openNewEmployee = () => {
    setEmpForm({
      id: null,
      name: '',
      email: '',
      phone: '',
      role: 'employee',
      assignedBrands: ['*'],
      isActive: true,
    });
    setEmpModalOpen(true);
  };

  const openEditEmployee = (emp) => {
    setEmpForm({
      id: emp.id,
      name: emp.name || '',
      email: emp.email || '',
      phone: emp.phone || '',
      role: emp.role || 'employee',
      assignedBrands: Array.isArray(emp.assignedBrands) ? emp.assignedBrands : ['*'],
      isActive: emp.isActive ?? true,
    });
    setEmpModalOpen(true);
  };

  const toggleEmpBrand = (brandName) => {
    setEmpForm((prev) => {
      if (brandName === '*') return { ...prev, assignedBrands: ['*'] };
      const cleaned = prev.assignedBrands.filter((b) => b !== '*');
      const next = cleaned.includes(brandName)
        ? cleaned.filter((b) => b !== brandName)
        : [...cleaned, brandName];
      return { ...prev, assignedBrands: next.length ? next : ['*'] };
    });
  };

  const handleSaveEmployee = async (e) => {
    e.preventDefault();
    try {
      await saveEmployee(empForm);
      pushToast(empForm.id ? 'Employee updated.' : 'Employee added to Round-Robin pool.');
      setEmpModalOpen(false);
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const handleEmpCsv = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const rows = await parseCSVFile(file);
      const count = await bulkImportEmployees(rows);
      pushToast(`Imported ${count} employees successfully.`);
    } catch (err) {
      pushToast(`Employee import failed: ${err.message}`, 'error');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <Layout
      title="Companies & Employee Manager"
      subtitle="Configure 20+ Meta Brands, WhatsApp Phone Number IDs, and Round-Robin telecallers"
    >
      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="inline-flex p-1 rounded-xl bg-slate-900/80 border border-slate-800/80">
          {[
            { id: 'companies', label: `AI Brands (${companies.length})`, icon: Building2 },
            { id: 'employees', label: `Employees (${employees.length})`, icon: Users },
            { id: 'webhook', label: 'Meta Webhook', icon: KeyRound },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                  active
                    ? 'bg-gradient-to-r from-blue-600/30 to-emerald-500/25 text-white border border-blue-500/40'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab === 'companies' && (
          <button onClick={openNewCompany} className="btn-primary text-xs py-2">
            <Plus className="w-4 h-4" /> Add Brand
          </button>
        )}

        {activeTab === 'employees' && (
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={empCsvRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={handleEmpCsv}
            />
            <button
              onClick={() => downloadCSVTemplate('employees')}
              className="btn-ghost text-xs"
            >
              CSV Template
            </button>
            <button
              onClick={() => empCsvRef.current?.click()}
              className="btn-secondary text-xs py-2"
            >
              <Upload className="w-3.5 h-3.5" /> Bulk CSV Import
            </button>
            <button onClick={openNewEmployee} className="btn-primary text-xs py-2">
              <Plus className="w-4 h-4" /> Add Employee
            </button>
          </div>
        )}
      </div>

      {/* TAB 1: COMPANIES */}
      {activeTab === 'companies' && (
        companies.length === 0 ? (
          <div className="glass-card p-12 text-center">
            <Building2 className="w-8 h-8 text-blue-400 mx-auto mb-2.5" />
            <p className="text-sm font-semibold text-white">No data yet — no companies added</p>
            <p className="text-xs text-slate-400 mt-1 mb-4">
              Add your first company/brand with its Meta Page ID and WhatsApp Phone Number ID.
            </p>
            <button onClick={openNewCompany} className="btn-primary text-xs py-2">
              <Plus className="w-4 h-4" /> Add First Brand
            </button>
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {companies.map((c) => (
            <div key={c.id} className="glass-card p-5 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <BrandBadge name={c.name} />
                  <p className="text-lg font-bold text-white mt-2.5">{c.defaultPrice || '—'}</p>
                  <p className="text-[11px] text-slate-400">Default daily price</p>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${
                    c.isActive
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                      : 'bg-slate-800 text-slate-400 border-slate-700'
                  }`}
                >
                  {c.isActive ? 'Active' : 'Paused'}
                </span>
              </div>

              <div className="space-y-1.5 text-xs bg-slate-950/50 rounded-xl p-3 border border-slate-800/70 font-mono">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Page ID:</span>
                  <span className="text-slate-200 truncate">{c.pageId || 'Not set'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">WA Phone ID:</span>
                  <span className="text-emerald-300 truncate">
                    {c.whatsappPhoneNumberId || 'Default'}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Ad Account:</span>
                  <span className="text-slate-300 truncate">{c.adAccountId || '—'}</span>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  onClick={() => openEditCompany(c)}
                  className="btn-secondary text-xs py-1.5 px-3"
                >
                  <Pencil className="w-3.5 h-3.5" /> Edit
                </button>
                <button
                  onClick={async () => {
                    await deleteCompany(c.id);
                    pushToast(`Removed ${c.name}`);
                  }}
                  className="btn-ghost text-xs py-1.5 px-2.5 text-rose-400 hover:bg-rose-500/10"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
        )
      )}

      {/* TAB 2: EMPLOYEES */}
      {activeTab === 'employees' && (
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-950/60 border-b border-slate-800/80 text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="py-3 px-4 font-semibold">Employee</th>
                  <th className="py-3 px-4 font-semibold">Role</th>
                  <th className="py-3 px-4 font-semibold">Assigned Brands</th>
                  <th className="py-3 px-4 font-semibold">Leads Assigned</th>
                  <th className="py-3 px-4 font-semibold">Round-Robin Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50 text-sm">
                {employees.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-14 text-center">
                      <p className="text-sm font-semibold text-slate-200">
                        No data yet — no employees added
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Add telecallers manually or via Bulk CSV Import to enable Round-Robin distribution.
                      </p>
                    </td>
                  </tr>
                ) : employees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-white">{emp.name}</p>
                      <p className="text-xs text-slate-400">
                        {emp.email} • <span className="font-mono text-emerald-400">{emp.phone}</span>
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-medium capitalize border ${
                          emp.role === 'admin'
                            ? 'bg-blue-500/15 text-blue-300 border-blue-500/30'
                            : 'bg-slate-800 text-slate-300 border-slate-700'
                        }`}
                      >
                        {emp.role}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1 max-w-[240px]">
                        {(emp.assignedBrands || ['*']).includes('*') ? (
                          <span className="px-2 py-0.5 rounded-full text-[11px] bg-blue-500/15 text-blue-300 border border-blue-500/30">
                            All 20+ Brands
                          </span>
                        ) : (
                          emp.assignedBrands.map((b) => (
                            <BrandBadge key={b} name={b} size="xs" />
                          ))
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-white">
                      {emp.totalLeadsAssigned || 0}
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        onClick={async () => {
                          await toggleEmployeeActive(emp.id, !emp.isActive);
                          pushToast(
                            `${emp.name} is now ${!emp.isActive ? 'Active in Round-Robin' : 'Paused'}`
                          );
                        }}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-all ${
                          emp.isActive
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/25'
                            : 'bg-amber-500/15 text-amber-300 border-amber-500/40 hover:bg-amber-500/25'
                        }`}
                      >
                        {emp.isActive ? (
                          <>
                            <PlayCircle className="w-3.5 h-3.5" /> Active
                          </>
                        ) : (
                          <>
                            <PauseCircle className="w-3.5 h-3.5" /> Paused
                          </>
                        )}
                      </button>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        onClick={() => openEditEmployee(emp)}
                        className="btn-ghost text-xs py-1.5 px-2"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={async () => {
                          await deleteEmployee(emp.id);
                          pushToast(`Removed ${emp.name}`);
                        }}
                        className="btn-ghost text-xs py-1.5 px-2 text-rose-400 hover:bg-rose-500/10"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: META WEBHOOK SETTINGS */}
      {activeTab === 'webhook' && (
        <div className="glass-card p-6 max-w-2xl space-y-5">
          <div>
            <h3 className="text-base font-bold text-white">Round-Robin & Meta Webhook Config</h3>
            <p className="text-xs text-slate-400 mt-1">
              Current Round-Robin pointer index:{' '}
              <span className="font-mono text-emerald-400 font-semibold">
                {settings.lastEmployeeIndex ?? 0}
              </span>
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Meta Webhook Verify Token (`system_settings/round_robin_pointer`)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={verifyTokenInput}
                onChange={(e) => setVerifyTokenInput(e.target.value)}
                className="glass-input font-mono"
              />
              <button
                onClick={async () => {
                  await updateMetaVerifyToken(verifyTokenInput);
                  pushToast('Meta verify token saved.');
                }}
                className="btn-primary shrink-0"
              >
                Save Token
              </button>
            </div>
          </div>

          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 text-xs space-y-2">
            <p className="font-semibold text-blue-300">Webhook Callback URL Format:</p>
            <code className="block p-2.5 rounded-lg bg-slate-900 text-emerald-300 break-all">
              https://asia-south1-YOUR_PROJECT_ID.cloudfunctions.net/metaWebhook
            </code>
            <p className="text-slate-400">
              Subscribe to webhook fields: <span className="text-white font-mono">leadgen</span>{' '}
              (Facebook/Instagram Lead Ads) and <span className="text-white font-mono">messages</span>{' '}
              (WhatsApp Cloud API). See <span className="text-blue-300">DEPLOYMENT_GUIDE.md</span>{' '}
              for full step-by-step instructions.
            </p>
          </div>

        </div>
      )}

      {/* Company Modal */}
      <Modal
        isOpen={companyModalOpen}
        onClose={() => setCompanyModalOpen(false)}
        title={companyForm.id ? 'Edit AI Company / Brand' : 'Add AI Company / Brand'}
      >
        <form onSubmit={handleSaveCompany} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Brand Name *</label>
            <input
              type="text"
              required
              value={companyForm.name}
              onChange={(e) => setCompanyForm({ ...companyForm, name: e.target.value })}
              placeholder="e.g., World Building"
              className="glass-input"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Meta Page ID</label>
              <input
                type="text"
                value={companyForm.pageId}
                onChange={(e) => setCompanyForm({ ...companyForm, pageId: e.target.value })}
                placeholder="10492019001"
                className="glass-input font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Ad Account ID</label>
              <input
                type="text"
                value={companyForm.adAccountId}
                onChange={(e) => setCompanyForm({ ...companyForm, adAccountId: e.target.value })}
                placeholder="act_88101"
                className="glass-input font-mono"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                WhatsApp Phone Number ID
              </label>
              <input
                type="text"
                value={companyForm.whatsappPhoneNumberId}
                onChange={(e) =>
                  setCompanyForm({ ...companyForm, whatsappPhoneNumberId: e.target.value })
                }
                placeholder="309481001"
                className="glass-input font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Default Daily Price
              </label>
              <input
                type="text"
                value={companyForm.defaultPrice}
                onChange={(e) => setCompanyForm({ ...companyForm, defaultPrice: e.target.value })}
                placeholder="₹4,999"
                className="glass-input"
              />
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={companyForm.isActive}
              onChange={(e) => setCompanyForm({ ...companyForm, isActive: e.target.checked })}
              className="rounded border-slate-600 bg-slate-900"
            />
            Brand is active for incoming leads & broadcasts
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCompanyModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save Brand
            </button>
          </div>
        </form>
      </Modal>

      {/* Employee Modal */}
      <Modal
        isOpen={empModalOpen}
        onClose={() => setEmpModalOpen(false)}
        title={empForm.id ? 'Edit Employee' : 'Add Employee / Telecaller'}
      >
        <form onSubmit={handleSaveEmployee} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={empForm.name}
                onChange={(e) => setEmpForm({ ...empForm, name: e.target.value })}
                className="glass-input"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Role</label>
              <select
                value={empForm.role}
                onChange={(e) => setEmpForm({ ...empForm, role: e.target.value })}
                className="glass-input"
              >
                <option value="employee">Employee / Telecaller</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Email *</label>
              <input
                type="email"
                required
                value={empForm.email}
                onChange={(e) => setEmpForm({ ...empForm, email: e.target.value })}
                className="glass-input"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                WhatsApp / Phone *
              </label>
              <input
                type="text"
                required
                value={empForm.phone}
                onChange={(e) => setEmpForm({ ...empForm, phone: e.target.value })}
                placeholder="+919820010101"
                className="glass-input font-mono"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Assigned Brands (leave on "All Brands" for global Round-Robin)
            </label>
            <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-2 rounded-xl bg-slate-950/60 border border-slate-800">
              <button
                type="button"
                onClick={() => toggleEmpBrand('*')}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                  empForm.assignedBrands.includes('*')
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                    : 'bg-slate-900 border-slate-700 text-slate-400'
                }`}
              >
                * All Brands
              </button>
              {companies.map((c) => {
                const selected = empForm.assignedBrands.includes(c.name);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggleEmpBrand(c.name)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-medium border ${
                      selected
                        ? 'bg-blue-500/25 border-blue-400 text-blue-100'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEmpModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save Employee
            </button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
