import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { adminApi } from '../../lib/api';

function RatingStars({ rating }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
      <svg width="11" height="11" viewBox="0 0 24 24" fill="#F59E0B" stroke="#F59E0B" strokeWidth="1.5">
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
      </svg>
      <span style={{ fontSize: 12, fontWeight: 700, color: '#374151' }}>{rating}</span>
    </div>
  );
}

function Bar({ value, delay }) {
  return (
    <div style={{ height: 3, borderRadius: 100, background: '#F3F4F6', overflow: 'hidden', marginTop: 6 }}>
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${value}%` }}
        transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], delay }}
        style={{ height: '100%', borderRadius: 100, background: 'linear-gradient(90deg, #0E7C57, #4ADE80)' }}
      />
    </div>
  );
}

export default function CollectorOverview({ onManage }) {
  const [collectors, setCollectors] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchCollectors = useCallback(async () => {
    try {
      const res = await adminApi.getCollectors({ limit: 10 });
      if (res?.data) {
        setCollectors(res.data);
      }
    } catch (err) {
      console.error('Failed to load collectors for overview:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCollectors();
    const interval = setInterval(fetchCollectors, 15000);
    return () => clearInterval(interval);
  }, [fetchCollectors]);

  const onlineCount = collectors.filter(c => (c.isOnline ?? c.online ?? true)).length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.42, duration: 0.45 }}
      style={{
        background: '#fff', border: '1px solid #E7DFCD',
        borderRadius: 16, padding: '20px 22px',
        display: 'flex', flexDirection: 'column',
        boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <div style={{
              width: 26, height: 26, borderRadius: 8, background: '#E4F1EA',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#0E7C57" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
              </svg>
            </div>
            <h2 style={{ fontSize: 14, fontWeight: 700, color: '#0F1B15', letterSpacing: '-0.02em', margin: 0 }}>
              Collector Overview
            </h2>
          </div>
          <p style={{ fontSize: 12, color: '#6B756E', margin: 0 }}>
            <span style={{ color: '#0E7C57', fontWeight: 700 }}>{onlineCount}</span> of {collectors.length} online now
          </p>
        </div>
        {onManage ? (
          <button
            onClick={onManage}
            style={{ fontSize: 12, fontWeight: 600, color: '#0E7C57', background: 'none', border: 'none', cursor: 'pointer' }}
          >
            Manage →
          </button>
        ) : (
          <span style={{ fontSize: 12, fontWeight: 600, color: '#0E7C57' }}>
            Live
          </span>
        )}
      </div>

      {/* List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
        {loading && collectors.length === 0 ? (
          <div style={{ padding: 20, textAlign: 'center', color: '#6B756E', fontSize: 13 }}>
            Loading collectors...
          </div>
        ) : collectors.length === 0 ? (
          <div style={{ padding: 20, textAlign: 'center', color: '#6B756E', fontSize: 13 }}>
            No collectors registered
          </div>
        ) : (
          collectors.map((c, i) => {
            const isOnline = c.isOnline ?? c.online ?? true;
            const initials = c.name ? c.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() : 'CO';
            const rating = Number(c.rating || 4.9).toFixed(1);
            const ratePercent = Math.min(100, Math.round((Number(rating) / 5) * 100));
            const subtitle = `${c.activePickups ?? 0} active pickups · ${c.vehicleType || c.vehicleNumber || 'Field Agent'}`;

            return (
              <motion.div
                key={c.id}
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 + i * 0.05 }}
                style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '10px 12px', borderRadius: 12,
                  background: '#F9FAFB', cursor: 'pointer',
                  transition: 'background 0.15s',
                }}
                onMouseEnter={e => { e.currentTarget.style.background = '#E4F1EA'; }}
                onMouseLeave={e => { e.currentTarget.style.background = '#F9FAFB'; }}
              >
                {/* Avatar + status dot */}
                <div style={{ position: 'relative', flexShrink: 0 }}>
                  <div style={{
                    width: 38, height: 38, borderRadius: 11,
                    background: isOnline ? 'linear-gradient(135deg, #BBF7D0, #86EFAC)' : '#E7DFCD',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 12, fontWeight: 800,
                    color: isOnline ? '#095C41' : '#6B756E',
                  }}>
                    {initials}
                  </div>
                  <div style={{
                    position: 'absolute', bottom: -1, right: -1,
                    width: 10, height: 10, borderRadius: '50%',
                    background: isOnline ? '#0E7C57' : '#D1D5DB',
                    border: '2px solid #F9FAFB',
                  }} />
                </div>

                {/* Info */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 }}>
                    <p style={{ fontSize: 13, fontWeight: 700, color: '#0F1B15', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', letterSpacing: '-0.01em', margin: 0 }}>
                      {c.name}
                    </p>
                    <RatingStars rating={rating} />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: 11, color: '#6B756E' }}>
                      {subtitle}
                    </span>
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#095C41' }}>{ratePercent}%</span>
                  </div>
                  <Bar value={ratePercent} delay={0.1 + i * 0.05} />
                </div>
              </motion.div>
            );
          })
        )}
      </div>
    </motion.div>
  );
}
