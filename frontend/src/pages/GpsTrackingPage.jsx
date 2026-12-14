import GpsMap from '../components/GpsMap';
import { formatDateTime } from '../utils/formatters';

export default function GpsTrackingPage({ mapRecords, latest }) {
  const ordered = [...mapRecords].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );

  return (
    <div className="space-y-6">
      <GpsMap
        records={mapRecords}
        latest={latest}
        heightClass="h-[360px] sm:h-[460px] lg:h-[540px]"
        title="Full-View GPS Route & Marker Tracker"
      />

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <h3 className="text-base font-bold text-slate-900">Recorded GPS Waypoints</h3>
        <p className="mb-3 text-xs text-slate-500">
          Each row corresponds to a red marker plotted on the map above.
        </p>

        {ordered.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 py-8 text-center text-xs text-slate-500">
            No GPS waypoints recorded yet.
          </p>
        ) : (
          <div className="max-h-72 overflow-y-auto rounded-xl border border-slate-200">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="sticky top-0 bg-slate-50 font-semibold uppercase text-slate-600">
                <tr>
                  <th className="px-3 py-2.5">Timestamp</th>
                  <th className="px-3 py-2.5">Latitude</th>
                  <th className="px-3 py-2.5">Longitude</th>
                  <th className="px-3 py-2.5">SpO2 / Pulse / Temp</th>
                  <th className="px-3 py-2.5">Flags</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {ordered.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-50">
                    <td className="px-3 py-2 whitespace-nowrap text-slate-600">
                      {formatDateTime(r.createdAt)}
                    </td>
                    <td className="px-3 py-2 font-mono font-semibold text-slate-900">
                      {r.latitude.toFixed(4)}
                    </td>
                    <td className="px-3 py-2 font-mono font-semibold text-slate-900">
                      {r.longitude.toFixed(4)}
                    </td>
                    <td className="px-3 py-2 text-slate-700">
                      {r.spo2}% • {r.pulseRate} BPM • {Number(r.temperature).toFixed(1)} °C
                    </td>
                    <td className="px-3 py-2">
                      {r.sos || r.fallDetected ? (
                        <span className="rounded-full bg-red-100 px-2 py-0.5 font-semibold text-red-700">
                          {r.sos ? 'SOS ' : ''}
                          {r.fallDetected ? 'Fall' : ''}
                        </span>
                      ) : (
                        <span className="rounded-full bg-green-50 px-2 py-0.5 font-semibold text-green-700">
                          Normal
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
