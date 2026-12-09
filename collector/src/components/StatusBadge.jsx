/**
 * components/StatusBadge.jsx
 * Visual pill badge showing a pickup's current status with color coding.
 */

import React from 'react';

const STATUS_CONFIG = {
  REQUESTED:  { label: 'Requested',  bg: 'bg-gray-100',   text: 'text-gray-600',   emoji: '📋' },
  ASSIGNED:   { label: 'Assigned',   bg: 'bg-blue-100',   text: 'text-blue-700',   emoji: '📌' },
  ACCEPTED:   { label: 'Accepted',   bg: 'bg-indigo-100', text: 'text-indigo-700', emoji: '✅' },
  EN_ROUTE:   { label: 'En Route',   bg: 'bg-amber-100',  text: 'text-amber-700',  emoji: '🚛' },
  ARRIVED:    { label: 'Arrived',    bg: 'bg-orange-100', text: 'text-orange-700', emoji: '📍' },
  COLLECTING: { label: 'Collecting', bg: 'bg-purple-100', text: 'text-purple-700', emoji: '♻️' },
  COLLECTED:  { label: 'Collected',  bg: 'bg-cyan-100',   text: 'text-cyan-700',   emoji: '📦' },
  VERIFIED:   { label: 'Verified',   bg: 'bg-teal-100',   text: 'text-teal-700',   emoji: '🔐' },
  COMPLETED:  { label: 'Completed',  bg: 'bg-green-100',  text: 'text-green-700',  emoji: '🎉' },
  MISSED:     { label: 'Missed',     bg: 'bg-red-100',    text: 'text-red-600',    emoji: '❌' },
  CANCELLED:  { label: 'Cancelled',  bg: 'bg-rose-100',   text: 'text-rose-600',   emoji: '🚫' },
};

/**
 * @param {{ status: string, size?: 'sm' | 'md' | 'lg', showEmoji?: boolean }} props
 */
export default function StatusBadge({ status, size = 'md', showEmoji = true }) {
  const config = STATUS_CONFIG[status] ?? {
    label: status,
    bg: 'bg-gray-100',
    text: 'text-gray-600',
    emoji: '❓',
  };

  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-sm px-2.5 py-1',
    lg: 'text-base px-3 py-1.5',
  }[size];

  return (
    <span
      className={`inline-flex items-center gap-1 font-semibold rounded-full ${config.bg} ${config.text} ${sizeClasses}`}
    >
      {showEmoji && <span aria-hidden="true">{config.emoji}</span>}
      {config.label}
    </span>
  );
}
