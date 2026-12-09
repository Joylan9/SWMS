import React, { useState } from 'react';
import { ToastProvider, useToast } from './components/Toast.jsx';
import { OfflineBanner } from './components/UI.jsx';
import { Dashboard } from './pages/Dashboard.jsx';
import { PickupDetail } from './pages/PickupDetail.jsx';
import { useSSE } from './hooks/useSSE.js';
import InstallSection from './pwa/InstallSection.jsx';
import InstallPrompt from './pwa/InstallPrompt.jsx';
import {
  LayoutGrid, Truck, History, Bell, X, Download
} from 'lucide-react';

const NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
  { id: 'active',    label: 'Active',    icon: Truck },
  { id: 'history',   label: 'History',   icon: History },
  { id: 'install',   label: 'Install',   icon: Download },
];

function NotifPanel({ notifs, unread, onMarkAll, onClose }) {
  return (
    <div className="absolute right-0 top-12 w-80 sm:w-96 bg-white rounded-3xl border border-[#E6E1D6] shadow-2xl p-4 z-40">
      <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-2">
        <div className="flex items-center gap-2">
          <h4 className="text-sm font-black text-[#16181D]">Live Notifications</h4>
          {unread > 0 && (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E8F5D8] text-[#2E7031]">
              {unread} new
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {unread > 0 && (
            <button
              onClick={onMarkAll}
              className="text-xs font-bold text-[#3E8E41] hover:underline cursor-pointer"
            >
              Mark all read
            </button>
          )}
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
      <div className="max-h-80 overflow-y-auto space-y-2">
        {notifs.length === 0 ? (
          <p className="text-xs text-center text-gray-400 py-6">No notifications yet</p>
        ) : (
          notifs.slice(0, 10).map((n) => (
            <div
              key={n.id}
              className={`p-3 rounded-2xl ${
                n.read ? 'bg-gray-50/70' : 'bg-[#E8F5D8]/40 border border-[#8BC83F]/30'
              }`}
            >
              <div className="flex items-center justify-between">
                <h5 className="text-xs font-black text-[#16181D]">{n.title}</h5>
                <span className="text-[10px] text-gray-400">
                  {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <p className="text-xs text-[#6B7280] mt-1 leading-relaxed">{n.body}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function AppShell() {
  const { toast } = useToast();
  const [tab, setTab] = useState('dashboard');
  const [pickupId, setPickupId] = useState(null);
  const [notifs, setNotifs] = useState([]);
  const [unread, setUnread] = useState(0);
  const [showNotifs, setShowNotifs] = useState(false);

  useSSE({
    notification: (data) => {
      setNotifs((p) => [{ ...data, read: false }, ...p]);
      setUnread((c) => c + 1);
      toast({ type: 'info', title: data.title, message: data.body });
    },
    pickup_status_changed: (data) => {
      toast({
        type: 'success',
        title: `Pickup ${data.status.replace(/_/g, ' ')}`,
        message: data.notes,
      });
    },
    doorstep_pin_generated: () => {
      toast({
        type: 'success',
        title: '🔐 Customer PIN Ready',
        message: 'The customer has received their 4-digit verification code.',
      });
    },
  });

  function openPickup(id) {
    setPickupId(id);
  }

  function markAll() {
    setNotifs((p) => p.map((n) => ({ ...n, read: true })));
    setUnread(0);
  }

  const dashboardTab = tab === 'active' ? 'active' : tab === 'history' ? 'history' : 'requests';

  return (
    <div className="min-h-screen bg-[#F0EDE6] text-[#16181D] flex flex-col lg:flex-row antialiased">
      {/* ── Desktop Sidebar (>=1024px) ───────────────────────────────────────── */}
      <aside className="hidden lg:flex flex-col w-72 bg-[#1A1B20] text-white p-6 justify-between shrink-0 h-screen sticky top-0 border-r border-black/20">
        <div>
          {/* Brand header */}
          <div
            className="flex items-center gap-3 px-2 py-3 mb-8 cursor-pointer"
            onClick={() => {
              setTab('dashboard');
              setPickupId(null);
            }}
          >
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#8BC83F] to-[#3E8E41] flex items-center justify-center text-white text-xl font-black shadow-lg">
              ♻️
            </div>
            <div>
              <h1 className="text-base font-black leading-tight tracking-tight">SWMS Collector</h1>
              <p className="text-[10px] text-gray-400 font-semibold">Clean City Network</p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1.5">
            {NAV.map(({ id, label, icon: Icon }) => {
              const active = tab === id && !pickupId;
              return (
                <button
                  key={id}
                  onClick={() => {
                    setTab(id);
                    setPickupId(null);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold transition-all cursor-pointer ${
                    active
                      ? 'bg-[#3E8E41] text-white shadow-md'
                      : 'text-gray-400 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Collector Profile Badge in Sidebar Footer */}
        <div className="pt-4 border-t border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#3E8E41] flex items-center justify-center text-xl text-white shadow-sm shrink-0">
              🚚
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-black text-white truncate">Rajesh Shetty</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="w-2 h-2 rounded-full bg-[#8BC83F] animate-pulse" />
                <span className="text-[10px] text-gray-300 font-semibold">Electric Auto · Online</span>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* ── Main Viewport Area ──────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-h-screen">
        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-[#F0EDE6]/95 backdrop-blur-md border-b border-[#E6E1D6] px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          {/* Mobile Brand */}
          <div className="flex items-center gap-2.5 lg:hidden">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#8BC83F] to-[#3E8E41] flex items-center justify-center text-base shadow-sm">
              ♻️
            </div>
            <span className="text-sm font-black text-[#16181D]">SWMS Collector</span>
          </div>

          <h2 className="hidden lg:block text-lg font-black text-[#16181D]">
            {pickupId ? 'Pickup Details & Tracking' : NAV.find((n) => n.id === tab)?.label}
          </h2>

          <div className="flex items-center gap-2.5 ml-auto relative">
            {/* Notification Bell */}
            <button
              onClick={() => setShowNotifs((s) => !s)}
              className="relative w-10 h-10 rounded-full bg-white border border-[#E6E1D6] flex items-center justify-center hover:bg-[#F0EDE6] transition-colors cursor-pointer shadow-xs"
            >
              <Bell className="w-4 h-4 text-[#16181D]" />
              {unread > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#3E8E41] text-white text-[9px] font-black rounded-full flex items-center justify-center">
                  {unread}
                </span>
              )}
            </button>

            {showNotifs && (
              <NotifPanel
                notifs={notifs}
                unread={unread}
                onMarkAll={markAll}
                onClose={() => setShowNotifs(false)}
              />
            )}

            {/* Online Status Pill */}
            <div className="flex items-center gap-1.5 pl-2.5 pr-3 py-1.5 rounded-full bg-white border border-[#E6E1D6] shadow-xs">
              <span className="w-2.5 h-2.5 rounded-full bg-[#3E8E41] animate-pulse" />
              <span className="text-xs font-bold text-[#16181D]">Duty Active</span>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto w-full">
          {pickupId ? (
            <PickupDetail
              pickupId={pickupId}
              onBack={() => setPickupId(null)}
            />
          ) : tab === 'install' ? (
            <InstallSection />
          ) : (
            <Dashboard
              defaultTab={dashboardTab}
              onOpenPickup={openPickup}
            />
          )}
        </main>
        <InstallPrompt hidden={tab === 'install'} onOpenGuide={() => { setPickupId(null); setTab('install'); }} />
      </div>

      {/* ── Mobile Bottom Navigation (<1024px) ─────────────────────────────────── */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 h-16 bg-[#1A1B20] flex items-center justify-around px-3 z-40 rounded-t-3xl shadow-[0_-8px_24px_rgba(0,0,0,0.25)] border-t border-white/10">
        {NAV.map(({ id, label, icon: Icon }) => {
          const active = tab === id && !pickupId;
          return (
            <button
              key={id}
              onClick={() => {
                setTab(id);
                setPickupId(null);
              }}
              className="flex flex-col items-center justify-center flex-1 h-full py-1 transition-transform active:scale-95 cursor-pointer"
            >
              <div
                className={`flex items-center justify-center transition-all ${
                  active
                    ? 'bg-[#8BC83F] text-[#16181D] px-4 py-1 rounded-full shadow-md'
                    : 'text-gray-400'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.5]' : ''}`} />
              </div>
              <span
                className={`text-[10px] mt-0.5 tracking-tight ${
                  active ? 'text-[#8BC83F] font-black' : 'text-gray-400 font-semibold'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <OfflineBanner />
      <AppShell />
    </ToastProvider>
  );
}
