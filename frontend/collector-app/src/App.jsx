import React, { useEffect, useState } from 'react';
import { ToastProvider, useToast } from './components/Toast.jsx';
import { OfflineBanner } from './components/UI.jsx';
import { Logo } from './components/brand/Logo.jsx';
import { Login } from './pages/Login.jsx';
import { Dashboard } from './pages/Dashboard.jsx';
import { PickupDetail } from './pages/PickupDetail.jsx';
import { useSSE } from './hooks/useSSE.js';
import { getSession, clearSession } from './lib/store.js';
import InstallSection from './pwa/InstallSection.jsx';
import InstallPrompt from './pwa/InstallPrompt.jsx';
import { LayoutGrid, Truck, History, Bell, X, Download, LogOut } from 'lucide-react';

const NAV = [
  { id: 'dashboard', label: 'Requests', icon: LayoutGrid },
  { id: 'active',    label: 'Active',   icon: Truck },
  { id: 'history',   label: 'History',  icon: History },
  { id: 'install',   label: 'Install',  icon: Download },
];

function NotifPanel({ notifs, unread, onMarkAll, onClose }) {
  return (
    <div role="region" aria-label="Notifications" className="absolute right-0 top-12 w-80 sm:w-96 bg-white rounded-2xl border border-[#E7DFCD] shadow-2xl p-4 z-40">
      <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-2">
        <div className="flex items-center gap-2">
          <h4 className="text-sm font-semibold text-[#0F1B15]">Notifications</h4>
          {unread > 0 && <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-[#E4F1EA] text-[#095C41]">{unread} new</span>}
        </div>
        <div className="flex items-center gap-2">
          {unread > 0 && <button onClick={onMarkAll} className="text-xs font-medium text-[#0E7C57] hover:underline">Mark all read</button>}
          <button onClick={onClose} aria-label="Close notifications" className="w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center">
            <X className="w-3.5 h-3.5" aria-hidden />
          </button>
        </div>
      </div>
      <div className="max-h-80 overflow-y-auto space-y-2">
        {notifs.length === 0 ? (
          <p className="text-xs text-center text-gray-500 py-6">Nothing new yet</p>
        ) : (
          notifs.slice(0, 10).map((n, i) => (
            <div key={n.id || i} className={`p-3 rounded-lg ${n.read ? 'bg-gray-50' : 'bg-[#E4F1EA]/50 border border-[#D8B25C]/30'}`}>
              <div className="flex items-center justify-between gap-2">
                <h5 className="text-xs font-semibold text-[#0F1B15]">{n.title}</h5>
                <span className="text-[11px] text-gray-500">{new Date(n.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
              {n.body && <p className="text-xs text-[#5C6A62] mt-1 leading-relaxed">{n.body}</p>}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function AppShell({ collector, onSignOut }) {
  const { toast } = useToast();
  const [tab, setTab] = useState('dashboard');
  const [pickupId, setPickupId] = useState(null);
  const [notifs, setNotifs] = useState([]);
  const [unread, setUnread] = useState(0);
  const [showNotifs, setShowNotifs] = useState(false);

  useSSE({
    pickup_status_changed: (data) => {
      const entry = { id: `${data.pickupId}-${data.status}-${Date.now()}`, title: `Pickup ${String(data.status).replace(/_/g, ' ').toLowerCase()}`, body: data.notes, createdAt: new Date().toISOString() };
      setNotifs((p) => [entry, ...p]);
      setUnread((c) => c + 1);
      toast({ type: 'info', title: entry.title, message: data.notes });
    },
  });

  const go = (id) => { setTab(id); setPickupId(null); };
  const dashboardTab = tab === 'active' ? 'active' : tab === 'history' ? 'history' : 'requests';
  const title = pickupId ? 'Pickup details' : NAV.find((n) => n.id === tab)?.label;
  const initials = (collector?.name || 'C').split(' ').map((w) => w[0]).slice(0, 2).join('');

  return (
    <div className="min-h-screen bg-[#F6F2E9] text-[#0F1B15] flex flex-col lg:flex-row antialiased">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[70] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-medium">
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-72 bg-[#0A1510] text-white p-6 justify-between shrink-0 h-screen sticky top-0">
        <div>
          <button onClick={() => go('dashboard')} className="flex items-center gap-3 px-2 py-3 mb-8 text-left" aria-label="SWMS Collector home">
            <Logo size={40} />
            <span>
              <span className="block text-lg font-semibold leading-tight">SWMS</span>
              <span className="block text-xs text-[#D8B25C]">Collector</span>
            </span>
          </button>
          <nav className="space-y-1.5" aria-label="Main">
            {NAV.map(({ id, label, icon: Icon }) => {
              const active = tab === id && !pickupId;
              return (
                <button
                  key={id}
                  onClick={() => go(id)}
                  aria-current={active ? 'page' : undefined}
                  className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-lg text-sm font-medium text-left border-l-2 transition-colors ${
                    active ? 'bg-white/10 text-white border-[#D8B25C]' : 'text-gray-300 hover:text-white hover:bg-white/5 border-transparent'
                  }`}
                >
                  <Icon className={`w-5 h-5 ${active ? 'text-[#D8B25C]' : 'text-gray-400'}`} aria-hidden />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-white/10 space-y-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-[#0E7C57] flex items-center justify-center text-sm font-semibold shrink-0" aria-hidden>{initials}</span>
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">{collector?.name}</p>
              <p className="text-xs text-gray-400 truncate">{collector?.vehicleType}</p>
            </div>
          </div>
          <button onClick={onSignOut} className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-gray-300 hover:text-white hover:bg-white/5">
            <LogOut className="w-4 h-4" aria-hidden /> Sign out
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-h-screen min-w-0">
        <header className="sticky top-0 z-30 glass border-b px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 lg:hidden">
            <Logo size={32} />
            <span className="text-sm font-semibold">SWMS Collector</span>
          </div>
          <h2 className="hidden lg:block text-lg text-[#0F1B15]">{title}</h2>

          <div className="flex items-center gap-2.5 ml-auto relative">
            <button
              onClick={() => setShowNotifs((s) => !s)}
              aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
              aria-expanded={showNotifs}
              className="relative w-10 h-10 rounded-full bg-white border border-[#E7DFCD] flex items-center justify-center hover:bg-[#F6F2E9]"
            >
              <Bell className="w-4 h-4" aria-hidden />
              {unread > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-[#0E7C57] text-white text-[10px] font-semibold rounded-full flex items-center justify-center border-2 border-white">
                  {unread}
                </span>
              )}
            </button>
            {showNotifs && (
              <NotifPanel notifs={notifs} unread={unread} onMarkAll={() => { setNotifs((p) => p.map((n) => ({ ...n, read: true }))); setUnread(0); }} onClose={() => setShowNotifs(false)} />
            )}
            <button onClick={onSignOut} aria-label="Sign out" className="lg:hidden w-10 h-10 rounded-full bg-white border border-[#E7DFCD] flex items-center justify-center hover:bg-[#F6F2E9]">
              <LogOut className="w-4 h-4" aria-hidden />
            </button>
          </div>
        </header>

        <main id="main" tabIndex={-1} className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8 max-w-4xl mx-auto w-full outline-none">
          {pickupId ? (
            <PickupDetail pickupId={pickupId} onBack={() => setPickupId(null)} />
          ) : tab === 'install' ? (
            <InstallSection />
          ) : (
            <Dashboard defaultTab={dashboardTab} onOpenPickup={setPickupId} />
          )}
        </main>
        <InstallPrompt hidden={tab === 'install'} onOpenGuide={() => go('install')} />
      </div>

      {/* Mobile bottom navigation */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 h-16 bg-[#0A1510] flex items-center justify-around px-3 z-40 border-t border-white/10" aria-label="Main">
        {NAV.map(({ id, label, icon: Icon }) => {
          const active = tab === id && !pickupId;
          return (
            <button key={id} onClick={() => go(id)} aria-current={active ? 'page' : undefined} className="flex flex-col items-center justify-center flex-1 h-full py-1">
              <span className={`flex items-center justify-center ${active ? 'bg-white/10 text-[#D8B25C] px-4 py-1 rounded-full' : 'text-gray-400'}`}>
                <Icon className="w-5 h-5" aria-hidden />
              </span>
              <span className={`text-[10px] mt-0.5 ${active ? 'text-[#D8B25C] font-semibold' : 'text-gray-400'}`}>{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

function Gate() {
  const [session, setSession] = useState(getSession);

  useEffect(() => {
    const out = () => setSession(null);
    window.addEventListener('swms:collector-signed-out', out);
    return () => window.removeEventListener('swms:collector-signed-out', out);
  }, []);

  if (!session?.token) return <Login onSignedIn={() => setSession(getSession())} />;
  return <AppShell collector={session.collector} onSignOut={() => { clearSession(); setSession(null); }} />;
}

export default function App() {
  return (
    <ToastProvider>
      <OfflineBanner />
      <Gate />
    </ToastProvider>
  );
}
