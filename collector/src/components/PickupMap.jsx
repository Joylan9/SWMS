import React, { useEffect, useRef, useImperativeHandle, forwardRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

/**
 * PickupMap — Leaflet map showing customer pickup pin + live collector location.
 * Exposes imperative handle: updateCollector(lat, lng) for live updates.
 */
const PickupMap = forwardRef(function PickupMap(
  { customerLocation, collectorLocation, collectorName = 'Collector', className = 'h-64 w-full' },
  ref
) {
  const containerRef    = useRef(null);
  const mapRef          = useRef(null);
  const customerMarker  = useRef(null);
  const collectorMarker = useRef(null);
  const routeLine       = useRef(null);

  useImperativeHandle(ref, () => ({
    updateCollector(lat, lng) {
      if (collectorMarker.current) {
        collectorMarker.current.setLatLng([lat, lng]);
      }
      if (routeLine.current && customerLocation) {
        routeLine.current.setLatLngs([[lat, lng], customerLocation]);
      }
    },
  }));

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    // Fix default marker icon assets
    delete L.Icon.Default.prototype._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
      iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
      shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    });

    const center = customerLocation || collectorLocation || [12.8732, 74.8474];
    const map = L.map(containerRef.current, {
      center,
      zoom: 15,
      zoomControl: false,
      attributionControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    // ── Customer Pin ───────────────────────────────────────────────────────
    if (customerLocation) {
      const customerIcon = L.divIcon({
        className: 'custom-customer-pin',
        html: `
          <div style="
            width: 38px; height: 38px; border-radius: 50% 50% 50% 0;
            background: linear-gradient(135deg, #3E8E41, #8BC83F);
            border: 3px solid #ffffff; box-shadow: 0 4px 14px rgba(62,142,65,0.45);
            transform: rotate(-45deg); display: flex; align-items: center; justify-content: center;
          ">
            <span style="transform: rotate(45deg); font-size: 16px;">📦</span>
          </div>
        `,
        iconSize: [38, 38],
        iconAnchor: [19, 38],
      });

      customerMarker.current = L.marker(customerLocation, { icon: customerIcon })
        .addTo(map)
        .bindPopup('<b>Customer Pickup Location</b>', { closeButton: false });
    }

    // ── Collector Truck Pin ─────────────────────────────────────────────────
    if (collectorLocation) {
      const truckIcon = L.divIcon({
        className: 'custom-collector-pin',
        html: `
          <div style="
            width: 38px; height: 38px; border-radius: 50%;
            background: #1A1B20; border: 3px solid #8BC83F;
            box-shadow: 0 4px 14px rgba(0,0,0,0.3);
            display: flex; align-items: center; justify-content: center; font-size: 18px;
          ">
            🚚
          </div>
        `,
        iconSize: [38, 38],
        iconAnchor: [19, 19],
      });

      collectorMarker.current = L.marker(collectorLocation, { icon: truckIcon })
        .addTo(map)
        .bindPopup(`<b>${collectorName}</b>`, { closeButton: false });

      if (customerLocation) {
        routeLine.current = L.polyline([collectorLocation, customerLocation], {
          color: '#3E8E41',
          weight: 4,
          opacity: 0.8,
          dashArray: '8, 6',
        }).addTo(map);

        const bounds = L.latLngBounds([customerLocation, collectorLocation]);
        map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
      }
    }

    mapRef.current = map;

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [customerLocation, collectorLocation, collectorName]);

  return (
    <div ref={containerRef} className={`rounded-3xl overflow-hidden border border-[#E6E1D6] ${className}`} />
  );
});

export default PickupMap;
