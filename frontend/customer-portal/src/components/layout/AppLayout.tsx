import React, { useState, useEffect } from 'react';
import {
  Home,
  Truck,
  Repeat,
  Award,
  User as UserIcon,
  Bell,
  MapPin,
  Plus,
  ChevronDown,
  Sparkles,
  X,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { Avatar } from '../ui/Avatar';
import { Logo } from '../brand/Logo';
import { Button } from '../ui/Button';
import { CustomerProfile, Address, Notification } from '../../lib/types';
import { api, streamUrl } from '../../lib/api';
import { useToast } from '../ui/Toast';

interface AppLayoutProps {
  currentTab: string;
  onTabChange: (tab: string) => void;
  onOpenScheduleWizard: () => void;
  profile: CustomerProfile | null;
  defaultAddress?: Address | null;
  children: React.ReactNode;
}

export const AppLayout: React.FC<AppLayoutProps> = ({
  currentTab,
  onTabChange,
  onOpenScheduleWizard,
  profile,
  defaultAddress,
  children,
}) => {
  const { toast } = useToast();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [showNotifications, setShowNotifications] = useState<boolean>(false);
  const [showAddressPicker, setShowAddressPicker] = useState<boolean>(false);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<Address | null>(defaultAddress || null);

  useEffect(() => {
    setSelectedAddress(defaultAddress || null);
  }, [defaultAddress]);

  useEffect(() => {
    loadNotifications();
    loadAddresses();

    // Subscribe to Server-Sent Events (SSE)
    const eventSource = new EventSource(streamUrl());

    eventSource.addEventListener('notification', (e) => {
      try {
        const notif = JSON.parse(e.data);
        setNotifications((prev) => [notif, ...prev]);
        setUnreadCount((c) => c + 1);
        toast({
          type: notif.type === 'REWARD' ? 'success' : 'info',
          title: notif.title,
          message: notif.body,
        });
      } catch (err) {
        console.error('Error handling SSE notification:', err);
      }
    });

    eventSource.addEventListener('points_updated', (e) => {
      try {
        const payload = JSON.parse(e.data);
        toast({
          type: 'success',
          title: `+${payload.added} Eco Points Credited! 🎉`,
          message: payload.reason,
        });
      } catch (err) {}
    });

    eventSource.addEventListener('payment_confirmed', (e) => {
      try {
        const payload = JSON.parse(e.data);
        toast({
          type: 'success',
          title: 'Payment confirmed',
          message: `Order #${payload.orderId?.slice(-6) || ''} verified successfully.`,
        });
      } catch (err) {}
    });

    return () => {
      eventSource.close();
    };
  }, [profile?.userId]);

  const loadNotifications = async () => {
    try {
      const res = await api.getNotifications();
      setNotifications(res.notifications);
      setUnreadCount(res.unreadCount);
    } catch (e) {}
  };

  const loadAddresses = async () => {
    try {
      const addrs = await api.getAddresses();
      setAddresses(addrs);
    } catch (e) {}
  };

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (e) {}
  };

  const navItems = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'pickups', label: 'Pickups', icon: Truck },
    { id: 'exchange', label: 'Exchange', icon: Repeat },
    { id: 'rewards', label: 'Rewards', icon: Award },
    { id: 'profile', label: 'Profile', icon: UserIcon },
  ];

  return (
    <div className="min-h-screen bg-[#F6F2E9] text-[#0F1B15] flex flex-col sm:flex-row antialiased">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[70] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:shadow-lg">
        Skip to content
      </a>
      {/* ======================================================== */}
      {/* DESKTOP SIDEBAR (>=1024px) */}
      {/* ======================================================== */}
      <aside className="hidden lg:flex flex-col w-72 bg-[#0A1510] text-white p-6 justify-between shrink-0 h-screen sticky top-0 border-r border-black/20">
        <div>
          {/* Brand Logo Header */}
          <button onClick={() => onTabChange('home')} className="flex items-center gap-3 px-2 py-3 mb-8 text-left" aria-label="SWMS home">
            <Logo size={40} />
            <span>
              <span className="font-semibold text-lg text-white block leading-tight">SWMS</span>
              <span className="text-xs text-[#D8B25C] block">Doorstep waste pickup</span>
            </span>
          </button>

          {/* Quick CTA */}
          <div className="mb-6">
            <button
              onClick={onOpenScheduleWizard}
              className="w-full bg-[#D8B25C] hover:bg-[#C79F48] text-[#0F1B15] font-semibold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              <Plus className="w-5 h-5" aria-hidden />
              <span>Schedule pickup</span>
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onTabChange(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-lg text-sm font-medium transition-colors text-left ${
                    isActive
                      ? 'bg-white/10 text-white border-l-2 border-[#D8B25C]'
                      : 'text-gray-300 hover:text-white hover:bg-white/5 border-l-2 border-transparent'
                  }`}
                >
                  <Icon className={`w-5 h-5 ${isActive ? 'text-[#D8B25C]' : 'text-gray-400'}`} aria-hidden />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <p className="text-xs text-gray-500 px-2">Mangaluru, Dakshina Kannada</p>
      </aside>

      {/* ======================================================== */}
      {/* TABLET ICON SIDEBAR (640px - 1023px) */}
      {/* ======================================================== */}
      <aside className="hidden sm:flex lg:hidden flex-col w-20 bg-[#0A1510] text-white py-6 items-center justify-between shrink-0 h-screen sticky top-0 border-r border-black/20">
        <div className="flex flex-col items-center gap-6">
          <button onClick={() => onTabChange('home')} aria-label="SWMS home">
            <Logo size={40} />
          </button>
          <button
            onClick={onOpenScheduleWizard}
            className="w-11 h-11 rounded-lg bg-[#D8B25C] text-[#0F1B15] flex items-center justify-center hover:bg-[#C79F48]"
            title="Schedule pickup" aria-label="Schedule pickup"
          >
            <Plus className="w-6 h-6" aria-hidden />
          </button>
          <div className="flex flex-col gap-2 mt-4">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onTabChange(item.id)}
                  title={item.label}
                  aria-label={item.label}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-12 h-12 rounded-lg flex items-center justify-center transition-colors ${
                    isActive ? 'bg-white/10 text-[#D8B25C]' : 'text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </button>
              );
            })}
          </div>
        </div>
        <Avatar name={profile?.name} color={profile?.avatarColor} size="sm" />
      </aside>

      {/* ======================================================== */}
      {/* MAIN CONTENT AREA */}
      {/* ======================================================== */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 sm:pb-6">
        {/* TOP HEADER BAR */}
        <header className="glass border-b border-[#E7DFCD] sticky top-0 z-30 px-4 sm:px-8 py-3.5 flex items-center justify-between">
          {/* Location selector */}
          <div className="flex items-center gap-2 min-w-0 relative">
            <div className="w-9 h-9 rounded-full bg-[#E4F1EA] flex items-center justify-center text-[#0E7C57] shrink-0">
              <MapPin className="w-4 h-4" />
            </div>
            <button
              onClick={() => setShowAddressPicker(!showAddressPicker)}
              aria-expanded={showAddressPicker}
              className="group flex items-center gap-1.5 min-w-0 text-left"
            >
              <div className="min-w-0">
                <span className="text-xs text-[#5C6A62] block">Pickup address</span>
                <span className="text-xs sm:text-sm font-extrabold text-[#0F1B15] truncate block group-hover:text-[#0E7C57] transition-colors">
                  {selectedAddress?.formatted || 'Add an address'}
                </span>
              </div>
              <ChevronDown className="w-4 h-4 text-gray-400 group-hover:text-[#0F1B15]" aria-hidden />
            </button>

            {/* Address Switcher Dropdown */}
            {showAddressPicker && (
              <div className="absolute top-12 left-0 w-80 bg-white rounded-3xl border border-[#E7DFCD] shadow-xl p-4 z-40 animate-in fade-in zoom-in-95 duration-150">
                <div className="flex items-center justify-between mb-3 pb-2 border-b border-gray-100">
                  <h4 className="text-sm font-semibold text-[#0F1B15]">Saved addresses</h4>
                  <button onClick={() => setShowAddressPicker(false)} aria-label="Close" className="text-gray-400 hover:text-gray-600">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="space-y-2">
                  {addresses.map((a) => (
                    <button
                      key={a.id}
                      onClick={() => {
                        setSelectedAddress(a);
                        setShowAddressPicker(false);
                        toast({ type: 'info', title: `Pickup location set to ${a.label}` });
                      }}
                      className="w-full text-left p-3 rounded-lg hover:bg-[#F6F2E9] transition-colors border border-transparent hover:border-[#E7DFCD]"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#0F1B15]">{a.label}</span>
                        {a.isDefault && <span className="text-[10px] bg-[#E4F1EA] text-[#095C41] font-bold px-2 py-0.5 rounded-full">Default</span>}
                      </div>
                      <p className="text-xs text-[#5C6A62] truncate mt-0.5">{a.formatted}</p>
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => {
                    setShowAddressPicker(false);
                    onTabChange('profile');
                  }}
                  className="w-full mt-3 py-2 text-xs font-bold text-[#0E7C57] hover:underline text-center"
                >
                  Manage addresses in Profile
                </button>
              </div>
            )}
          </div>

          {/* Right Header Controls (Notifications, Avatar) */}
          <div className="flex items-center gap-3">
            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="w-10 h-10 rounded-full bg-white border border-[#E7DFCD] hover:bg-[#F6F2E9] flex items-center justify-center text-[#0F1B15] transition-colors relative"
                title="Notifications"
                aria-label={`Notifications${unreadCount ? ", " + unreadCount + " unread" : ""}`}
                aria-expanded={showNotifications}
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center border-2 border-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Popup Tray */}
              {showNotifications && (
                <div className="absolute right-0 top-12 w-80 sm:w-96 bg-white rounded-3xl border border-[#E7DFCD] shadow-2xl p-4 z-40 animate-in fade-in zoom-in-95 duration-150">
                  <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-2">
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-black text-[#0F1B15]">Notifications</h4>
                      {unreadCount > 0 && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E4F1EA] text-[#095C41]">
                          {unreadCount} new
                        </span>
                      )}
                    </div>
                    {unreadCount > 0 && (
                      <button
                        onClick={handleMarkAllRead}
                        className="text-xs font-bold text-[#0E7C57] hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 overflow-y-auto space-y-2.5">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-center text-gray-400 py-6">No notifications yet</p>
                    ) : (
                      notifications.slice(0, 10).map((n) => (
                        <div
                          key={n.id}
                          className={`p-3 rounded-2xl transition-colors ${
                            n.read ? 'bg-gray-50/70' : 'bg-[#E4F1EA]/40 border border-[#D8B25C]/30'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <h5 className="text-xs font-black text-[#0F1B15]">{n.title}</h5>
                            <span className="text-[10px] text-gray-400">
                              {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <p className="text-xs text-[#5C6A62] mt-1 leading-relaxed">{n.body}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Avatar Pill */}
            <button
              onClick={() => onTabChange('profile')}
              aria-label="Open profile"
              className="flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 rounded-full bg-white border border-[#E7DFCD] hover:bg-[#F6F2E9] transition-colors"
            >
              <Avatar name={profile?.name} color={profile?.avatarColor} size="sm" />
              <span className="hidden sm:inline text-xs font-extrabold text-[#0F1B15]">
                {profile?.name || 'Citizen'}
              </span>
            </button>
          </div>
        </header>

        {/* Page Content Viewport */}
        <main id="main" tabIndex={-1} className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full outline-none">
          {children}
        </main>
      </div>

      {/* ======================================================== */}
      {/* MOBILE BOTTOM NAVIGATION BAR (<640px) */}
      {/* ======================================================== */}
      <nav className="sm:hidden fixed bottom-0 left-0 right-0 h-16 bg-[#0A1510] flex items-center justify-around px-3 z-40 border-t border-white/10" aria-label="Main">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className="flex flex-col items-center justify-center flex-1 h-full py-1"
            >
              <div
                className={`flex items-center justify-center transition-all ${
                  isActive
                    ? 'bg-white/10 text-[#D8B25C] px-4 py-1 rounded-full'
                    : 'text-gray-400'
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden />
              </div>
              <span
                className={`text-[10px] mt-0.5 tracking-tight ${
                  isActive ? 'text-[#D8B25C] font-semibold' : 'text-gray-400'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
