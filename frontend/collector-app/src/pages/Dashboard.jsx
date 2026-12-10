import React, { useState, useEffect, useCallback } from 'react';
import {
  RefreshCw, CheckCircle2, IndianRupee,
  MapPin, Calendar, Clock, ChevronRight, Truck, Navigation, Package
} from 'lucide-react';
import { Card, Button, StatusBadge, Badge } from '../components/UI.jsx';
import { getAllPickups, simulateDrive, fmt } from '../lib/api.js';
import { useToast } from '../components/Toast.jsx';

const ACTIVE_STATUSES   = ['EN_ROUTE', 'ARRIVED', 'COLLECTING', 'COLLECTED', 'VERIFIED'];
const PENDING_STATUSES  = ['REQUESTED', 'ASSIGNED', 'ACCEPTED'];
const HISTORY_STATUSES  = ['COMPLETED', 'CANCELLED', 'MISSED'];

export function Dashboard({ onOpenPickup, defaultTab = 'requests' }) {
  const { success, error } = useToast();
  const [pickups, setPickups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState(defaultTab);
  // The bottom navigation changes defaultTab; follow it.
  useEffect(() => setTab(defaultTab), [defaultTab]);
  const [accepting, setAccepting] = useState(null);

  const load = useCallback(async () => {
    try {
      const data = await getAllPickups();
      setPickups(Array.isArray(data) ? data : data?.pickups || []);
    } catch (e) {
      error('Failed to load pickups', e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const requests = pickups.filter((p) => PENDING_STATUSES.includes(p.status));
  const active   = pickups.filter((p) => ACTIVE_STATUSES.includes(p.status));
  const history  = pickups.filter((p) => HISTORY_STATUSES.includes(p.status));

  const today = new Date().toISOString().slice(0, 10);
  const todayDone = pickups.filter((p) => p.status === 'COMPLETED' && p.updatedAt?.startsWith(today));
  const todayEarnings = todayDone.reduce((s, p) => s + (p.totalAmountMinor || 0), 0);
  const totalDone = pickups.filter((p) => p.status === 'COMPLETED').length;

  async function handleAccept(pickup, e) {
    if (e) e.stopPropagation();
    setAccepting(pickup.id);
    try {
      await simulateDrive(pickup.id);
      success('Pickup started', `Heading to ${pickup.addressSnapshot?.label || 'the customer'}. Live tracking is on.`);
      await load();
      setTab('active');
      onOpenPickup(pickup.id);
    } catch (err) {
      error('Could not start simulation', err.message);
    } finally {
      setAccepting(null);
    }
  }

  const tabs = [
    { id: 'requests', label: 'New Requests', count: requests.length },
    { id: 'active',   label: 'Active',       count: active.length },
    { id: 'history',  label: 'History',      count: history.length },
  ];

  const currentList = tab === 'requests' ? requests : tab === 'active' ? active : history;

  return (
    <div className="space-y-5 pb-24">
      {/* ── Metric Stat Cards ──────────────────────────────────────────────── */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="!p-4 text-center">
          <div className="w-10 h-10 rounded-2xl bg-[#E4F1EA] flex items-center justify-center mx-auto mb-2">
            <Calendar className="w-5 h-5 text-[#0E7C57]" />
          </div>
          <p className="text-xl font-black text-[#0F1B15]">{todayDone.length}</p>
          <p className="text-[10px] font-bold text-[#5C6A62] mt-0.5">Today's Pickups</p>
        </Card>

        <Card className="!p-4 text-center">
          <div className="w-10 h-10 rounded-2xl bg-[#D8B25C]/15 flex items-center justify-center mx-auto mb-2">
            <IndianRupee className="w-5 h-5 text-[#856404]" />
          </div>
          <p className="text-xl font-black text-[#0F1B15]">{fmt.rupees(todayEarnings)}</p>
          <p className="text-[10px] font-bold text-[#5C6A62] mt-0.5">Today's Payout</p>
        </Card>

        <Card className="!p-4 text-center">
          <div className="w-10 h-10 rounded-2xl bg-emerald-50 flex items-center justify-center mx-auto mb-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          </div>
          <p className="text-xl font-black text-[#0F1B15]">{totalDone}</p>
          <p className="text-[10px] font-bold text-[#5C6A62] mt-0.5">Total Completed</p>
        </Card>
      </div>

      {/* ── Tab Switcher ───────────────────────────────────────────────────── */}
      <div className="flex items-center gap-1 bg-white rounded-2xl p-1 border border-[#E7DFCD] shadow-xs">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
              tab === t.id
                ? 'bg-[#0E7C57] text-white shadow-sm'
                : 'text-[#5C6A62] hover:text-[#0F1B15]'
            }`}
          >
            {t.label}
            {t.count > 0 && (
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                tab === t.id ? 'bg-white/20 text-white' : 'bg-gray-100 text-[#0F1B15]'
              }`}>
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ── Subheading & Refresh ───────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-black text-[#0F1B15]">
          {tab === 'requests' ? 'Scheduled requests' : tab === 'active' ? 'Active pickups' : 'Collection history'}
        </h2>
        <button
          onClick={load}
          disabled={loading}
          className="flex items-center gap-1.5 text-xs font-bold text-[#0E7C57] hover:text-[#095C41] cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* ── Pickup Cards ────────────────────────────────────────────────────── */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-2xl border border-[#E7DFCD] h-36 animate-pulse" />
          ))}
        </div>
      ) : currentList.length === 0 ? (
        <Card className="py-14 flex flex-col items-center gap-3 text-center">
          <div className="w-16 h-16 rounded-3xl bg-[#F6F2E9] flex items-center justify-center text-3xl">
            {tab === 'requests' ? <Package className="w-7 h-7 text-[#5C6A62]" aria-hidden /> : tab === 'active' ? <Truck className="w-7 h-7 text-[#5C6A62]" aria-hidden /> : <CheckCircle2 className="w-7 h-7 text-[#5C6A62]" aria-hidden />}
          </div>
          <p className="text-base font-black text-[#0F1B15]">
            {tab === 'requests' ? 'No new scheduled requests' : tab === 'active' ? 'No active pickups in progress' : 'No completed history yet'}
          </p>
          <p className="text-xs text-[#5C6A62] max-w-sm">
            {tab === 'requests'
              ? 'When customers schedule recyclables pickup, new requests will appear here.'
              : tab === 'active'
              ? 'Accept a scheduled request to start driving and tracking.'
              : 'Completed and verified pickups will be archived here.'}
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {currentList.map((pickup) => (
            <PickupRow
              key={pickup.id}
              pickup={pickup}
              tab={tab}
              accepting={accepting}
              onAccept={(p, e) => handleAccept(p, e)}
              onOpen={() => onOpenPickup(pickup.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function PickupRow({ pickup, tab, accepting, onAccept, onOpen }) {
  const addr = pickup.addressSnapshot || {};

  return (
    <Card hover className="!p-0 overflow-hidden cursor-pointer" onClick={onOpen}>
      <div
        className={`h-1.5 w-full ${
          tab === 'requests' ? 'bg-blue-400' : tab === 'active' ? 'bg-[#D8B25C]' : 'bg-gray-200'
        }`}
      />

      <div className="p-5 space-y-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <StatusBadge status={pickup.status} />
              <span className="text-[10px] font-mono text-[#5C6A62]">#{pickup.id.slice(-6)}</span>
              {pickup.customerName && (
                <span className="text-xs font-bold text-[#0F1B15] bg-[#F6F2E9] px-2 py-0.5 rounded-full">
                  {pickup.customerName}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 mt-2">
              <MapPin className="w-3.5 h-3.5 text-[#0E7C57] shrink-0" />
              <p className="text-sm font-bold text-[#0F1B15] truncate">
                {addr.label || 'Customer Doorstep'}
              </p>
            </div>
            <p className="text-xs text-[#5C6A62] truncate ml-5">
              {addr.formatted || addr.line1 || 'Mangaluru'}
            </p>
          </div>
          <ChevronRight className="w-5 h-5 text-gray-300 shrink-0 mt-1" />
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1 text-xs text-[#5C6A62]">
            <Calendar className="w-3.5 h-3.5 text-[#0E7C57]" />
            <span className="font-semibold">{pickup.scheduledDate}</span>
          </div>
          <div className="flex items-center gap-1 text-xs text-[#5C6A62]">
            <Clock className="w-3.5 h-3.5 text-[#0E7C57]" />
            <span className="font-semibold">{pickup.scheduledSlot}</span>
          </div>
          <div className="flex items-center gap-1 text-xs font-black text-[#0E7C57] ml-auto">
            <IndianRupee className="w-3.5 h-3.5" />
            {(Number(pickup.totalAmountMinor || 0) / 100).toFixed(2)}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(pickup.items || []).slice(0, 4).map((item, i) => (
            <span
              key={i}
              className="text-[10px] font-bold bg-[#E4F1EA] text-[#095C41] px-2.5 py-0.5 rounded-full"
            >
              {item.wasteTypeId?.replace('wt_', '').replace(/_/g, ' ')} × {item.numberOfBags} {item.bagSize?.toLowerCase()}
            </span>
          ))}
        </div>

        {tab === 'requests' && (
          <div className="flex gap-2 pt-1">
            <Button
              variant="primary"
              size="sm"
              loading={accepting === pickup.id}
              onClick={(e) => onAccept(pickup, e)}
              className="flex-1 font-black shadow-md"
            >
              <Navigation className="w-4 h-4 mr-1.5" />
              Accept & Start Drive
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                onOpen();
              }}
              className="px-4 text-xs"
            >
              Details
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}
