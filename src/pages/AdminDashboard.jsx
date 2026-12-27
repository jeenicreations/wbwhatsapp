import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Users,
  PhoneCall,
  Sparkles,
  UserCheck,
  Radio,
  Search,
  Plus,
  Upload,
  Download,
  RefreshCw,
  Filter,
  TrendingUp,
  X,
} from 'lucide-react';
import Layout from '../components/Layout';
import BrandBadge from '../components/BrandBadge';
import { StatusSelect } from '../components/StatusBadge';
import Modal from '../components/Modal';
import { useToast } from '../components/Toast';
import { LEAD_STATUSES, AD_SOURCES } from '../lib/constants';
import { formatRelativeTime, toMillis } from '../lib/phone';
import { exportLeadsToCSV, parseCSVFile, downloadCSVTemplate } from '../lib/csv';
import {
  subscribeLeads,
  subscribeCompanies,
  subscribeEmployees,
  subscribeBroadcasts,
  addLeadWithRoundRobin,
  bulkImportLeads,
  updateLeadStatus,
  reassignLead,
} from '../services/dataService';

export default function AdminDashboard() {
  const { pushToast } = useToast();
  const fileInputRef = useRef(null);

  const [leads, setLeads] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [broadcasts, setBroadcasts] = useState([]);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedBrands, setSelectedBrands] = useState([]);
  const [employeeFilter, setEmployeeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  // Add Lead Modal
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newLead, setNewLead] = useState({
    name: '',
    phone: '',
    email: '',
    primaryBrand: '',
    campaignName: '',
    adSource: 'Manual',
  });
  const [savingLead, setSavingLead] = useState(false);

  useEffect(() => {
    const u1 = subscribeLeads(setLeads);
    const u2 = subscribeCompanies(setCompanies);
    const u3 = subscribeEmployees(setEmployees);
    const u4 = subscribeBroadcasts(setBroadcasts);
    return () => {
      u1();
      u2();
      u3();
      u4();
    };
  }, []);

  // KPI Metrics
  const kpis = useMemo(() => {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayMs = todayStart.getTime();

    const leadsToday = leads.filter((l) => toMillis(l.createdAt) >= todayMs).length;
    const uncontacted = leads.filter((l) => l.status === 'New').length;
    const interestedFollowUp = leads.filter(
      (l) => l.status === 'Interested' || l.status === 'Follow-up'
    ).length;
    const activeEmployees = employees.filter(
      (e) => e.isActive && e.role !== 'admin'
    ).length;
    const broadcastsSent = broadcasts.reduce(
      (sum, b) => sum + (b.stats?.sent || 0),
      0
    );

    return [
      {
        label: 'Total Leads Today',
        value: leadsToday,
        icon: TrendingUp,
        accent: 'from-blue-500/20 to-blue-600/5 border-blue-500/30 text-blue-400',
      },
      {
        label: 'Total Saved Numbers',
        value: leads.length,
        icon: Users,
        accent: 'from-emerald-500/20 to-emerald-600/5 border-emerald-500/30 text-emerald-400',
      },
      {
        label: 'Uncontacted ("New")',
        value: uncontacted,
        icon: PhoneCall,
        accent: 'from-sky-500/20 to-sky-600/5 border-sky-500/30 text-sky-400',
      },
      {
        label: 'Interested / Follow-up',
        value: interestedFollowUp,
        icon: Sparkles,
        accent: 'from-amber-500/20 to-amber-600/5 border-amber-500/30 text-amber-400',
      },
      {
        label: 'Active Telecallers',
        value: activeEmployees,
        icon: UserCheck,
        accent: 'from-indigo-500/20 to-indigo-600/5 border-indigo-500/30 text-indigo-400',
      },
      {
        label: 'Broadcasts Sent',
        value: broadcastsSent.toLocaleString('en-IN'),
        icon: Radio,
        accent: 'from-teal-500/20 to-teal-600/5 border-teal-500/30 text-teal-400',
      },
    ];
  }, [leads, employees, broadcasts]);

  // Filtered Leads
  const filteredLeads = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const fromMs = dateFrom ? new Date(dateFrom).setHours(0, 0, 0, 0) : null;
    const toMs = dateTo ? new Date(dateTo).setHours(23, 59, 59, 999) : null;

    return leads.filter((lead) => {
      if (q) {
        const hay = `${lead.name} ${lead.phone} ${lead.email || ''} ${lead.campaignName || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (selectedBrands.length > 0) {
        const leadBrands = lead.interestedBrands || [lead.primaryBrand];
        const hit = selectedBrands.some((b) => leadBrands.includes(b));
        if (!hit) return false;
      }
      if (employeeFilter !== 'ALL' && lead.assignedEmployeeId !== employeeFilter) {
        return false;
      }
      if (statusFilter !== 'ALL' && lead.status !== statusFilter) {
        return false;
      }
      const createdMs = toMillis(lead.createdAt);
      if (fromMs && createdMs < fromMs) return false;
      if (toMs && createdMs > toMs) return false;
      return true;
    });
  }, [leads, searchTerm, selectedBrands, employeeFilter, statusFilter, dateFrom, dateTo]);

  const toggleBrandFilter = (brandName) => {
    setSelectedBrands((prev) =>
      prev.includes(brandName)
        ? prev.filter((b) => b !== brandName)
        : [...prev, brandName]
    );
  };

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedBrands([]);
    setEmployeeFilter('ALL');
    setStatusFilter('ALL');
    setDateFrom('');
    setDateTo('');
  };

  const handleAddLead = async (e) => {
    e.preventDefault();
    setSavingLead(true);
    try {
      const res = await addLeadWithRoundRobin(newLead);
      if (res.deduplicated) {
        pushToast('Existing phone detected! Brand appended without duplicating.', 'info');
      } else {
        pushToast(`Lead added & auto-assigned to ${res.assignedEmployeeName}`);
      }
      setAddModalOpen(false);
      setNewLead({
        name: '',
        phone: '',
        email: '',
        primaryBrand: companies[0]?.name || '',
        campaignName: '',
        adSource: 'Manual',
      });
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setSavingLead(false);
    }
  };

  const handleCSVImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const rows = await parseCSVFile(file);
      const res = await bulkImportLeads(rows, companies[0]?.name || 'General Inquiry');
      pushToast(
        `Imported ${res.created} new, ${res.deduplicated} merged duplicates (${res.skipped} invalid).`
      );
    } catch (err) {
      pushToast(`CSV import failed: ${err.message}`, 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleStatusChange = async (leadId, status) => {
    try {
      await updateLeadStatus(leadId, status);
      pushToast(`Lead status updated to ${status}`);
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const handleReassign = async (leadId, empId) => {
    const emp = employees.find((e) => e.id === empId) || null;
    try {
      await reassignLead(leadId, emp);
      pushToast(`Reassigned lead to ${emp ? emp.name : 'Unassigned'}`);
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  return (
    <Layout
      title="Master CRM Control Center"
      subtitle={`Managing ${companies.length} AI brands & ${employees.length} team members in real time`}
    >
      {/* Top KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5 mb-6">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className={`glass-card bg-gradient-to-br ${kpi.accent} p-4 flex flex-col justify-between transition-transform hover:-translate-y-0.5`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-medium text-slate-300 leading-tight">
                  {kpi.label}
                </span>
                <Icon className="w-4 h-4 shrink-0 opacity-90" />
              </div>
              <p className="text-2xl font-bold text-white tracking-tight">{kpi.value}</p>
            </div>
          );
        })}
      </div>

      {/* Action Toolbar */}
      <div className="glass-card p-4 mb-5 space-y-3">
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Instant search by Name, +91 Phone, Email, Campaign..."
              className="glass-input pl-10"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setShowFilters((s) => !s)}
              className={`btn-secondary text-xs py-2 ${
                showFilters || selectedBrands.length || employeeFilter !== 'ALL' || statusFilter !== 'ALL'
                  ? 'border-blue-500/50 text-blue-300'
                  : ''
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              Filters
              {selectedBrands.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-blue-500/30 text-[10px]">
                  {selectedBrands.length}
                </span>
              )}
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={handleCSVImport}
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="btn-secondary text-xs py-2"
            >
              <Upload className="w-3.5 h-3.5" />
              Import CSV
            </button>

            <button
              onClick={() => {
                exportLeadsToCSV(filteredLeads);
                pushToast(`Exported ${filteredLeads.length} leads to CSV`);
              }}
              className="btn-secondary text-xs py-2"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>

            <button
              onClick={() => setAddModalOpen(true)}
              className="btn-primary text-xs py-2"
            >
              <Plus className="w-4 h-4" />
              Add Manual Lead
            </button>
          </div>
        </div>

        {/* Expandable Advanced Filters */}
        {showFilters && (
          <div className="pt-3 border-t border-slate-800/80 space-y-3 animate-fade-in">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1">
                  Assigned Employee
                </label>
                <select
                  value={employeeFilter}
                  onChange={(e) => setEmployeeFilter(e.target.value)}
                  className="glass-input py-2 text-xs"
                >
                  <option value="ALL">All Employees</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} {emp.isActive ? '' : '(Paused)'}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1">
                  Lead Status
                </label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="glass-input py-2 text-xs"
                >
                  <option value="ALL">All Statuses</option>
                  {LEAD_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1">
                  From Date
                </label>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="glass-input py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1">
                  To Date
                </label>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="glass-input py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-medium text-slate-400">
                  Multi-Select Companies ({companies.length})
                </span>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => downloadCSVTemplate('leads')}
                    className="text-[11px] text-blue-400 hover:text-blue-300"
                  >
                    Download CSV Template
                  </button>
                  <button
                    onClick={clearFilters}
                    className="text-[11px] text-slate-400 hover:text-white inline-flex items-center gap-1"
                  >
                    <X className="w-3 h-3" /> Reset All
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pr-1">
                {companies.map((c) => {
                  const active = selectedBrands.includes(c.name);
                  return (
                    <button
                      key={c.id}
                      onClick={() => toggleBrandFilter(c.name)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-all ${
                        active
                          ? 'bg-blue-500/25 border-blue-400 text-blue-100'
                          : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-600'
                      }`}
                    >
                      {c.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Master Leads Table */}
      <div className="glass-card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-800/80 flex items-center justify-between">
          <p className="text-xs font-medium text-slate-300">
            Showing <span className="text-white font-semibold">{filteredLeads.length}</span>{' '}
            of {leads.length} unique leads
          </p>
          <span className="text-[11px] text-slate-500 inline-flex items-center gap-1">
            <RefreshCw className="w-3 h-3" /> Real-time sync active
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-950/60 border-b border-slate-800/80 text-[11px] uppercase tracking-wider text-slate-400">
                <th className="py-3 px-4 font-semibold">Lead & Phone</th>
                <th className="py-3 px-4 font-semibold">Interested Brands</th>
                <th className="py-3 px-4 font-semibold">Ad Source</th>
                <th className="py-3 px-4 font-semibold">Assigned Employee</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Captured</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50 text-sm">
              {filteredLeads.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 px-4 text-center">
                    <p className="text-sm font-semibold text-slate-200">
                      {leads.length === 0
                        ? 'No data yet — waiting for live leads'
                        : 'No leads match your current filters.'}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {leads.length === 0
                        ? 'Incoming Meta Ads / WhatsApp leads or manually added leads will appear here in real time.'
                        : 'Try clearing your search or filter selections.'}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredLeads.map((lead) => (
                  <tr
                    key={lead.id}
                    className="hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-white">{lead.name}</p>
                      <p className="text-xs text-emerald-400 font-mono mt-0.5">
                        {lead.phone}
                      </p>
                      {lead.campaignName && (
                        <p className="text-[11px] text-slate-500 truncate max-w-[180px]">
                          {lead.campaignName}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1.5 max-w-[240px]">
                        {(lead.interestedBrands || [lead.primaryBrand]).map((b) => (
                          <BrandBadge key={b} name={b} size="xs" />
                        ))}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-md text-[11px] font-medium border whitespace-nowrap ${
                          lead.adSource === 'WhatsApp'
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                            : lead.adSource === 'Meta Lead Ad'
                            ? 'bg-blue-500/10 border-blue-500/30 text-blue-300'
                            : 'bg-slate-800 border-slate-700 text-slate-300'
                        }`}
                      >
                        {lead.adSource}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={lead.assignedEmployeeId || ''}
                        onChange={(e) => handleReassign(lead.id, e.target.value)}
                        className="bg-slate-950/70 border border-slate-700/70 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500 cursor-pointer max-w-[165px]"
                      >
                        <option value="">Unassigned</option>
                        {employees.map((emp) => (
                          <option key={emp.id} value={emp.id}>
                            {emp.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusSelect
                        value={lead.status}
                        onChange={(val) => handleStatusChange(lead.id, val)}
                      />
                    </td>
                    <td className="py-3.5 px-4 text-right text-xs text-slate-400 whitespace-nowrap">
                      {formatRelativeTime(lead.createdAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Manual Lead Modal */}
      <Modal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add Lead (Auto-Deduplicate & Round-Robin)"
        subtitle="Existing +91 numbers automatically append the new brand instead of duplicating."
      >
        <form onSubmit={handleAddLead} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={newLead.name}
                onChange={(e) => setNewLead({ ...newLead, name: e.target.value })}
                placeholder="Rahul Sharma"
                className="glass-input"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Phone (+91) *
              </label>
              <input
                type="text"
                required
                value={newLead.phone}
                onChange={(e) => setNewLead({ ...newLead, phone: e.target.value })}
                placeholder="9876543210"
                className="glass-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Email
              </label>
              <input
                type="email"
                value={newLead.email}
                onChange={(e) => setNewLead({ ...newLead, email: e.target.value })}
                placeholder="rahul@company.in"
                className="glass-input"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Company / Brand *
              </label>
              <select
                value={newLead.primaryBrand}
                onChange={(e) => setNewLead({ ...newLead, primaryBrand: e.target.value })}
                className="glass-input"
              >
                <option value="">Select or type brand</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Campaign Name
              </label>
              <input
                type="text"
                value={newLead.campaignName}
                onChange={(e) => setNewLead({ ...newLead, campaignName: e.target.value })}
                placeholder="Diwali Flash Offer"
                className="glass-input"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Ad Source
              </label>
              <select
                value={newLead.adSource}
                onChange={(e) => setNewLead({ ...newLead, adSource: e.target.value })}
                className="glass-input"
              >
                {AD_SOURCES.map((src) => (
                  <option key={src} value={src}>
                    {src}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setAddModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={savingLead} className="btn-primary">
              {savingLead ? 'Assigning...' : 'Save & Auto-Assign'}
            </button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
