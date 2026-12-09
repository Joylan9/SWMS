import React, { useEffect, useState } from 'react';
import { Button } from '../components/ui/Button';
import { api, PrivacyNotice } from '../lib/api';

interface ConsentPageProps {
  onAccepted: () => void;
  onDecline: () => void;
}

/** Shown after login until the current privacy notice is accepted (DPDP Act 2023, s.5 and s.6). */
export const ConsentPage: React.FC<ConsentPageProps> = ({ onAccepted, onDecline }) => {
  const [notice, setNotice] = useState<PrivacyNotice | null>(null);
  const [adult, setAdult] = useState(false);
  const [service, setService] = useState(false);
  const [optional, setOptional] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  useEffect(() => {
    api.getPrivacyNotice().then(setNotice).catch(() => setProblem('Could not load the privacy notice. Check your connection and try again.'));
  }, []);

  const submit = async () => {
    setBusy(true);
    setProblem('');
    try {
      await api.saveConsents({ SERVICE: true, AGE_18_PLUS: true, ...optional }, 'signup');
      onAccepted();
    } catch (e) {
      setProblem(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const optionalPurposes = notice?.purposes.filter((p) => !p.required) ?? [];
  const servicePurpose = notice?.purposes.find((p) => p.id === 'SERVICE');

  return (
    <main className="min-h-screen bg-[#F6F2E9] px-4 py-8 flex justify-center">
      <div className="w-full max-w-xl">
        <h1 className="text-2xl font-bold text-[#0F1B15]">Before you continue</h1>
        <p className="mt-2 text-sm text-[#44504A] leading-relaxed">
          We need your permission to use your personal data. Please read this short notice. You can change your optional choices or delete your account at any time from Profile.
        </p>

        {!notice && !problem && <p className="mt-8 text-sm text-[#5C6A62]">Loading notice…</p>}
        {problem && (
          <p role="alert" className="mt-6 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {problem}
          </p>
        )}

        {notice && (
          <>
            <section className="mt-6 rounded-xl border border-[#E7DFCD] bg-white p-5">
              <h2 className="text-sm font-semibold text-[#0F1B15]">What we collect and why</h2>
              <ul className="mt-3 space-y-2 text-sm text-[#44504A]">
                {notice.dataWeCollect.map((d) => (
                  <li key={d.item}>
                    <span className="font-medium text-[#0F1B15]">{d.item}.</span> {d.why}
                  </li>
                ))}
              </ul>
              <details className="mt-4 text-sm text-[#44504A]">
                <summary className="cursor-pointer font-medium text-[#0E7C57]">Who sees it, how long we keep it, your rights</summary>
                <h3 className="mt-3 font-semibold text-[#0F1B15]">Who sees it</h3>
                <ul className="mt-1 list-disc pl-5 space-y-1">{notice.sharing.map((t) => <li key={t}>{t}</li>)}</ul>
                <h3 className="mt-3 font-semibold text-[#0F1B15]">How long we keep it</h3>
                <ul className="mt-1 list-disc pl-5 space-y-1">{notice.retention.map((t) => <li key={t}>{t}</li>)}</ul>
                <h3 className="mt-3 font-semibold text-[#0F1B15]">Your rights</h3>
                <ul className="mt-1 list-disc pl-5 space-y-1">{notice.rights.map((t) => <li key={t}>{t}</li>)}</ul>
                <h3 className="mt-3 font-semibold text-[#0F1B15]">Grievance Officer</h3>
                <p className="mt-1">
                  {notice.grievance.name} · {notice.grievance.email} · {notice.grievance.address}. We reply within {notice.grievance.responseDays} days.
                </p>
              </details>
              <p className="mt-4 text-xs text-[#5C6A62]">
                {notice.fiduciary} · Notice version {notice.version}
              </p>
            </section>

            <fieldset className="mt-6 space-y-3">
              <legend className="text-sm font-semibold text-[#0F1B15]">Required</legend>
              <label className="flex items-start gap-3 text-sm text-[#0F1B15]">
                <input type="checkbox" className="mt-1 h-4 w-4 accent-[#0E7C57]" checked={adult} onChange={(e) => setAdult(e.target.checked)} />
                <span>I am 18 years or older.</span>
              </label>
              <label className="flex items-start gap-3 text-sm text-[#0F1B15]">
                <input type="checkbox" className="mt-1 h-4 w-4 accent-[#0E7C57]" checked={service} onChange={(e) => setService(e.target.checked)} />
                <span>{servicePurpose?.description}</span>
              </label>
            </fieldset>

            {optionalPurposes.length > 0 && (
              <fieldset className="mt-6 space-y-3">
                <legend className="text-sm font-semibold text-[#0F1B15]">Optional (off by default)</legend>
                {optionalPurposes.map((p) => (
                  <label key={p.id} className="flex items-start gap-3 text-sm text-[#0F1B15]">
                    <input
                      type="checkbox"
                      className="mt-1 h-4 w-4 accent-[#0E7C57]"
                      checked={!!optional[p.id]}
                      onChange={(e) => setOptional((o) => ({ ...o, [p.id]: e.target.checked }))}
                    />
                    <span>
                      <span className="font-medium">{p.label}.</span> {p.description}
                    </span>
                  </label>
                ))}
              </fieldset>
            )}

            <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
              <Button variant="ghost" onClick={onDecline} disabled={busy}>
                Not now, sign out
              </Button>
              <Button onClick={submit} loading={busy} disabled={!adult || !service}>
                Agree and continue
              </Button>
            </div>
          </>
        )}
      </div>
    </main>
  );
};
