import React from 'react';
import { LEAD_STATUSES } from '../lib/constants';

export const STATUS_STYLES = {
  New: 'bg-blue-500/15 text-blue-300 border-blue-500/40',
  Called: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/40',
  Interested: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  'Follow-up': 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  Closed: 'bg-teal-500/20 text-teal-200 border-teal-400/50',
  'Not Interested': 'bg-rose-500/15 text-rose-300 border-rose-500/40',
};

export default function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.New;
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap ${style}`}
    >
      {status}
    </span>
  );
}

export function StatusSelect({ value, onChange, disabled = false }) {
  const style = STATUS_STYLES[value] || STATUS_STYLES.New;
  return (
    <select
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      className={`rounded-full px-2.5 py-1 text-xs font-medium border bg-slate-950/90 focus:outline-none focus:ring-2 focus:ring-blue-500/40 cursor-pointer transition-all ${style}`}
    >
      {LEAD_STATUSES.map((s) => (
        <option key={s} value={s} className="bg-slate-900 text-slate-100">
          {s}
        </option>
      ))}
    </select>
  );
}
