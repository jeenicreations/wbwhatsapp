import React, { useEffect, useMemo, useState } from 'react';
import {
  Send,
  Upload,
  Image as ImageIcon,
  Video,
  FileText,
  Type,
  Users,
  CalendarClock,
  ExternalLink,
  CheckCheck,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import Layout from '../components/Layout';
import { useToast } from '../components/Toast';
import { LEAD_STATUSES } from '../lib/constants';
import { formatDateTime, normalizeIndianPhone } from '../lib/phone';
import {
  subscribeCompanies,
  subscribeLeads,
  subscribeBroadcasts,
  uploadBroadcastMedia,
  createAndSendBroadcast,
} from '../services/dataService';

const TEMPLATE_TYPES = [
  { id: 'text', label: 'Text Price Update', icon: Type },
  { id: 'image', label: 'Image Offer', icon: ImageIcon },
  { id: 'video', label: 'Promotional Video', icon: Video },
  { id: 'document', label: 'Document / PDF', icon: FileText },
];

export default function BroadcastStudio() {
  const { pushToast } = useToast();

  const [companies, setCompanies] = useState([]);
  const [leads, setLeads] = useState([]);
  const [broadcasts, setBroadcasts] = useState([]);

  // Composer State
  const [title, setTitle] = useState('');
  const [selectedBrands, setSelectedBrands] = useState(['ALL']);
  const [selectedStatuses, setSelectedStatuses] = useState(['Interested', 'Follow-up']);
  const [messageType, setMessageType] = useState('image');
  const [templateName, setTemplateName] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [todayPrice, setTodayPrice] = useState('');
  const [offerLink, setOfferLink] = useState('');
  const [bodyText, setBodyText] = useState(
    "Hi {{1}}! Today's exclusive price for {{2}} is just {{3}}. Reply YES to claim your slot."
  );
  const [scheduledAt, setScheduledAt] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const u1 = subscribeCompanies(setCompanies);
    const u2 = subscribeLeads(setLeads);
    const u3 = subscribeBroadcasts(setBroadcasts);
    return () => {
      u1();
      u2();
      u3();
    };
  }, []);

  // Real-time unique recipient count
  const matchedAudience = useMemo(() => {
    const uniquePhones = new Set();
    leads.forEach((lead) => {
      const phone = normalizeIndianPhone(lead.phone);
      if (!phone) return;
      const brandMatch =
        selectedBrands.includes('ALL') ||
        (lead.interestedBrands || []).some((b) => selectedBrands.includes(b)) ||
        selectedBrands.includes(lead.primaryBrand);
      const statusMatch =
        selectedStatuses.includes('ALL') || selectedStatuses.includes(lead.status);
      if (brandMatch && statusMatch) uniquePhones.add(phone);
    });
    return uniquePhones.size;
  }, [leads, selectedBrands, selectedStatuses]);

  const toggleBrand = (name) => {
    if (name === 'ALL') {
      setSelectedBrands(['ALL']);
      return;
    }
    setSelectedBrands((prev) => {
      const clean = prev.filter((b) => b !== 'ALL');
      const next = clean.includes(name)
        ? clean.filter((b) => b !== name)
        : [...clean, name];
      return next.length ? next : ['ALL'];
    });
  };

  const toggleStatus = (st) => {
    if (st === 'ALL') {
      setSelectedStatuses(['ALL']);
      return;
    }
    setSelectedStatuses((prev) => {
      const clean = prev.filter((s) => s !== 'ALL');
      const next = clean.includes(st) ? clean.filter((s) => s !== st) : [...clean, st];
      return next.length ? next : ['ALL'];
    });
  };

  const handleMediaUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadPct(0);
    try {
      const url = await uploadBroadcastMedia(file, setUploadPct);
      setMediaUrl(url);
      pushToast('Media uploaded & public HTTPS URL generated.');
    } catch (err) {
      pushToast(`Upload failed: ${err.message}`, 'error');
    } finally {
      setUploading(false);
    }
  };

  const previewBrand = selectedBrands.includes('ALL')
    ? companies[0]?.name || 'Your Brand'
    : selectedBrands[0];

  const renderedPreview = useMemo(() => {
    return bodyText
      .replace(/\{\{1\}\}/g, '{{Lead_Name}}')
      .replace(/\{\{2\}\}/g, previewBrand)
      .replace(/\{\{3\}\}/g, todayPrice || '{{Today_Price}}');
  }, [bodyText, previewBrand, todayPrice]);

  const handleLaunch = async () => {
    if (!title.trim()) {
      pushToast('Please enter a campaign title.', 'error');
      return;
    }
    if (matchedAudience === 0) {
      pushToast('No unique leads match the selected brands & statuses.', 'error');
      return;
    }

    setSending(true);
    try {
      await createAndSendBroadcast(
        {
          title: title.trim(),
          targetBrands: selectedBrands,
          targetStatuses: selectedStatuses,
          messageType,
          mediaUrl: messageType === 'text' ? '' : mediaUrl,
          templateName: templateName.trim(),
          bodyText,
          variables: { todayPrice, offerLink },
          scheduledAt: scheduledAt || null,
        },
        matchedAudience
      );
      pushToast(
        scheduledAt
          ? `Broadcast scheduled for ${matchedAudience} recipients.`
          : `Broadcast launched to ${matchedAudience} unique numbers!`
      );
      setScheduledAt('');
    } catch (err) {
      pushToast(err.message || 'Broadcast failed to launch.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <Layout
      title="WhatsApp Broadcast Studio"
      subtitle="Target 1, multiple, or all 20+ brands with live mobile preview & Meta Cloud API templates"
    >
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Composer Column */}
        <div className="xl:col-span-7 space-y-5">
          {/* 1. Target Audience Selector */}
          <div className="glass-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-400" />
                1. Target Audience Selector
              </h3>
              <div className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-xs font-semibold text-emerald-300">
                Will send to {matchedAudience.toLocaleString('en-IN')} unique numbers
              </div>
            </div>

            <div>
              <p className="text-[11px] font-medium text-slate-400 mb-2">
                Select Companies (1, Multiple, or ALL {companies.length}):
              </p>
              <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pr-1">
                <button
                  onClick={() => toggleBrand('ALL')}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition-all ${
                    selectedBrands.includes('ALL')
                      ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  ALL 20+ Brands
                </button>
                {companies.map((c) => {
                  const active = selectedBrands.includes(c.name);
                  return (
                    <button
                      key={c.id}
                      onClick={() => toggleBrand(c.name)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-all ${
                        active
                          ? 'bg-blue-500/25 border-blue-400 text-blue-100'
                          : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {c.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-[11px] font-medium text-slate-400 mb-2">
                Filter by Lead Status:
              </p>
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => toggleStatus('ALL')}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                    selectedStatuses.includes('ALL')
                      ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400'
                  }`}
                >
                  All Statuses
                </button>
                {LEAD_STATUSES.map((st) => {
                  const active = selectedStatuses.includes(st);
                  return (
                    <button
                      key={st}
                      onClick={() => toggleStatus(st)}
                      className={`px-3 py-1 rounded-full text-xs font-medium border ${
                        active
                          ? 'bg-blue-500/25 border-blue-400 text-blue-100'
                          : 'bg-slate-950/60 border-slate-800 text-slate-400'
                      }`}
                    >
                      {st}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 2. Message Composer */}
          <div className="glass-card p-5 space-y-4">
            <h3 className="text-sm font-bold text-white">2. Message Composer</h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {TEMPLATE_TYPES.map((t) => {
                const Icon = t.icon;
                const active = messageType === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setMessageType(t.id)}
                    className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border text-xs font-medium transition-all ${
                      active
                        ? 'bg-gradient-to-br from-blue-600/25 to-emerald-500/20 border-blue-400/60 text-white'
                        : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="text-center leading-tight">{t.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Offer / Campaign Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="glass-input"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Approved Meta Template Name
                </label>
                <input
                  type="text"
                  value={templateName}
                  onChange={(e) => setTemplateName(e.target.value)}
                  placeholder="daily_price_offer_v2"
                  className="glass-input font-mono text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Today's Price (₹) — <code className="text-emerald-400">{'{{3}}'}</code>
                </label>
                <input
                  type="text"
                  value={todayPrice}
                  onChange={(e) => setTodayPrice(e.target.value)}
                  placeholder="₹2,999"
                  className="glass-input"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  CTA Button Link
                </label>
                <input
                  type="url"
                  value={offerLink}
                  onChange={(e) => setOfferLink(e.target.value)}
                  placeholder="https://nexuslead.in/offer"
                  className="glass-input"
                />
              </div>
            </div>

            {messageType !== 'text' && (
              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-300">
                  Media Upload (Firebase Storage → Public HTTPS URL)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    value={mediaUrl}
                    onChange={(e) => setMediaUrl(e.target.value)}
                    placeholder="https://... (auto-filled on upload)"
                    className="glass-input text-xs flex-1"
                  />
                  <label className="btn-secondary text-xs cursor-pointer shrink-0">
                    {uploading ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" /> {uploadPct}%
                      </>
                    ) : (
                      <>
                        <Upload className="w-3.5 h-3.5" /> Upload {messageType}
                      </>
                    )}
                    <input
                      type="file"
                      className="hidden"
                      accept={
                        messageType === 'image'
                          ? 'image/*'
                          : messageType === 'video'
                          ? 'video/*'
                          : '.pdf,.doc,.docx'
                      }
                      onChange={handleMediaUpload}
                    />
                  </label>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Message Body — Supports{' '}
                <code className="text-blue-400">{'{{1}}'}</code> Name,{' '}
                <code className="text-blue-400">{'{{2}}'}</code> Brand,{' '}
                <code className="text-blue-400">{'{{3}}'}</code> Price
              </label>
              <textarea
                rows={4}
                value={bodyText}
                onChange={(e) => setBodyText(e.target.value)}
                className="glass-input resize-none"
              />
            </div>

            <div className="pt-2 border-t border-slate-800/80 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end justify-between">
              <div className="sm:w-60">
                <label className="block text-[11px] font-medium text-slate-400 mb-1 flex items-center gap-1">
                  <CalendarClock className="w-3.5 h-3.5" /> Schedule (optional)
                </label>
                <input
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  className="glass-input py-2 text-xs"
                />
              </div>

              <button
                onClick={handleLaunch}
                disabled={sending || matchedAudience === 0}
                className="btn-primary px-6 py-3"
              >
                {sending ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Sending...
                  </>
                ) : scheduledAt ? (
                  <>
                    <CalendarClock className="w-4 h-4" /> Schedule Broadcast
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" /> Send Now ({matchedAudience})
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Live WhatsApp Mobile Preview */}
        <div className="xl:col-span-5 xl:sticky xl:top-24">
          <div className="glass-card p-5">
            <h3 className="text-sm font-bold text-white mb-4">
              Live WhatsApp Mobile Preview
            </h3>

            {/* Phone Mockup Frame */}
            <div className="mx-auto max-w-[330px] rounded-[2.2rem] border-[6px] border-slate-800 bg-[#0b141a] shadow-2xl overflow-hidden">
              {/* WA Top Bar */}
              <div className="bg-[#1f2c34] px-4 py-3 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-400 to-blue-500 flex items-center justify-center text-xs font-bold text-slate-950">
                  {previewBrand.charAt(0)}
                </div>
                <div>
                  <p className="text-xs font-semibold text-white flex items-center gap-1">
                    {previewBrand}
                    <span className="inline-block w-3 h-3 rounded-full bg-emerald-400 text-[8px] text-slate-950 font-bold text-center leading-3">
                      ✓
                    </span>
                  </p>
                  <p className="text-[10px] text-emerald-400">Official Business Account</p>
                </div>
              </div>

              {/* WA Chat Area */}
              <div className="wa-bg p-3.5 min-h-[340px] flex flex-col justify-start">
                <div className="bg-[#005c4b] text-slate-100 rounded-xl rounded-tl-sm shadow-md overflow-hidden max-w-[92%]">
                  {messageType === 'image' && mediaUrl && (
                    <img
                      src={mediaUrl}
                      alt="Broadcast preview"
                      className="w-full h-36 object-cover"
                    />
                  )}
                  {messageType === 'video' && (
                    <div className="w-full h-36 bg-slate-900 flex flex-col items-center justify-center text-slate-300 gap-1">
                      <Video className="w-8 h-8 text-emerald-400" />
                      <span className="text-[11px]">Promotional Video Header</span>
                    </div>
                  )}
                  {messageType === 'document' && (
                    <div className="m-2 p-2.5 rounded-lg bg-slate-900/60 flex items-center gap-2.5">
                      <FileText className="w-6 h-6 text-rose-400 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold truncate">
                          {title.replace(/\s+/g, '_')}.pdf
                        </p>
                        <p className="text-[10px] text-slate-400">PDF Document</p>
                      </div>
                    </div>
                  )}

                  <div className="p-3">
                    <p className="text-[12.5px] leading-relaxed whitespace-pre-wrap">
                      {renderedPreview}
                    </p>
                    <div className="flex items-center justify-end gap-1 mt-1.5 text-[10px] text-emerald-200/80">
                      <span>12:04 PM</span>
                      <CheckCheck className="w-3.5 h-3.5 text-sky-300" />
                    </div>
                  </div>

                  {offerLink && (
                    <a
                      href={offerLink}
                      target="_blank"
                      rel="noreferrer"
                      className="border-t border-emerald-400/20 py-2 px-3 flex items-center justify-center gap-1.5 text-xs font-medium text-sky-300 hover:bg-black/15"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Claim Offer Now
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Broadcast History Table */}
      <div className="glass-card mt-6 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800/80">
          <h3 className="text-sm font-bold text-white">Broadcast History & Analytics</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-950/60 border-b border-slate-800/80 text-[11px] uppercase tracking-wider text-slate-400">
                <th className="py-3 px-4 font-semibold">Campaign</th>
                <th className="py-3 px-4 font-semibold">Type & Target</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-center">Sent</th>
                <th className="py-3 px-4 font-semibold text-center">Delivered</th>
                <th className="py-3 px-4 font-semibold text-center">Read</th>
                <th className="py-3 px-4 font-semibold text-center">Failed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50 text-sm">
              {broadcasts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-14 text-center">
                    <p className="text-sm font-semibold text-slate-200">
                      No data yet — no broadcasts sent
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Your live WhatsApp broadcast campaigns and delivery metrics will appear here.
                    </p>
                  </td>
                </tr>
              ) : broadcasts.map((bc) => (
                <tr key={bc.id} className="hover:bg-slate-800/30">
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-white">{bc.title}</p>
                    <p className="text-[11px] text-slate-400">
                      {formatDateTime(bc.createdAt)} • Template:{' '}
                      <span className="font-mono text-blue-300">{bc.templateName || 'direct'}</span>
                    </p>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-300">
                    <span className="uppercase font-semibold text-emerald-400">
                      {bc.messageType}
                    </span>{' '}
                    • {(bc.targetBrands || []).join(', ')}
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                        bc.status === 'Completed'
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                          : bc.status === 'Sending'
                          ? 'bg-blue-500/15 text-blue-300 border-blue-500/30'
                          : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                      }`}
                    >
                      {bc.status === 'Sending' && <Loader2 className="w-3 h-3 animate-spin" />}
                      {bc.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-center font-semibold text-white">
                    {bc.stats?.sent ?? 0}
                  </td>
                  <td className="py-3.5 px-4 text-center text-emerald-300 font-medium">
                    {bc.stats?.delivered ?? 0}
                  </td>
                  <td className="py-3.5 px-4 text-center text-sky-300 font-medium">
                    {bc.stats?.read ?? 0}
                  </td>
                  <td className="py-3.5 px-4 text-center text-rose-400 font-medium">
                    {(bc.stats?.failed ?? 0) > 0 ? (
                      <span className="inline-flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" /> {bc.stats.failed}
                      </span>
                    ) : (
                      0
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}
