import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  ArrowLeft, MapPin, Calendar, Clock, IndianRupee, Navigation,
  CheckCircle2, Package, AlertCircle, ExternalLink, Phone, RefreshCw, KeyRound
} from 'lucide-react';
import { Card, Button, StatusBadge, Badge } from '../components/UI.jsx';
import { OTPModal } from '../components/OTPModal.jsx';
import PickupMap from '../components/PickupMap.jsx';
import { getPickup, simulateDrive, markArrived, fmt } from '../lib/api.js';
import { useSSE } from '../hooks/useSSE.js';
import { useToast } from '../components/Toast.jsx';

export function PickupDetail({ pickupId, onBack }) {
  const { success, error, info } = useToast();
  const [pickup, setPickup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [showOTP, setShowOTP] = useState(false);
  const [liveETA, setLiveETA] = useState(null);
  const mapRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const data = await getPickup(pickupId);
      setPickup(data);
    } catch (e) {
      error('Failed to load pickup', e.message);
    } finally {
      setLoading(false);
    }
  }, [pickupId]);

  useEffect(() => {
    load();
  }, [load]);

  // Real-time SSE updates
  useSSE({
    pickup_status_changed: (data) => {
      if (data.pickupId === pickupId) {
        info('Status Updated', `Pickup is now ${data.status.replace(/_/g, ' ')}`);
        load();
      }
    },
    collector_location_updated: (data) => {
      if (data.pickupId === pickupId) {
        setLiveETA({ distanceKm: data.distanceKm, etaMinutes: data.etaMinutes });
        mapRef.current?.updateCollector(data.lat, data.lng);
      }
    },
    doorstep_pin_generated: (data) => {
      if (data.pickupId === pickupId) {
        success('PIN ready', 'Ask the customer for their 4-digit doorstep PIN.');
        load();
      }
    },
  });

  async function handleAction() {
    if (!pickup) return;
    setActionLoading(true);
    try {
      if (pickup.status === 'ASSIGNED' || pickup.status === 'ACCEPTED' || pickup.status === 'REQUESTED') {
        await simulateDrive(pickup.id);
        success('Pickup started', 'The customer can now track you live.');
      } else if (pickup.status === 'EN_ROUTE') {
        await markArrived(pickup.id);
        success('Arrived', 'The customer has been sent their doorstep PIN.');
      } else if (['ARRIVED', 'COLLECTING', 'COLLECTED'].includes(pickup.status)) {
        setShowOTP(true);
      }
      await load();
    } catch (e) {
      error('Action failed', e.message);
    } finally {
      setActionLoading(false);
    }
  }

  async function handleOTPVerified() {
    setShowOTP(false);
    success('Pickup completed', 'Eco points have been added to the customer.');
    await load();
  }

  if (loading || !pickup) {
    return (
      <div className="space-y-4">
        <div className="h-9 w-32 bg-white rounded-full animate-pulse" />
        <div className="bg-white rounded-2xl h-64 animate-pulse border border-[#E7DFCD]" />
        <div className="bg-white rounded-2xl h-40 animate-pulse border border-[#E7DFCD]" />
      </div>
    );
  }

  const addr = pickup.addressSnapshot || {};
  const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${addr.lat || 12.8732},${addr.lng || 74.8474}&travelmode=driving`;
  const isPending = ['REQUESTED', 'ASSIGNED', 'ACCEPTED'].includes(pickup.status);
  const isEnRoute = pickup.status === 'EN_ROUTE';
  const isAtDoor = ['ARRIVED', 'COLLECTING', 'COLLECTED'].includes(pickup.status);
  const isDone = pickup.status === 'COMPLETED';

  return (
    <div className="space-y-5 pb-24">
      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-3">
        <button
          onClick={onBack}
          className="w-10 h-10 rounded-full bg-white border border-[#E7DFCD] flex items-center justify-center hover:bg-[#F6F2E9] transition-colors cursor-pointer shadow-xs"
        >
          <ArrowLeft className="w-5 h-5 text-[#0F1B15]" />
        </button>
        <div>
          <h1 className="text-lg font-black text-[#0F1B15] leading-tight">Pickup Details</h1>
          <p className="text-xs text-[#5C6A62] font-mono">#{pickup.id.slice(-8)}</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <StatusBadge status={pickup.status} />
          <button
            onClick={load}
            className="w-9 h-9 rounded-full bg-white border border-[#E7DFCD] flex items-center justify-center cursor-pointer hover:bg-gray-50"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4 text-[#5C6A62]" />
          </button>
        </div>
      </div>

      {/* ── Customer Info Card ────────────────────────────────────────────── */}
      <Card className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#E4F1EA] flex items-center justify-center text-xl font-black text-[#095C41]">
            {(pickup.customerName || 'C')[0].toUpperCase()}
          </div>
          <div>
            <h3 className="text-base font-black text-[#0F1B15]">
              {pickup.customerName || 'Customer'}
            </h3>
            <p className="text-xs font-semibold text-[#5C6A62]">
              {pickup.customerPhone ? `+91 ${pickup.customerPhone}` : 'SWMS Citizen Recycler'}
            </p>
          </div>
        </div>
        {pickup.customerPhone && (
          <a
            href={`tel:${pickup.customerPhone}`}
            className="w-10 h-10 rounded-full bg-[#E4F1EA] text-[#0E7C57] hover:bg-[#0E7C57] hover:text-white flex items-center justify-center transition-colors shadow-xs"
            title="Call Customer"
          >
            <Phone className="w-4 h-4" />
          </a>
        )}
      </Card>

      {/* ── Live Map & Pickup Location ─────────────────────────────────────── */}
      <Card className="!p-0 overflow-hidden shadow-sm">
        <div className="px-5 pt-4 pb-3 flex items-center justify-between border-b border-[#E7DFCD]">
          <h2 className="text-sm font-black text-[#0F1B15] flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#0E7C57]" />
            Pickup Location
          </h2>
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-xs font-bold text-[#0E7C57] hover:underline"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Open in Google Maps
          </a>
        </div>

        {/* Live Simulation Banner */}
        {isEnRoute && (
          <div className="px-5 py-2.5 bg-blue-50 border-b border-blue-200 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-black text-blue-800">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-ping" />
              On the way to the customer
            </div>
            {liveETA && (
              <span className="text-xs font-bold text-blue-700">
                {liveETA.distanceKm} km · ~{liveETA.etaMinutes} min
              </span>
            )}
          </div>
        )}

        <PickupMap
          ref={mapRef}
          customerLocation={addr.lat ? [addr.lat, addr.lng] : [12.8732, 74.8474]}
          collectorLocation={isEnRoute || isAtDoor ? [addr.lat + 0.005, addr.lng - 0.004] : undefined}
          collectorName="You (Collector)"
          className="h-64 w-full rounded-none border-0"
        />

        {/* Address Card Section */}
        <div className="p-5 space-y-1.5">
          <p className="text-sm font-black text-[#0F1B15]">{addr.label || 'Customer Doorstep'}</p>
          <p className="text-xs text-[#5C6A62] leading-relaxed">{addr.formatted || addr.line1 || 'Mangaluru'}</p>
          {addr.landmark && (
            <p className="text-xs text-[#0F1B15] font-semibold pt-1">
              Landmark: {addr.landmark}
            </p>
          )}
          {addr.instructions && (
            <div className="mt-2 p-2.5 bg-[#F6F2E9] rounded-xl text-xs text-[#0F1B15]">
              <span className="font-bold">Entry Instructions: </span>{addr.instructions}
            </div>
          )}
        </div>
      </Card>

      {/* ── Schedule & Pricing ────────────────────────────────────────────── */}
      <Card>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-[#5C6A62] mb-1">Scheduled Date</p>
            <div className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-[#0E7C57]" />
              <span className="text-sm font-bold text-[#0F1B15]">{pickup.scheduledDate}</span>
            </div>
          </div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-[#5C6A62] mb-1">Slot</p>
            <div className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#0E7C57]" />
              <span className="text-sm font-bold text-[#0F1B15]">{pickup.scheduledSlot}</span>
            </div>
          </div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-[#5C6A62] mb-1">Total Payout</p>
            <div className="flex items-center gap-1">
              <IndianRupee className="w-4 h-4 text-[#856404]" />
              <span className="text-sm font-black text-[#0F1B15]">{fmt.rupees(pickup.totalAmountMinor)}</span>
            </div>
          </div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-[#5C6A62] mb-1">Payment</p>
            <Badge variant={pickup.paymentStatus === 'SUCCESS' ? 'success' : 'warning'}>
              {pickup.paymentMode === 'PAY_NOW' ? 'Paid Online' : 'Pay at Doorstep'}
            </Badge>
          </div>
        </div>
        {pickup.notes && (
          <div className="mt-4 p-3 bg-amber-50 rounded-2xl border border-amber-200 text-xs text-amber-900">
            <span className="font-bold">Customer Note: </span>{pickup.notes}
          </div>
        )}
      </Card>

      {/* ── Waste Items List ──────────────────────────────────────────────── */}
      <Card>
        <h3 className="text-sm font-black text-[#0F1B15] mb-3 flex items-center gap-2">
          <Package className="w-4 h-4 text-[#0E7C57]" />
          Recyclables to Collect
        </h3>
        <div className="space-y-2.5">
          {(pickup.items || []).map((item, i) => (
            <div key={i} className="flex items-center justify-between py-2 border-b border-[#F6F2E9] last:border-0">
              <div>
                <p className="text-sm font-bold text-[#0F1B15] capitalize">
                  {item.wasteTypeId?.replace('wt_', '').replace(/_/g, ' ')}
                </p>
                <p className="text-xs text-[#5C6A62]">
                  {item.numberOfBags} × {item.bagSize?.toLowerCase()} bag{item.numberOfBags > 1 ? 's' : ''}
                </p>
              </div>
              <span className="text-sm font-black text-[#0E7C57]">{fmt.rupees(item.lineTotalMinor)}</span>
            </div>
          ))}
          <div className="flex items-center justify-between pt-2">
            <span className="text-sm font-black text-[#0F1B15]">Grand Total</span>
            <span className="text-base font-black text-[#0E7C57]">{fmt.rupees(pickup.totalAmountMinor)}</span>
          </div>
        </div>
      </Card>

      {/* ── Doorstep Verification Section (When Arrived) ──────────────────── */}
      {isAtDoor && (
        <Card className="border-2 border-[#D8B25C] bg-amber-50/40">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#D8B25C] text-[#0F1B15] flex items-center justify-center shrink-0">
              <KeyRound className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <h4 className="text-sm font-black text-[#0F1B15]">Doorstep Verification Required</h4>
              <p className="text-xs text-[#5C6A62] mt-0.5 leading-relaxed">
                The customer has received a 4-digit PIN on their SWMS app. Ask for the code to verify collection.
              </p>
              <Button
                variant="gold"
                size="md"
                onClick={() => setShowOTP(true)}
                className="mt-3 w-full sm:w-auto shadow-md"
              >
                <KeyRound className="w-4 h-4 mr-2" />
                Enter 4-Digit Customer PIN
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* ── Completed Card ────────────────────────────────────────────────── */}
      {isDone && (
        <Card className="border-2 border-[#0E7C57]/30 bg-[#E4F1EA]/40">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#0E7C57] text-white flex items-center justify-center text-3xl shadow-sm shrink-0">
              ✓
            </div>
            <div>
              <h4 className="text-base font-black text-[#0F1B15]">Pickup completed</h4>
              <p className="text-sm font-bold text-[#0E7C57]">Payout: {fmt.rupees(pickup.totalAmountMinor)}</p>
              <p className="text-xs text-[#5C6A62] mt-0.5">Eco points credited to customer account.</p>
            </div>
          </div>
        </Card>
      )}

      {/* ── Status Timeline ───────────────────────────────────────────────── */}
      <Card>
        <h3 className="text-sm font-black text-[#0F1B15] mb-4">Tracking History</h3>
        <div className="space-y-0">
          {(pickup.history || []).map((h, i) => {
            const isLast = i === pickup.history.length - 1;
            return (
              <div key={h.id || i} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 ${
                    isLast ? 'bg-[#0E7C57] text-white' : 'bg-[#E4F1EA] text-[#095C41]'
                  }`}>
                    {isLast ? '●' : '✓'}
                  </div>
                  {!isLast && <div className="w-0.5 h-6 bg-[#E7DFCD] my-0.5" />}
                </div>
                <div className="pb-4 flex-1">
                  <p className="text-xs font-black text-[#0F1B15]">{h.status.replace(/_/g, ' ')}</p>
                  <p className="text-[10px] text-[#5C6A62] mt-0.5">{h.notes}</p>
                  <p className="text-[10px] text-gray-400 mt-0.5">{fmt.time(h.createdAt)}</p>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* ── Fixed Bottom Action Bar ───────────────────────────────────────── */}
      {!isDone && (
        <div className="fixed bottom-0 left-0 right-0 px-4 py-3.5 bg-[#F6F2E9]/95 backdrop-blur-md border-t border-[#E7DFCD] z-30">
          <div className="max-w-3xl mx-auto flex gap-3">
            {isPending && (
              <Button
                variant="primary"
                size="lg"
                loading={actionLoading}
                onClick={handleAction}
                className="w-full font-black text-base shadow-lg"
              >
                <Navigation className="w-5 h-5 mr-2" />
                Accept & Start Drive
              </Button>
            )}

            {isEnRoute && (
              <div className="flex gap-2 w-full">
                <Button
                  variant="primary"
                  size="lg"
                  loading={actionLoading}
                  onClick={handleAction}
                  className="flex-1 font-black text-base shadow-lg"
                >
                  <CheckCircle2 className="w-5 h-5 mr-2" />
                  Mark Arrived at Doorstep
                </Button>
              </div>
            )}

            {isAtDoor && (
              <Button
                variant="gold"
                size="lg"
                onClick={() => setShowOTP(true)}
                className="w-full font-black text-base shadow-lg"
              >
                <KeyRound className="w-5 h-5 mr-2" />
                Enter & Verify Customer PIN
              </Button>
            )}
          </div>
        </div>
      )}

      {/* ── OTP Modal ─────────────────────────────────────────────────────── */}
      <OTPModal
        isOpen={showOTP}
        onClose={() => setShowOTP(false)}
        pickupId={pickup.id}
        onVerified={handleOTPVerified}
      />
    </div>
  );
}
