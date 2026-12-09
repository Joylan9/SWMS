import React from 'react';
import { Loader2 } from 'lucide-react';

/**
 * Button — exact match of customer app design system.
 * variants: primary | accent | secondary | outline | danger | ghost | gold
 */
export function Button({ children, variant = 'primary', size = 'md', loading = false, pill = true, disabled, className = '', ...props }) {
  const base   = 'inline-flex items-center justify-center font-bold transition-all duration-200 active:scale-[0.98] select-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 min-h-[44px]';
  const sizes  = { sm: 'text-xs px-3.5 py-1.5 h-9 min-h-[36px]', md: 'text-sm px-5 py-2.5 h-11 min-h-[44px]', lg: 'text-base px-6 py-3.5 h-13 min-h-[50px]' };
  const vars   = {
    primary:   'bg-[#3E8E41] hover:bg-[#2E7031] text-white shadow-sm hover:shadow-md',
    accent:    'bg-[#8BC83F] hover:bg-[#7cb934] text-[#16181D] shadow-sm font-extrabold',
    secondary: 'bg-white hover:bg-[#F0EDE6] text-[#16181D] border border-[#E6E1D6]',
    outline:   'bg-transparent border-2 border-[#3E8E41] text-[#3E8E41] hover:bg-[#E8F5D8]',
    danger:    'bg-red-500 hover:bg-red-600 text-white',
    ghost:     'bg-transparent hover:bg-black/5 text-[#6B7280] hover:text-[#16181D]',
    gold:      'bg-[#F5C518] hover:bg-[#e0b212] text-[#16181D] font-extrabold shadow-sm',
  };
  return (
    <button disabled={disabled || loading} className={`${base} ${sizes[size]} ${vars[variant]} ${pill ? 'rounded-full' : 'rounded-2xl'} ${className}`} {...props}>
      {loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin shrink-0" /><span>Processing…</span></> : children}
    </button>
  );
}

/** Card — white rounded-3xl with cream border, matches customer app */
export function Card({ children, hover = false, className = '', ...props }) {
  return (
    <div className={`bg-white rounded-3xl border border-[#E6E1D6] p-5 sm:p-6 shadow-sm transition-all duration-200 ${hover ? 'hover:shadow-md hover:border-[#3E8E41]/30 hover:-translate-y-0.5' : ''} ${className}`} {...props}>
      {children}
    </div>
  );
}

/** Badge — matches customer app Badge */
export function Badge({ children, variant = 'neutral', size = 'sm', className = '' }) {
  const vs = {
    primary: 'bg-[#E8F5D8] text-[#2E7031] border-[#3E8E41]/20',
    accent:  'bg-[#8BC83F]/20 text-[#2E7031] border-[#8BC83F]/30',
    gold:    'bg-[#F5C518]/20 text-[#856404] border-[#F5C518]/40',
    neutral: 'bg-gray-100 text-[#6B7280] border-gray-200',
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    warning: 'bg-amber-50 text-amber-700 border-amber-200',
    danger:  'bg-red-50 text-red-700 border-red-200',
    info:    'bg-blue-50 text-blue-700 border-blue-200',
  };
  const ss = size === 'sm' ? 'text-xs px-2.5 py-0.5' : 'text-sm px-3 py-1';
  return (
    <span className={`inline-flex items-center font-bold rounded-full border ${vs[variant]} ${ss} ${className}`}>
      {children}
    </span>
  );
}

/** StatusBadge — matches customer app exactly */
export function StatusBadge({ status }) {
  switch (status) {
    case 'REQUESTED':  return <Badge variant="neutral">Requested</Badge>;
    case 'ASSIGNED':   return <Badge variant="info">Assigned</Badge>;
    case 'ACCEPTED':   return <Badge variant="primary">Accepted</Badge>;
    case 'EN_ROUTE':
      return <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-blue-100 text-blue-800 border border-blue-300 animate-pulse"><span className="w-2 h-2 rounded-full bg-blue-600 animate-ping" />En Route</span>;
    case 'ARRIVED':
      return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black bg-[#E8F5D8] text-[#2E7031] border border-[#3E8E41]">📍 Arrived</span>;
    case 'COLLECTING': return <Badge variant="accent">Collecting</Badge>;
    case 'COLLECTED':  return <Badge variant="accent">Collected</Badge>;
    case 'VERIFIED':   return <Badge variant="success">PIN Verified</Badge>;
    case 'COMPLETED':  return <Badge variant="success">Completed</Badge>;
    case 'CANCELLED':  return <Badge variant="danger">Cancelled</Badge>;
    case 'MISSED':     return <Badge variant="danger">Missed</Badge>;
    default:           return <Badge variant="neutral">{status}</Badge>;
  }
}

/** Modal — identical look to customer app (bottom sheet mobile, center dialog desktop) */
export function Modal({ isOpen, onClose, title, children, maxWidth = 'lg' }) {
  React.useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  if (!isOpen) return null;

  const mw = { sm: 'sm:max-w-sm', md: 'sm:max-w-md', lg: 'sm:max-w-lg', xl: 'sm:max-w-xl' }[maxWidth];
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div onClick={onClose} className="fixed inset-0 bg-black/50 backdrop-blur-sm" />
      <div className={`relative w-full ${mw} bg-white rounded-t-3xl sm:rounded-3xl border border-[#E6E1D6] shadow-2xl max-h-[92vh] sm:max-h-[85vh] flex flex-col z-10 overflow-hidden`}>
        <div className="w-12 h-1.5 bg-gray-300 rounded-full mx-auto mt-3 mb-1 sm:hidden shrink-0" />
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E6E1D6] shrink-0">
          <h3 className="text-lg font-black text-[#16181D] tracking-tight">{title}</h3>
          <button onClick={onClose} className="w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500 transition-colors">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <div className="p-6 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}

/** OfflineBanner */
export function OfflineBanner() {
  const [online, setOnline] = React.useState(navigator.onLine);
  React.useEffect(() => {
    const on  = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);
  if (online) return null;
  return (
    <div className="bg-[#1A1B20] text-amber-300 px-4 py-2 text-xs font-bold flex items-center justify-center gap-2 sticky top-0 z-50 shadow-md">
      <svg className="w-4 h-4 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 5.636a9 9 0 010 12.728M15.536 8.464a5 5 0 010 7.072M12 12h.01M8.464 15.536a5 5 0 010-7.072M5.636 18.364a9 9 0 010-12.728" /></svg>
      You are currently offline. Pickups will sync once connection is restored.
    </div>
  );
}

