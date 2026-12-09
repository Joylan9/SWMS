import { useEffect, useRef } from 'react';
import { openStream } from '../lib/api.js';

const EVENTS = [
  'notification',
  'pickup_status_changed',
  'collector_location_updated',
  'doorstep_pin_generated',
  'points_updated',
];

/**
 * Subscribe to the SWMS SSE stream.
 * @param {Record<string, (data: any) => void>} handlers  keyed by event name
 */
export function useSSE(handlers) {
  const ref = useRef(handlers);
  ref.current = handlers;

  useEffect(() => {
    const es = openStream();
    EVENTS.forEach((name) => {
      es.addEventListener(name, (e) => {
        try { ref.current?.[name]?.(JSON.parse(e.data)); } catch {}
      });
    });
    es.onerror = () => {}; // SSE auto-reconnects
    return () => es.close();
  }, []);
}
