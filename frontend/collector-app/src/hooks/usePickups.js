/**
 * hooks/usePickups.js
 * Fetches and maintains the pickups list with polling + SSE invalidation.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { getPickups, getPickup } from '../lib/api.js';

const POLL_INTERVAL_MS = 30_000; // poll every 30s as a fallback

/**
 * Returns { pickups, loading, error, refresh } for the current collector.
 */
export function usePickups() {
  const [pickups, setPickups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const timerRef = useRef(null);

  const fetchPickups = useCallback(async (showLoading = false) => {
    if (showLoading) setLoading(true);
    setError(null);
    try {
      const data = await getPickups();
      // Backend may return an array directly or wrapped in { pickups: [] }
      const list = Array.isArray(data) ? data : (data?.pickups ?? []);
      setPickups(list);
    } catch (err) {
      setError(err.message || 'Failed to load pickups');
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial fetch
  useEffect(() => {
    fetchPickups(true);
  }, [fetchPickups]);

  // Polling fallback
  useEffect(() => {
    timerRef.current = setInterval(() => fetchPickups(false), POLL_INTERVAL_MS);
    return () => clearInterval(timerRef.current);
  }, [fetchPickups]);

  /**
   * Optimistically update a single pickup in state from an SSE event,
   * then do a targeted re-fetch for accuracy.
   */
  const updatePickup = useCallback(async (pickupId) => {
    try {
      const updated = await getPickup(pickupId);
      setPickups((prev) =>
        prev.map((p) => (p.id === pickupId ? updated : p))
      );
    } catch {
      // Fallback: full refresh
      fetchPickups(false);
    }
  }, [fetchPickups]);

  return {
    pickups,
    loading,
    error,
    refresh: () => fetchPickups(true),
    updatePickup,
  };
}

/**
 * Returns { pickup, loading, error, refresh } for a single pickup.
 * @param {string} pickupId
 */
export function usePickupDetail(pickupId) {
  const [pickup, setPickup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetch = useCallback(async () => {
    if (!pickupId) return;
    setError(null);
    try {
      const data = await getPickup(pickupId);
      setPickup(data);
    } catch (err) {
      setError(err.message || 'Failed to load pickup details');
    } finally {
      setLoading(false);
    }
  }, [pickupId]);

  useEffect(() => {
    setLoading(true);
    fetch();
  }, [fetch]);

  return { pickup, loading, error, refresh: fetch, setPickup };
}
