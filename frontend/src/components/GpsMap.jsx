import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { MapPin } from 'lucide-react';
import { formatDate, formatTime } from '../utils/formatters';
import { TILE_PROVIDERS } from '../utils/mapTiles';

const DEFAULT_CENTER = [20.2961, 85.8245];

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildMarkerIcon(isLatest, isEmergency) {
  const size = isLatest ? 30 : 22;
  const fill = isEmergency ? '#B91C1C' : '#DC2626';
  const strokeWidth = isLatest ? 3 : 2;
  const pulseMarkup = isLatest ? '<span class="gps-latest-pulse"></span>' : '';

  return L.divIcon({
    className: 'gps-marker-wrapper',
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size + 2],
    html: `
      <div style="position:relative;width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;">
        ${pulseMarkup}
        <svg viewBox="0 0 24 24" width="${size}" height="${size}" style="position:relative;filter:drop-shadow(0 2px 4px rgba(15,23,42,0.35));">
          <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"
                fill="${fill}" stroke="#ffffff" stroke-width="${strokeWidth}" />
          <circle cx="12" cy="9" r="2.8" fill="#ffffff" />
        </svg>
      </div>
    `,
  });
}

function buildPopupHtml(record, isLatest) {
  const sosBadge = record.sos
    ? '<span style="background:#FEE2E2;color:#B91C1C;padding:2px 6px;border-radius:9999px;font-weight:700;font-size:11px;">SOS Activated</span>'
    : '<span style="background:#DCFCE7;color:#15803D;padding:2px 6px;border-radius:9999px;font-weight:600;font-size:11px;">Normal</span>';

  const fallBadge = record.fallDetected
    ? '<span style="background:#FEE2E2;color:#B91C1C;padding:2px 6px;border-radius:9999px;font-weight:700;font-size:11px;">Fall Detected</span>'
    : '<span style="background:#DCFCE7;color:#15803D;padding:2px 6px;border-radius:9999px;font-weight:600;font-size:11px;">No Fall</span>';

  return `
    <div style="min-width:220px;font-family:Inter,system-ui,sans-serif;font-size:12px;color:#0F172A;">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;padding-bottom:6px;border-bottom:1px solid #E2E8F0;">
        <strong style="font-size:13px;color:#0F172A;">${
          isLatest ? 'Latest Stick Location' : 'Recorded GPS Point'
        }</strong>
        <span style="color:#64748B;font-size:11px;">${escapeHtml(record.deviceId || 'BLIND-STICK-01')}</span>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:8px;">
        <div><span style="color:#64748B;">SpO2:</span> <strong>${escapeHtml(record.spo2)}%</strong></div>
        <div><span style="color:#64748B;">Pulse:</span> <strong>${escapeHtml(record.pulseRate)} BPM</strong></div>
        <div><span style="color:#64748B;">Temp:</span> <strong>${Number(record.temperature).toFixed(1)} °C</strong></div>
        <div><span style="color:#64748B;">Lat:</span> <strong>${Number(record.latitude).toFixed(4)}</strong></div>
        <div style="grid-column:span 2;"><span style="color:#64748B;">Longitude:</span> <strong>${Number(record.longitude).toFixed(4)}</strong></div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
        ${sosBadge}
        ${fallBadge}
      </div>
      <div style="color:#475569;font-size:11px;border-top:1px solid #F1F5F9;padding-top:6px;">
        <div>Date: <strong>${escapeHtml(formatDate(record.createdAt))}</strong></div>
        <div>Time: <strong>${escapeHtml(formatTime(record.createdAt))}</strong></div>
      </div>
    </div>
  `;
}

export default function GpsMap({
  records = [],
  latest = null,
  heightClass = 'h-[320px] sm:h-[380px] lg:h-[420px]',
  title = 'Interactive GPS Location Map',
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const tileLayerRef = useRef(null);
  const markersLayerRef = useRef(null);
  const markersByIdRef = useRef(new Map());
  const polylineRef = useRef(null);
  const hasInitialFitRef = useRef(false);

  const [providerIndex, setProviderIndex] = useState(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: DEFAULT_CENTER,
      zoom: 5,
      zoomControl: false,
    });

    L.control.zoom({ position: 'topright' }).addTo(map);

    const markersLayer = L.layerGroup().addTo(map);
    const polyline = L.polyline([], {
      color: '#2563EB',
      weight: 3,
      opacity: 0.8,
      dashArray: '6 6',
    }).addTo(map);

    mapRef.current = map;
    markersLayerRef.current = markersLayer;
    polylineRef.current = polyline;

    const resizeTimer = setTimeout(() => {
      map.invalidateSize();
    }, 150);

    let resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        map.invalidateSize();
      });
      resizeObserver.observe(el);
    }

    return () => {
      clearTimeout(resizeTimer);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      markersLayerRef.current = null;
      polylineRef.current = null;
      markersByIdRef.current.clear();
      hasInitialFitRef.current = false;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
      tileLayerRef.current = null;
    }

    const provider = TILE_PROVIDERS[providerIndex] || TILE_PROVIDERS[0];
    let errorCount = 0;
    let loadedAny = false;

    const layer = L.tileLayer(provider.url, provider.options);

    const switchNextProvider = () => {
      if (loadedAny) return;
      if (providerIndex < TILE_PROVIDERS.length - 1) {
        setProviderIndex((prev) => (prev === providerIndex ? prev + 1 : prev));
      }
    };

    layer.on('tileload', () => {
      loadedAny = true;
      errorCount = 0;
    });

    layer.on('tileerror', () => {
      if (loadedAny) return;
      errorCount += 1;
      if (errorCount >= 3) {
        switchNextProvider();
      }
    });

    const watchdog = setTimeout(() => {
      if (!loadedAny) {
        switchNextProvider();
      }
    }, 5000);

    layer.addTo(map);
    tileLayerRef.current = layer;

    return () => {
      clearTimeout(watchdog);
      if (tileLayerRef.current === layer) {
        map.removeLayer(layer);
        tileLayerRef.current = null;
      }
    };
  }, [providerIndex]);

  useEffect(() => {
    const map = mapRef.current;
    const markersLayer = markersLayerRef.current;
    const polyline = polylineRef.current;
    if (!map || !markersLayer || !polyline) return;

    const validRecords = records.filter((r) => {
      const lat = Number(r.latitude);
      const lng = Number(r.longitude);
      return Number.isFinite(lat) && Number.isFinite(lng) && !(lat === 0 && lng === 0);
    });

    const chronological = [...validRecords].sort(
      (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
    );
    const latestId = latest?._id || chronological[chronological.length - 1]?._id;
    const currentIds = new Set(chronological.map((r) => r._id));

    for (const [id, marker] of markersByIdRef.current.entries()) {
      if (!currentIds.has(id)) {
        markersLayer.removeLayer(marker);
        markersByIdRef.current.delete(id);
      }
    }

    const latLngs = [];
    for (const rec of chronological) {
      const coords = [Number(rec.latitude), Number(rec.longitude)];
      latLngs.push(coords);

      const isLatest = rec._id === latestId;
      const isEmergency = Boolean(rec.sos || rec.fallDetected);
      const icon = buildMarkerIcon(isLatest, isEmergency);
      const popupHtml = buildPopupHtml(rec, isLatest);

      const existingMarker = markersByIdRef.current.get(rec._id);
      if (existingMarker) {
        existingMarker.setLatLng(coords);
        existingMarker.setIcon(icon);
        existingMarker.setZIndexOffset(isLatest ? 1000 : 0);
        existingMarker.setPopupContent(popupHtml);
      } else {
        const marker = L.marker(coords, {
          icon,
          zIndexOffset: isLatest ? 1000 : 0,
        }).bindPopup(popupHtml, { maxWidth: 280 });
        marker.addTo(markersLayer);
        markersByIdRef.current.set(rec._id, marker);
      }
    }

    if (latLngs.length > 1) {
      polyline.setLatLngs(latLngs);
      if (!map.hasLayer(polyline)) {
        polyline.addTo(map);
      }
    } else {
      polyline.setLatLngs([]);
    }

    if (latLngs.length > 0) {
      if (!hasInitialFitRef.current) {
        if (latLngs.length === 1) {
          map.setView(latLngs[0], 16);
        } else {
          map.fitBounds(L.latLngBounds(latLngs), { padding: [40, 40], maxZoom: 16 });
        }
        hasInitialFitRef.current = true;
      } else {
        const latestPoint = latLngs[latLngs.length - 1];
        map.panTo(latestPoint, { animate: true });
      }
    }
  }, [records, latest]);

  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
      <div className="mb-3">
        <div className="flex flex-wrap items-center gap-2">
          <MapPin className="h-5 w-5 text-red-600" />
          <h2 className="text-base font-bold text-slate-900">{title}</h2>
          <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700 ring-1 ring-red-200">
            {records.length} Red Marker{records.length === 1 ? '' : 's'}
          </span>
        </div>
        <p className="mt-0.5 text-xs text-slate-500">
          Every incoming GPS record adds a persistent red marker. Click any marker to inspect sensor telemetry.
        </p>
      </div>

      <div
        ref={containerRef}
        style={{ width: '100%', minHeight: '320px', backgroundColor: '#e2e8f0' }}
        className={`flex-1 overflow-hidden rounded-xl border border-slate-200 ${heightClass}`}
      />
    </div>
  );
}
