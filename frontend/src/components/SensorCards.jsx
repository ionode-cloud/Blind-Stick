import {
  Droplets,
  HeartPulse,
  Thermometer,
  AlertOctagon,
  PersonStanding,
  MapPin,
  ExternalLink,
} from 'lucide-react';
import {
  getSpo2Status,
  getPulseStatus,
  getTemperatureStatus,
} from '../utils/formatters';

const TONE_BADGE = {
  green: 'bg-green-50 text-green-700 ring-green-200',
  orange: 'bg-orange-50 text-orange-700 ring-orange-200',
  red: 'bg-red-50 text-red-700 ring-red-200',
  blue: 'bg-blue-50 text-blue-700 ring-blue-200',
  neutral: 'bg-slate-100 text-slate-600 ring-slate-200',
};

function AlertLocationBox({ latest }) {
  if (
    !latest ||
    !Number.isFinite(Number(latest.latitude)) ||
    !Number.isFinite(Number(latest.longitude))
  ) {
    return null;
  }

  const lat = Number(latest.latitude);
  const lng = Number(latest.longitude);

  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-red-700/60 px-2.5 py-1.5 text-xs text-white">
        <span className="inline-flex items-center gap-1 font-mono font-semibold">
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          {lat.toFixed(4)}, {lng.toFixed(4)}
        </span>
        <a
          href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-semibold text-red-100 underline hover:text-white"
        >
          Map
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    </div>
  );
}

export default function SensorCards({ latest }) {
  const spo2 = latest?.spo2 ?? null;
  const pulseRate = latest?.pulseRate ?? null;
  const temperature = latest?.temperature ?? null;
  const sosActive = Boolean(latest?.sos);
  const fallActive = Boolean(latest?.fallDetected);

  const spo2Status = getSpo2Status(spo2);
  const pulseStatus = getPulseStatus(pulseRate);
  const tempStatus = getTemperatureStatus(temperature);

  const spo2Percent = spo2 !== null ? Math.min(100, Math.max(0, spo2)) : 0;
  const tempPercent =
    temperature !== null
      ? Math.min(100, Math.max(0, ((temperature - 32) / (42 - 32)) * 100))
      : 0;

  return (
    <section aria-label="Live sensor parameters" className="space-y-3">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {/* 1. SpO2 Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Droplets className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  SpO2
                </p>
                <p className="text-xs text-slate-400">Oxygen Saturation</p>
              </div>
            </div>
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${
                TONE_BADGE[spo2Status.tone]
              }`}
            >
              {spo2Status.label}
            </span>
          </div>

          <div className="mt-4 flex items-baseline gap-1.5">
            <span className="text-3xl font-bold tracking-tight text-slate-900">
              {spo2 !== null ? spo2 : '--'}
            </span>
            <span className="text-sm font-semibold text-slate-500">%</span>
          </div>

          <div className="mt-3">
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  spo2Status.tone === 'red'
                    ? 'bg-red-600'
                    : spo2Status.tone === 'orange'
                    ? 'bg-orange-500'
                    : 'bg-blue-600'
                }`}
                style={{ width: `${spo2Percent}%` }}
              />
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500">
              Typical resting range: 95% – 100%
            </p>
          </div>
        </div>

        {/* 2. Pulse Rate Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600">
                <HeartPulse
                  className={`h-5 w-5 ${pulseRate ? 'animate-heartbeat' : ''}`}
                />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Pulse Rate
                </p>
                <p className="text-xs text-slate-400">Heart Beats / Min</p>
              </div>
            </div>
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${
                TONE_BADGE[pulseStatus.tone]
              }`}
            >
              {pulseStatus.label}
            </span>
          </div>

          <div className="mt-4 flex items-baseline gap-1.5">
            <span className="text-3xl font-bold tracking-tight text-slate-900">
              {pulseRate !== null ? pulseRate : '--'}
            </span>
            <span className="text-sm font-semibold text-slate-500">BPM</span>
          </div>

          <div className="mt-3 flex items-center gap-2">
            <svg
              viewBox="0 0 120 28"
              className="h-6 w-full text-red-500"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M2 15 H22 L28 6 L34 24 L41 3 L48 21 L54 15 H74 L80 9 L85 20 L91 15 H118"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={pulseRate ? 'opacity-90' : 'opacity-30'}
              />
            </svg>
          </div>
        </div>

        {/* 3. Temperature Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                <Thermometer className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Temperature
                </p>
                <p className="text-xs text-slate-400">Body / Surface</p>
              </div>
            </div>
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${
                TONE_BADGE[tempStatus.tone]
              }`}
            >
              {tempStatus.label}
            </span>
          </div>

          <div className="mt-4 flex items-baseline gap-1.5">
            <span className="text-3xl font-bold tracking-tight text-slate-900">
              {temperature !== null ? Number(temperature).toFixed(1) : '--'}
            </span>
            <span className="text-sm font-semibold text-slate-500">°C</span>
          </div>

          <div className="mt-3">
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  tempStatus.tone === 'red'
                    ? 'bg-red-600'
                    : tempStatus.tone === 'orange'
                    ? 'bg-orange-500'
                    : 'bg-green-600'
                }`}
                style={{ width: `${tempPercent}%` }}
              />
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500">
              Nominal range: 36.1 °C – 37.5 °C
            </p>
          </div>
        </div>

        {/* 4. SOS Button Card */}
        <div
          className={`rounded-2xl border p-5 shadow-xs transition-all ${
            sosActive
              ? 'border-red-600 bg-red-600 text-white shadow-lg ring-4 ring-red-200'
              : 'border-slate-200 bg-white text-slate-900 hover:shadow-sm'
          }`}
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                  sosActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                <AlertOctagon className={`h-5 w-5 ${sosActive ? 'animate-pulse' : ''}`} />
              </div>
              <div>
                <p
                  className={`text-xs font-semibold uppercase tracking-wide ${
                    sosActive ? 'text-red-100' : 'text-slate-500'
                  }`}
                >
                  SOS Button
                </p>
                <p className={`text-xs ${sosActive ? 'text-red-100' : 'text-slate-400'}`}>
                  Emergency Trigger
                </p>
              </div>
            </div>
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${
                sosActive
                  ? 'bg-white text-red-700'
                  : 'bg-green-50 text-green-700 ring-1 ring-green-200'
              }`}
            >
              {sosActive ? 'RED ALERT' : 'FALSE'}
            </span>
          </div>

          <div className="mt-4">
            <p className="text-xl font-bold">
              {sosActive ? 'SOS Activated!' : 'Normal'}
            </p>
            {sosActive ? (
              <AlertLocationBox latest={latest} />
            ) : (
              <p className="mt-2 text-xs text-slate-500">No active SOS distress signal</p>
            )}
          </div>
        </div>

        {/* 5. Fall Detection Card */}
        <div
          className={`rounded-2xl border p-5 shadow-xs transition-all ${
            fallActive
              ? 'border-red-600 bg-red-600 text-white shadow-lg ring-4 ring-red-200'
              : 'border-slate-200 bg-white text-slate-900 hover:shadow-sm'
          }`}
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                  fallActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                <PersonStanding className={`h-5 w-5 ${fallActive ? 'animate-pulse' : ''}`} />
              </div>
              <div>
                <p
                  className={`text-xs font-semibold uppercase tracking-wide ${
                    fallActive ? 'text-red-100' : 'text-slate-500'
                  }`}
                >
                  Fall Detection
                </p>
                <p className={`text-xs ${fallActive ? 'text-red-100' : 'text-slate-400'}`}>
                  IMU / Gyro Sensor
                </p>
              </div>
            </div>
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${
                fallActive
                  ? 'bg-white text-red-700'
                  : 'bg-green-50 text-green-700 ring-1 ring-green-200'
              }`}
            >
              {fallActive ? 'RED ALERT' : 'FALSE'}
            </span>
          </div>

          <div className="mt-4">
            <p className="text-xl font-bold">
              {fallActive ? 'Falls Detected' : 'No Fall'}
            </p>
            {fallActive ? (
              <AlertLocationBox latest={latest} />
            ) : (
              <p className="mt-2 text-xs text-slate-500">Stick orientation stable</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
