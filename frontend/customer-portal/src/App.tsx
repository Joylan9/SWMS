import React, { useState, useEffect } from 'react';
import { ToastProvider, useToast } from './components/ui/Toast';
import { OfflineBanner } from './components/ui/OfflineBanner';
import { AppLayout } from './components/layout/AppLayout';
import { AuthPage } from './pages/AuthPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { HomePage } from './pages/HomePage';
import { PickupsPage } from './pages/PickupsPage';
import { LiveTrackingPage } from './pages/LiveTrackingPage';
import { EcoExchangePage } from './pages/EcoExchangePage';
import { RewardsPage } from './pages/RewardsPage';
import { ComplaintsPage } from './pages/ComplaintsPage';
import { ProfilePage } from './pages/ProfilePage';
import { SchedulePickupWizard } from './pages/SchedulePickupWizard';
import InstallPrompt from './pwa/InstallPrompt';
import { api, getToken, setToken } from './lib/api';
import { Logo } from './components/brand/Logo';
import { ConsentPage } from './pages/ConsentPage';
import { User, CustomerProfile, Address, Pickup, EcoStats } from './lib/types';

function AppContent() {
  const [loading, setLoading] = useState<boolean>(true);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [needsOnboarding, setNeedsOnboarding] = useState<boolean>(false);
  const [needsConsent, setNeedsConsent] = useState<boolean>(false);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [pickups, setPickups] = useState<Pickup[]>([]);
  const [stats, setStats] = useState<EcoStats | null>(null);

  // Navigation state
  const [currentTab, setCurrentTab] = useState<string>('home');
  const [trackingPickupId, setTrackingPickupId] = useState<string | null>(null);
  const [complaintPickupId, setComplaintPickupId] = useState<string | undefined>(undefined);
  const [isScheduleWizardOpen, setIsScheduleWizardOpen] = useState<boolean>(false);

  useEffect(() => {
    loadSession();
    const signedOut = () => { setUser(null); setProfile(null); setCurrentTab('home'); };
    const consentNeeded = () => setNeedsConsent(true);
    window.addEventListener('swms:signed-out', signedOut);
    window.addEventListener('swms:consent-required', consentNeeded);
    return () => {
      window.removeEventListener('swms:signed-out', signedOut);
      window.removeEventListener('swms:consent-required', consentNeeded);
    };
  }, []);

  const loadSession = async () => {
    if (!getToken()) {
      setLoading(false);
      return;
    }
    try {
      const session = await api.getSession();
      if (session?.user) {
        setUser(session.user);
        setProfile(session.profile);
        setNeedsOnboarding(session.needsOnboarding);
        setNeedsConsent(session.consentRequired);
        if (session.consentRequired) return;

        // Load supplementary customer data
        const [addrs, pkps, prof] = await Promise.all([
          api.getAddresses().catch(() => []),
          api.getPickups().catch(() => []),
          api.getProfile().catch(() => null),
        ]);

        setAddresses(addrs);
        setPickups(pkps);
        if (prof?.stats) setStats(prof.stats);
      }
    } catch (err) {
      console.error('Session load error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAuthSuccess = (userId: string, reqOnboarding: boolean) => {
    setNeedsOnboarding(reqOnboarding);
    loadSession();
  };

  const handleOnboardingComplete = () => {
    setNeedsOnboarding(false);
    loadSession();
  };

  const handleLogout = () => {
    setToken(null);
    setNeedsConsent(false);
    setUser(null);
    setProfile(null);
    setCurrentTab('home');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F6F2E9] flex flex-col items-center justify-center gap-4" role="status" aria-live="polite">
        <Logo size={48} />
        <p className="text-sm text-[#5C6A62]">Loading…</p>
      </div>
    );
  }

  // Not authenticated
  if (!user) {
    return <AuthPage onSuccess={handleAuthSuccess} />;
  }

  if (needsConsent) {
    return <ConsentPage onAccepted={() => { setNeedsConsent(false); loadSession(); }} onDecline={handleLogout} />;
  }

  // Logged in but hasn't completed 3-step onboarding
  if (needsOnboarding) {
    return <OnboardingPage onComplete={handleOnboardingComplete} />;
  }

  const defaultAddress = addresses.find((a) => a.isDefault) || addresses[0];

  return (
    <>
      <OfflineBanner />
      <AppLayout
        currentTab={currentTab}
        onTabChange={(tab) => {
          setTrackingPickupId(null);
          setCurrentTab(tab);
        }}
        onOpenScheduleWizard={() => setIsScheduleWizardOpen(true)}
        profile={profile}
        defaultAddress={defaultAddress}
      >
        {/* Active View Router */}
        {trackingPickupId ? (
          <LiveTrackingPage
            pickupId={trackingPickupId}
            onBack={() => setTrackingPickupId(null)}
            onPickupUpdated={() => {
              api.getPickups().then(setPickups);
              api.getProfile().then((p) => p && setStats(p.stats));
              window.dispatchEvent(new Event('swms:rewards-updated'));
            }}
          />
        ) : (
          <>
            {currentTab === 'home' && (
              <HomePage
                stats={stats}
                profile={profile}
                pickups={pickups}
                onNavigateTab={(tab) => setCurrentTab(tab)}
                onOpenScheduleWizard={() => setIsScheduleWizardOpen(true)}
                onTrackPickup={(id) => setTrackingPickupId(id)}
                onViewPickupDetails={(id) => {
                  setCurrentTab('pickups');
                }}
              />
            )}

            {currentTab === 'pickups' && (
              <PickupsPage
                pickups={pickups}
                onOpenScheduleWizard={() => setIsScheduleWizardOpen(true)}
                onTrackPickup={(id) => setTrackingPickupId(id)}
                onOpenComplaints={(pid) => {
                  setComplaintPickupId(pid);
                  setCurrentTab('complaints');
                }}
                onRefreshPickups={() => {
                  api.getPickups().then(setPickups);
                  api.getProfile().then((p) => p && setStats(p.stats));
                }}
              />
            )}

            {currentTab === 'exchange' && <EcoExchangePage />}

            {currentTab === 'rewards' && <RewardsPage />}

            {currentTab === 'complaints' && (
              <ComplaintsPage initialPickupId={complaintPickupId} />
            )}

            {currentTab === 'profile' && (
              <ProfilePage
                profile={profile}
                onProfileUpdated={() => loadSession()}
                onLogout={handleLogout}
              />
            )}
          </>
        )}
      </AppLayout>

      <InstallPrompt
        hidden={currentTab === 'profile'}
        onOpenGuide={() => {
          sessionStorage.setItem('swms:profile-tab', 'install');
          setTrackingPickupId(null);
          setCurrentTab('profile');
        }}
      />

      {/* Global Schedule Pickup Wizard Modal */}
      <SchedulePickupWizard
        isOpen={isScheduleWizardOpen}
        onClose={() => setIsScheduleWizardOpen(false)}
        onPickupCreated={(pickupId) => {
          api.getPickups().then(setPickups);
          setTrackingPickupId(pickupId);
        }}
        addresses={addresses}
      />
    </>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AppContent />
    </ToastProvider>
  );
}
