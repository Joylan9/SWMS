import React from 'react';
import { Loader2, X } from 'lucide-react';
import { useDialog } from '../hooks/useDialog.js';

/** Button: variants primary | accent | secondary | outline | danger | ghost */
export function Button({ children, variant = 'primary', size = 'md', loading = false, pill = false, disabled, className = '', ...props }) {
  const base   = 'inline-flex items-center justify-center font-semibold transition-colors duration-150 select-none disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px]';
  const sizes  = { sm: 'text-xs px-3.5 py-1.5 h-9 min-h-[36px]', md: 'text-sm px-5 py-2.5 h-11 min-h-[44px]', lg: 'text-base px-6 py-3.5 min-h-[50px]' };
  const vars   = {
    primary:   'bg-[#0E7C57] hover:bg-[#095C41] text-white',
    accent:    'bg-[#D8B25C] hover:bg-[#C79F48] text-[#0F1B15]',
    secondary: 'bg-white hover:bg-[#F6F2E9] text-[#0F1B15] border border-[#E7DFCD]',
    outline:   'bg-transparent border border-[#0E7C57] text-[#0E7C57] hover:bg-[#E4F1EA]',
    danger:    'bg-red-700 hover:bg-red-800 text-white',
    ghost:     'bg-transparent hover:bg-black/5 text-[#5C6A62] hover:text-[#0F1B15]',
    gold:      'bg-[#D8B25C] hover:bg-[#C79F48] text-[#0F1B15]',
  };
  return (
    <button disabled={disabled || loading} className={`${base} ${sizes[size]} ${vars[variant]} ${pill ? 'rounded-full' : 'rounded-lg'} ${className}`} {...props}>
      {loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin shrink-0" aria-hidden /><span>Please wait</span></> : children}
    </button>
  );
}

export function Card({ children, hover = false, className = '', ...props }) {
  return (
    <div className={`bg-white rounded-2xl border border-[#E7DFCD] p-5 sm:p-6 transition-colors duration-150 ${hover ? 'hover:border-[#0E7C57]/40' : ''} ${className}`} {...props}>
      {children}
    </div>
  );
}

export function Badge({ children, variant = 'neutral', size = 'sm', className = '' }) {
  const vs = {
    primary: 'bg-[#E4F1EA] text-[#095C41] border-[#0E7C57]/20',
    accent:  'bg-[#D8B25C]/20 text-[#6b5214] border-[#D8B25C]/40',
    gold:    'bg-[#D8B25C]/20 text-[#6b5214] border-[#D8B25C]/40',
    neutral: 'bg-gray-100 text-[#5C6A62] border-gray-200',
    success: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    warning: 'bg-amber-50 text-amber-800 border-amber-200',
    danger:  'bg-red-50 text-red-800 border-red-200',
    info:    'bg-blue-50 text-blue-800 border-blue-200',
  };
  const ss = size === 'sm' ? 'text-xs px-2.5 py-0.5' : 'text-sm px-3 py-1';
  return (
    <span className={`inline-flex items-center font-semibold rounded-full border ${vs[variant]} ${ss} ${className}`}>
      {children}
    </span>
  );
}

const STATUS_LABELS = {
  REQUESTED: ['Requested', 'neutral'],
  ASSIGNED: ['Assigned', 'info'],
  ACCEPTED: ['Accepted', 'primary'],
  EN_ROUTE: ['En route', 'warning'],
  ARRIVED: ['Arrived', 'primary'],
  COLLECTING: ['Collecting', 'accent'],
  COLLECTED: ['Collected', 'accent'],
  VERIFIED: ['PIN verified', 'success'],
  COMPLETED: ['Completed', 'success'],
  CANCELLED: ['Cancelled', 'danger'],
  MISSED: ['Missed', 'danger'],
};

export function StatusBadge({ status }) {
  const [label, variant] = STATUS_LABELS[status] || [status, 'neutral'];
  return <Badge variant={variant}>{label}</Badge>;
}

/** Bottom sheet on mobile, centred dialog on desktop. Focus is trapped, Escape closes. */
export function Modal({ isOpen, onClose, title, children, maxWidth = 'lg' }) {
  const panel = React.useRef(null);
  useDialog(panel, isOpen, onClose);
  React.useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  if (!isOpen) return null;

  const mw = { sm: 'sm:max-w-sm', md: 'sm:max-w-md', lg: 'sm:max-w-lg', xl: 'sm:max-w-xl' }[maxWidth];
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div onClick={onClose} aria-hidden="true" className="fixed inset-0 bg-black/50" />
      <div ref={panel} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} className={`relative w-full ${mw} bg-white rounded-t-2xl sm:rounded-2xl border border-[#E7DFCD] max-h-[92vh] sm:max-h-[85vh] flex flex-col z-10 overflow-hidden`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E7DFCD] shrink-0">
          <h3 className="text-lg font-semibold text-[#0F1B15]">{title}</h3>
          <button onClick={onClose} aria-label="Close" className="w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600 transition-colors">
            <X className="w-4 h-4" aria-hidden />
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
    <div role="status" className="bg-[#0A1510] text-amber-300 px-4 py-2 text-xs font-semibold flex items-center justify-center gap-2 sticky top-0 z-50">
      <svg className="w-4 h-4 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 5.636a9 9 0 010 12.728M15.536 8.464a5 5 0 010 7.072M12 12h.01M8.464 15.536a5 5 0 010-7.072M5.636 18.364a9 9 0 010-12.728" /></svg>
      You are currently offline. Pickups will sync once connection is restored.
    </div>
  );
}

