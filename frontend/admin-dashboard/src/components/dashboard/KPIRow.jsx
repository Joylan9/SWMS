import { useCountUp } from '../../hooks/useCountUp';

// Only figures the server actually reports. No trends or charts that are not backed by data.
function Figure({ label, value, unit, hint, index }) {
  const count = useCountUp(value, 900, index * 60);
  return (
    <div style={{
      flex: '1 1 160px', minWidth: 0, background: '#fff', border: '1px solid #E7DFCD',
      borderRadius: 12, padding: '18px 20px',
    }}>
      <p style={{ fontSize: 13, color: '#5C6A62', margin: 0 }}>{label}</p>
      <p style={{ fontSize: 30, fontWeight: 600, color: '#0F1B15', margin: '6px 0 0', lineHeight: 1, fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }}>
        {unit === '₹' ? '₹' : ''}{count.toLocaleString('en-IN')}
      </p>
      {hint && <p style={{ fontSize: 12, color: '#5C6A62', margin: '8px 0 0' }}>{hint}</p>}
    </div>
  );
}

export default function KPIRow({ stats }) {
  const s = stats?.pickupsByStatus || {};
  const inProgress = ['REQUESTED', 'ASSIGNED', 'ACCEPTED', 'EN_ROUTE', 'ARRIVED', 'COLLECTING', 'COLLECTED', 'VERIFIED']
    .reduce((n, k) => n + (s[k] || 0), 0);

  const figures = [
    { label: 'Total pickups', value: stats?.totalPickups ?? 0, hint: `${stats?.completedPickups ?? 0} completed` },
    { label: 'In progress', value: inProgress, hint: 'Booked or on the road' },
    { label: 'Customers', value: stats?.totalUsers ?? 0, hint: 'Registered accounts' },
    { label: 'Revenue', value: Math.round((stats?.revenueMinor || 0) / 100), unit: '₹', hint: 'Successful payments' },
    { label: 'Open complaints', value: stats?.openComplaints ?? 0, hint: 'Need a reply' },
  ];

  return (
    <div style={{ display: 'flex', gap: 14, marginBottom: 20, flexWrap: 'wrap' }}>
      {figures.map((f, i) => <Figure key={f.label} {...f} index={i} />)}
    </div>
  );
}
