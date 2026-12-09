/**
 * components/PickupCard.jsx
 * Card component used in Dashboard lists. Shows key pickup details.
 */

import React from 'react';
import { MapPin, Clock, Package, IndianRupee, ChevronRight, Navigation } from 'lucide-react';
import StatusBadge from './StatusBadge.jsx';

/**
 * Format paise to rupee string.
 * @param {number} amountMinor
 */
function formatAmount(amountMinor) {
  return (amountMinor / 100).toLocaleString('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  });
}

/**
 * Format a date string nicely.
 * @param {string} dateStr
 */
function formatDate(dateStr) {
  try {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      weekday: 'short',
    });
  } catch {
    return dateStr;
  }
}

/**
 * @param {{
 *   pickup: import('../lib/api.js').Pickup,
 *   variant: 'new' | 'active' | 'history',
 *   onAccept?: () => void,
 *   onDecline?: () => void,
 *   onViewDetail?: () => void,
 *   loading?: boolean,
 * }} props
 */
export default function PickupCard({
  pickup,
  variant,
  onAccept,
  onDecline,
  onViewDetail,
  loading = false,
}) {
  const addr = pickup.addressSnapshot ?? {};
  const itemCount = pickup.items?.length ?? 0;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-green-100 overflow-hidden mb-3 transition-shadow hover:shadow-md">
      {/* Header: status + amount */}
      <div className="flex items-center justify-between px-4 pt-3 pb-1">
        <StatusBadge status={pickup.status} size="sm" />
        <span className="font-bold text-green-700 text-sm">
          {formatAmount(pickup.totalAmountMinor)}
        </span>
      </div>

      {/* Address */}
      <div className="px-4 py-2">
        <div className="flex items-start gap-2">
          <MapPin size={15} className="text-green-600 mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold text-gray-800 text-sm leading-tight">
              {addr.label || 'Address'}
            </p>
            <p className="text-gray-500 text-xs mt-0.5 line-clamp-1">
              {addr.formatted || addr.line1 || '—'}
            </p>
          </div>
        </div>
      </div>

      {/* Meta row: date + slot + items */}
      <div className="flex items-center gap-3 px-4 pb-3 text-xs text-gray-500">
        <span className="flex items-center gap-1">
          <Clock size={12} />
          {formatDate(pickup.scheduledDate)}
        </span>
        <span className="text-gray-300">|</span>
        <span>{pickup.scheduledSlot}</span>
        <span className="text-gray-300">|</span>
        <span className="flex items-center gap-1">
          <Package size={12} />
          {itemCount} item{itemCount !== 1 ? 's' : ''}
        </span>
        {pickup.paymentMode === 'PAY_LATER' && (
          <>
            <span className="text-gray-300">|</span>
            <span className="text-amber-600 font-medium">Pay Later</span>
          </>
        )}
      </div>

      {/* Waste items preview */}
      {pickup.items?.length > 0 && (
        <div className="flex gap-1.5 px-4 pb-3 flex-wrap">
          {pickup.items.slice(0, 3).map((item, i) => (
            <span
              key={i}
              className="text-xs bg-green-50 text-green-700 border border-green-200 rounded-full px-2 py-0.5"
            >
              {item.wasteType ?? item.category ?? 'Item'} ×{item.quantity ?? 1}
            </span>
          ))}
          {pickup.items.length > 3 && (
            <span className="text-xs text-gray-400">+{pickup.items.length - 3} more</span>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="border-t border-gray-50 px-4 py-3 flex gap-2">
        {variant === 'new' && (
          <>
            <button
              onClick={onDecline}
              disabled={loading}
              className="flex-1 py-2 rounded-xl border border-gray-200 text-gray-600 text-sm font-medium hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              Decline
            </button>
            <button
              onClick={onAccept}
              disabled={loading}
              className="flex-[2] py-2 rounded-xl bg-green-600 text-white text-sm font-semibold hover:bg-green-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5"
            >
              {loading ? (
                <span className="flex items-center gap-1">
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Starting…
                </span>
              ) : (
                <>
                  <Navigation size={14} />
                  Accept &amp; Start Drive
                </>
              )}
            </button>
          </>
        )}

        {(variant === 'active' || variant === 'history') && (
          <button
            onClick={onViewDetail}
            className="flex-1 py-2 rounded-xl bg-green-50 text-green-700 text-sm font-semibold hover:bg-green-100 transition-colors flex items-center justify-center gap-1"
          >
            View Details
            <ChevronRight size={14} />
          </button>
        )}
      </div>
    </div>
  );
}
