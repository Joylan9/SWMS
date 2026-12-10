import React from 'react';
import { ArrowRight, Calendar, ChevronRight, Gift, MapPin, Plus, Repeat, Truck } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { StatusBadge } from '../components/ui/Badge';
import { formatDate, formatRupees } from '../lib/format';
import { EcoStats, Pickup, CustomerProfile } from '../lib/types';

interface HomePageProps {
  stats: EcoStats | null;
  profile: CustomerProfile | null;
  pickups: Pickup[];
  onNavigateTab: (tab: string) => void;
  onOpenScheduleWizard: () => void;
  onTrackPickup: (pickupId: string) => void;
  onViewPickupDetails: (pickupId: string) => void;
}

const LIVE = ['EN_ROUTE', 'ARRIVED', 'COLLECTING', 'COLLECTED', 'VERIFIED'];
const UPCOMING = ['REQUESTED', 'ASSIGNED', 'ACCEPTED'];

function itemsLabel(p: Pickup): string {
  return (p.pricingSnapshot?.items ?? []).map((i) => `${i.numberOfBags} × ${i.wasteTypeName}`).join(', ') || 'Pickup';
}

export const HomePage: React.FC<HomePageProps> = ({
  stats,
  profile,
  pickups,
  onNavigateTab,
  onOpenScheduleWizard,
  onTrackPickup,
  onViewPickupDetails,
}) => {
  const live = pickups.find((p) => LIVE.includes(p.status));
  const next = pickups.find((p) => UPCOMING.includes(p.status));
  const featured = live || next;
  const recent = pickups.filter((p) => p.id !== featured?.id).slice(0, 4);

  const firstName = profile?.name?.split(' ')[0];
  const points = stats?.totalPoints ?? 0;
  const progress = Math.min(100, Math.max(0, stats?.progressToNextTier ?? 0));

  const figures = [
    { label: 'Recycled', value: `${stats?.totalKgRecycled ?? 0} kg` },
    { label: 'CO₂ saved', value: `${stats?.totalCo2SavedKg ?? 0} kg` },
    { label: 'Pickups done', value: String(stats?.completedPickupsCount ?? 0) },
    { label: 'Day streak', value: String(stats?.streakDays ?? 0) },
  ];

  const actions = [
    { label: 'Eco Exchange', hint: 'Buy and sell dry recyclables', icon: Repeat, tab: 'exchange' },
    { label: 'Rewards', hint: 'Spend your points', icon: Gift, tab: 'rewards' },
  ];

  return (
    <div className="space-y-8 animate-in">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-[#5C6A62]">{formatDate(new Date().toISOString())}</p>
          <h1 className="mt-1 text-3xl text-[#0F1B15]">{firstName ? `Namaskara, ${firstName}` : 'Namaskara'}</h1>
        </div>
        <Button onClick={onOpenScheduleWizard} size="lg" variant="accent" className="lg:hidden">
          <Plus className="mr-2 h-5 w-5" aria-hidden />
          Schedule a pickup
        </Button>
      </header>

      {/* Points */}
      <section className="rounded-2xl bg-[#0A1510] p-6 text-white sm:p-8" aria-label="Eco points">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-gray-400">Eco points · {stats?.tier ?? 'Eco Starter'}</p>
            <p className="mt-1 text-5xl font-semibold tabular-nums">{points}</p>
          </div>
          <button
            onClick={() => onNavigateTab('rewards')}
            className="inline-flex items-center gap-1 text-sm font-medium text-[#D8B25C] hover:text-white"
          >
            Redeem rewards <ChevronRight className="h-4 w-4" aria-hidden />
          </button>
        </div>
        <div className="mt-6">
          <div
            className="h-2 overflow-hidden rounded-full bg-white/10"
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Progress to next tier"
          >
            <div className="h-full rounded-full bg-[#D8B25C] transition-[width] duration-500" style={{ width: `${progress}%` }} />
          </div>
          <p className="mt-2 text-xs text-gray-400">
            {progress}% of the way to the next tier{stats?.nextTierPoints ? ` (${stats.nextTierPoints} points)` : ''}
          </p>
        </div>
      </section>

      {/* Impact figures */}
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-[#E7DFCD] bg-[#E7DFCD] lg:grid-cols-4">
        {figures.map((f) => (
          <div key={f.label} className="bg-white p-5">
            <dt className="text-sm text-[#5C6A62]">{f.label}</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums text-[#0F1B15]">{f.value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Current pickup */}
        <section className="space-y-3 lg:col-span-7" aria-labelledby="current-pickup">
          <div className="flex items-baseline justify-between">
            <h2 id="current-pickup" className="text-lg text-[#0F1B15]">{live ? 'Pickup in progress' : 'Next pickup'}</h2>
            <button onClick={() => onNavigateTab('pickups')} className="text-sm font-medium text-[#0E7C57] hover:underline">
              All pickups
            </button>
          </div>

          {featured ? (
            <Card className="space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs text-[#5C6A62]">Booking {featured.id.slice(-6).toUpperCase()}</p>
                  <p className="mt-1 text-base font-medium text-[#0F1B15]">{itemsLabel(featured)}</p>
                </div>
                <StatusBadge status={featured.status} />
              </div>
              <ul className="space-y-2 rounded-lg bg-[#F6F2E9] p-4 text-sm text-[#0F1B15]">
                <li className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 shrink-0 text-[#0E7C57]" aria-hidden />
                  {formatDate(featured.scheduledDate)}, {featured.scheduledSlot}
                </li>
                <li className="flex items-center gap-2 text-[#5C6A62]">
                  <MapPin className="h-4 w-4 shrink-0" aria-hidden />
                  <span className="truncate">{featured.addressSnapshot?.formatted}</span>
                </li>
              </ul>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-[#5C6A62]">Estimated amount</p>
                  <p className="text-xl font-semibold tabular-nums">{formatRupees(featured.totalAmountMinor)}</p>
                </div>
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm" onClick={() => onViewPickupDetails(featured.id)}>Details</Button>
                  {['EN_ROUTE', 'ARRIVED'].includes(featured.status) && (
                    <Button size="sm" onClick={() => onTrackPickup(featured.id)}>
                      <Truck className="mr-1.5 h-4 w-4" aria-hidden /> Track on map
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ) : (
            <Card className="py-10 text-center">
              <p className="text-base font-medium text-[#0F1B15]">No pickup booked</p>
              <p className="mx-auto mt-1 max-w-xs text-sm text-[#5C6A62]">Choose your bags and a time slot. It takes about a minute.</p>
              <Button className="mt-5" onClick={onOpenScheduleWizard}>Schedule a pickup</Button>
            </Card>
          )}
        </section>

        {/* Recent pickups and shortcuts */}
        <div className="space-y-8 lg:col-span-5">
          <section className="space-y-3" aria-labelledby="recent">
            <h2 id="recent" className="text-lg text-[#0F1B15]">Recent pickups</h2>
            {recent.length === 0 ? (
              <p className="text-sm text-[#5C6A62]">Your completed and cancelled pickups will appear here.</p>
            ) : (
              <ul className="divide-y divide-[#E7DFCD] rounded-2xl border border-[#E7DFCD] bg-white">
                {recent.map((p) => (
                  <li key={p.id}>
                    <button
                      onClick={() => onViewPickupDetails(p.id)}
                      className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[#F6F2E9]"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-[#0F1B15]">{itemsLabel(p)}</span>
                        <span className="block text-xs text-[#5C6A62]">{formatDate(p.scheduledDate)}</span>
                      </span>
                      <StatusBadge status={p.status} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="space-y-3" aria-label="Shortcuts">
            {actions.map(({ label, hint, icon: Icon, tab }) => (
              <button
                key={tab}
                onClick={() => onNavigateTab(tab)}
                className="swms-card flex w-full items-center justify-between gap-4 p-4 text-left"
              >
                <span className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#E4F1EA] text-[#0E7C57]">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span>
                    <span className="block text-sm font-medium text-[#0F1B15]">{label}</span>
                    <span className="block text-xs text-[#5C6A62]">{hint}</span>
                  </span>
                </span>
                <ArrowRight className="h-4 w-4 text-[#5C6A62]" aria-hidden />
              </button>
            ))}
          </section>
        </div>
      </div>
    </div>
  );
};
