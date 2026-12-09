import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const add = useCallback(({ type = 'info', title, message }) => {
    const id = Math.random().toString(36).slice(2, 9);
    setToasts((p) => [...p, { id, type, title, message }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 4500);
  }, []);

  const remove = (id) => setToasts((p) => p.filter((t) => t.id !== id));

  return (
    <ToastContext.Provider value={{
      toast:   add,
      success: (title, message) => add({ type: 'success', title, message }),
      error:   (title, message) => add({ type: 'error',   title, message }),
      info:    (title, message) => add({ type: 'info',    title, message }),
    }}>
      {children}
      <div aria-live="polite" className="fixed top-4 right-4 left-4 sm:left-auto sm:w-96 z-[60] flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.type === 'error' ? 'alert' : 'status'}
            className={`pointer-events-auto flex items-start gap-3 p-4 rounded-2xl shadow-xl border transition-all
              ${t.type === 'success' ? 'bg-white border-[#0E7C57]/30'
              : t.type === 'error'   ? 'bg-white border-red-200'
              :                        'bg-white border-[#E7DFCD]'}`}
          >
            <div className="shrink-0 mt-0.5">
              {t.type === 'success' && <CheckCircle2 className="w-5 h-5 text-[#0E7C57]" />}
              {t.type === 'error'   && <AlertCircle  className="w-5 h-5 text-red-500" />}
              {t.type === 'info'    && <Info         className="w-5 h-5 text-[#D8B25C]" />}
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-bold text-[#0F1B15] leading-tight">{t.title}</h4>
              {t.message && <p className="text-xs text-[#5C6A62] mt-0.5 leading-relaxed">{t.message}</p>}
            </div>
            <button onClick={() => remove(t.id)} aria-label="Dismiss" className="shrink-0 text-gray-400 hover:text-gray-600 p-1 -mr-1">
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be inside ToastProvider');
  return ctx;
}

