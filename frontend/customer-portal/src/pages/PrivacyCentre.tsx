import React, { useEffect, useState } from 'react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { useToast } from '../components/ui/Toast';
import { api, ConsentState, PrivacyNotice } from '../lib/api';

interface PrivacyCentreProps {
  onAccountDeleted: () => void;
}

export const PrivacyCentre: React.FC<PrivacyCentreProps> = ({ onAccountDeleted }) => {
  const { success, error } = useToast();
  const [notice, setNotice] = useState<PrivacyNotice | null>(null);
  const [consents, setConsents] = useState<ConsentState | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    api.getPrivacyNotice().then(setNotice).catch(() => {});
    api.getConsents().then(setConsents).catch(() => {});
  }, []);

  const toggle = async (id: string, granted: boolean) => {
    setSaving(id);
    try {
      setConsents(await api.saveConsents({ [id]: granted }, 'privacy-centre'));
      success(granted ? 'Permission given' : 'Permission withdrawn');
    } catch (e) {
      error('Could not save your choice', e instanceof Error ? e.message : undefined);
    } finally {
      setSaving(null);
    }
  };

  const download = async () => {
    setExporting(true);
    try {
      const data = await api.exportMyData();
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `swms-my-data-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      error('Could not export your data', e instanceof Error ? e.message : undefined);
    } finally {
      setExporting(false);
    }
  };

  const deleteAccount = async () => {
    setDeleting(true);
    try {
      await api.deleteMyAccount();
      onAccountDeleted();
    } catch (e) {
      error('Could not delete your account', e instanceof Error ? e.message : undefined);
      setDeleting(false);
    }
  };

  const optional = notice?.purposes.filter((p) => !p.required) ?? [];

  return (
    <div className="space-y-6 max-w-2xl">
      <Card className="p-6 space-y-4">
        <div>
          <h3 className="text-lg font-semibold text-[#0F1B15]">Your permissions</h3>
          <p className="text-sm text-[#5C6A62] mt-1">
            Withdrawing a permission is as easy as giving it. Pickups need the basic permission you gave at sign-up; to withdraw that, delete your account below.
          </p>
        </div>
        {optional.map((p) => {
          const on = consents?.purposes[p.id]?.granted ?? false;
          return (
            <label key={p.id} className="flex items-start justify-between gap-4 border-t border-[#E7DFCD] pt-4 text-sm">
              <span>
                <span className="block font-medium text-[#0F1B15]">{p.label}</span>
                <span className="block text-[#5C6A62]">{p.description}</span>
              </span>
              <input
                type="checkbox"
                role="switch"
                className="mt-1 h-5 w-5 shrink-0 accent-[#0E7C57]"
                checked={on}
                disabled={!consents || saving === p.id}
                onChange={(e) => toggle(p.id, e.target.checked)}
              />
            </label>
          );
        })}
      </Card>

      <Card className="p-6 space-y-3">
        <h3 className="text-lg font-semibold text-[#0F1B15]">Your data</h3>
        <p className="text-sm text-[#5C6A62]">
          Download everything we hold about you: account, addresses, pickups, payments, rewards, complaints and your consent history.
        </p>
        <Button variant="secondary" onClick={download} loading={exporting}>
          Download my data
        </Button>
      </Card>

      {notice && (
        <Card className="p-6 space-y-2 text-sm text-[#44504A]">
          <h3 className="text-lg font-semibold text-[#0F1B15]">Questions or complaints</h3>
          <p>
            Contact our Grievance Officer: <span className="font-medium text-[#0F1B15]">{notice.grievance.name}</span>,{' '}
            {notice.grievance.configured ? (
              <a className="text-[#0E7C57] underline" href={`mailto:${notice.grievance.email}`}>{notice.grievance.email}</a>
            ) : (
              notice.grievance.email
            )}
            . We reply within {notice.grievance.responseDays} days. If you are not satisfied, you can complain to the Data Protection Board of India.
          </p>
          <p className="text-xs text-[#5C6A62]">Notice version {notice.version}</p>
        </Card>
      )}

      <Card className="p-6 space-y-3 border-red-200">
        <h3 className="text-lg font-semibold text-red-700">Delete my account</h3>
        <p className="text-sm text-[#5C6A62]">
          This removes your profile, addresses, rewards, complaints and listings, and cannot be undone. Pickup and payment records stay without your name or address, because tax law requires it.
        </p>
        <Button variant="danger" onClick={() => { setTyped(''); setConfirmOpen(true); }}>
          Delete my account
        </Button>
      </Card>

      <Modal isOpen={confirmOpen} onClose={() => !deleting && setConfirmOpen(false)} title="Delete your account?">
        <div className="space-y-4 text-sm text-[#44504A]">
          <p>
            Type <span className="font-mono font-semibold text-[#0F1B15]">DELETE</span> to confirm. You will be signed out straight away.
          </p>
          <input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            aria-label="Type DELETE to confirm"
            autoComplete="off"
            className="w-full rounded-lg border border-[#E7DFCD] px-3 py-2 font-mono"
          />
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setConfirmOpen(false)} disabled={deleting}>Keep my account</Button>
            <Button variant="danger" onClick={deleteAccount} loading={deleting} disabled={typed !== 'DELETE'}>Delete permanently</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
