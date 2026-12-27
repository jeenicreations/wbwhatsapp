import React, { useEffect, useMemo, useState } from 'react';
import {
  Phone,
  MessageCircle,
  StickyNote,
  Search,
  Send,
  Clock,
  Sparkles,
} from 'lucide-react';
import Layout from '../components/Layout';
import BrandBadge from '../components/BrandBadge';
import StatusBadge, { STATUS_STYLES } from '../components/StatusBadge';
import Modal from '../components/Modal';
import { useToast } from '../components/Toast';
import { useAuth } from '../contexts/AuthContext';
import { LEAD_STATUSES } from '../lib/seedData';
import {
  buildTelHref,
  buildWhatsAppHref,
  formatRelativeTime,
  formatDateTime,
} from '../lib/phone';
import {
  subscribeLeads,
  updateLeadStatus,
  addLeadNote,
} from '../services/dataService';

export default function EmployeePortal() {
  const { profile, user } = useAuth();
  const { pushToast } = useToast();

  const employeeId = profile?.id || user?.uid;
  const [leads, setLeads] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Follow-up Note Modal
  const [activeLead, setActiveLead] = useState(null);
  const [noteInput, setNoteInput] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  useEffect(() => {
    if (!employeeId) return;
    // If Admin previews /employee in demo mode without assigned leads, show emp-01's leads
    const targetId =
      profile?.role === 'admin' && employeeId === 'emp-admin' ? 'emp-01' : employeeId;
    return subscribeLeads(setLeads, { employeeId: targetId });
  }, [employeeId, profile?.role]);

  const filteredLeads = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return leads.filter((l) => {
      if (statusFilter !== 'ALL' && l.status !== statusFilter) return false;
      if (q) {
        const hay = `${l.name} ${l.phone} ${(l.interestedBrands || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [leads, searchTerm, statusFilter]);

  const stats = useMemo(
    () => ({
      total: leads.length,
      newCount: leads.filter((l) => l.status === 'New').length,
      hotCount: leads.filter(
        (l) => l.status === 'Interested' || l.status === 'Follow-up'
      ).length,
      closed: leads.filter((l) => l.status === 'Closed').length,
    }),
    [leads]
  );

  const handleStatusPill = async (leadId, status) => {
    try {
      await updateLeadStatus(leadId, status);
      pushToast(`Marked as ${status}`);
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!activeLead || !noteInput.trim()) return;
    setSavingNote(true);
    try {
      await addLeadNote(activeLead.id, noteInput, profile?.name || 'Employee');
      setActiveLead((prev) =>
        prev
          ? {
              ...prev,
              notes: [
                ...(prev.notes || []),
                {
                  text: noteInput.trim(),
                  addedBy: profile?.name || 'Employee',
                  timestamp: new Date().toISOString(),
                },
              ],
            }
          : prev
      );
      setNoteInput('');
      pushToast('Follow-up note saved.');
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setSavingNote(false);
    }
  };

  return (
    <Layout
      title={`My Leads — ${profile?.name || 'Employee'}`}
      subtitle="Mobile-first calling desk • Only your assigned leads are visible here"
    >
      {/* Compact Stats Bar */}
      <div className="grid grid-cols-4 gap-2.5 mb-4">
        {[
          { label: 'Total', val: stats.total, color: 'text-white' },
          { label: 'New', val: stats.newCount, color: 'text-blue-400' },
          { label: 'Hot', val: stats.hotCount, color: 'text-emerald-400' },
          { label: 'Closed', val: stats.closed, color: 'text-teal-300' },
        ].map((s) => (
          <div key={s.label} className="glass-card p-3 text-center">
            <p className={`text-xl font-bold ${s.color}`}>{s.val}</p>
            <p className="text-[11px] text-slate-400">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Search & Status Filter Pills */}
      <div className="glass-card p-3.5 mb-5 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search lead name, +91 number, or brand..."
            className="glass-input pl-10 py-2"
          />
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            onClick={() => setStatusFilter('ALL')}
            className={`px-3 py-1 rounded-full text-xs font-medium border shrink-0 ${
              statusFilter === 'ALL'
                ? 'bg-blue-500/25 border-blue-400 text-white'
                : 'bg-slate-950/60 border-slate-800 text-slate-400'
            }`}
          >
            All ({leads.length})
          </button>
          {LEAD_STATUSES.map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1 rounded-full text-xs font-medium border shrink-0 ${
                statusFilter === st
                  ? 'bg-blue-500/25 border-blue-400 text-white'
                  : 'bg-slate-950/60 border-slate-800 text-slate-400'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Card List of Assigned Leads */}
      {filteredLeads.length === 0 ? (
        <div className="glass-card p-10 text-center">
          <Sparkles className="w-8 h-8 text-blue-400 mx-auto mb-2" />
          <p className="text-slate-300 font-medium">No leads match your filter right now.</p>
          <p className="text-xs text-slate-500 mt-1">
            New Meta Ads leads assigned via Round-Robin will appear here instantly.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredLeads.map((lead) => (
            <div key={lead.id} className="glass-card p-4 flex flex-col gap-3.5">
              {/* Header */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-white truncate">{lead.name}</h3>
                  <p className="text-xs font-mono text-emerald-400 mt-0.5">{lead.phone}</p>
                </div>
                <StatusBadge status={lead.status} />
              </div>

              {/* Brand Badges + Timestamp */}
              <div className="flex flex-wrap items-center gap-1.5">
                {(lead.interestedBrands || [lead.primaryBrand]).map((b) => (
                  <BrandBadge key={b} name={b} size="xs" />
                ))}
                <span className="ml-auto text-[11px] text-slate-500 inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {formatRelativeTime(lead.createdAt)}
                </span>
              </div>

              {/* Latest Note Preview */}
              {lead.notes?.length > 0 && (
                <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/70 text-xs text-slate-300">
                  <span className="text-slate-500 font-medium">Latest: </span>
                  {lead.notes[lead.notes.length - 1].text}
                </div>
              )}

              {/* One-Tap Action Buttons */}
              <div className="grid grid-cols-2 gap-2">
                <a
                  href={buildTelHref(lead.phone)}
                  className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 active:scale-[0.98] transition-all"
                >
                  <Phone className="w-4 h-4" /> Call Now
                </a>
                <a
                  href={buildWhatsAppHref(lead.phone, {
                    name: lead.name,
                    companyName: lead.primaryBrand || lead.interestedBrands?.[0] || 'our team',
                  })}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 active:scale-[0.98] transition-all"
                >
                  <MessageCircle className="w-4 h-4" /> WhatsApp Chat
                </a>
              </div>

              {/* Quick Status Update Pills */}
              <div className="pt-2 border-t border-slate-800/70">
                <div className="flex flex-wrap gap-1.5">
                  {LEAD_STATUSES.map((st) => {
                    const active = lead.status === st;
                    return (
                      <button
                        key={st}
                        onClick={() => handleStatusPill(lead.id, st)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-all ${
                          active
                            ? STATUS_STYLES[st]
                            : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {st}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Follow-up Notes Trigger */}
              <button
                onClick={() => setActiveLead(lead)}
                className="btn-secondary text-xs py-2 w-full"
              >
                <StickyNote className="w-3.5 h-3.5 text-amber-400" />
                Follow-up Notes ({lead.notes?.length || 0})
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Follow-up Notes Modal */}
      <Modal
        isOpen={Boolean(activeLead)}
        onClose={() => {
          setActiveLead(null);
          setNoteInput('');
        }}
        title={activeLead ? `Notes — ${activeLead.name}` : 'Notes'}
        subtitle={activeLead ? `${activeLead.phone} • ${activeLead.primaryBrand}` : ''}
      >
        <div className="space-y-4">
          <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
            {activeLead?.notes?.length ? (
              [...activeLead.notes].reverse().map((n, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs"
                >
                  <p className="text-slate-100 leading-relaxed">{n.text}</p>
                  <p className="text-[11px] text-slate-500 mt-1.5">
                    {n.addedBy} • {formatDateTime(n.timestamp)}
                  </p>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400 text-center py-4">
                No follow-up notes yet. Add your call outcome below.
              </p>
            )}
          </div>

          <form onSubmit={handleAddNote} className="flex gap-2">
            <input
              type="text"
              required
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="e.g., Called, asked for demo tomorrow 4 PM..."
              className="glass-input flex-1"
            />
            <button type="submit" disabled={savingNote} className="btn-primary shrink-0">
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </Modal>
    </Layout>
  );
}
