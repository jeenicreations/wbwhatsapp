import React from 'react';
import { getBrandColor } from '../lib/constants';

export default function BrandBadge({ name, size = 'sm' }) {
  const color = getBrandColor(name);
  const pad = size === 'xs' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-medium whitespace-nowrap border ${pad}`}
      style={{
        backgroundColor: `${color}1A`,
        borderColor: `${color}45`,
        color: '#F1F5F9',
      }}
    >
      <span
        className="w-1.5 h-1.5 rounded-full shrink-0"
        style={{ backgroundColor: color }}
      />
      {name}
    </span>
  );
}
