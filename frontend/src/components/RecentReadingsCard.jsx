import { Link } from 'react-router-dom';
import { Clock, ArrowRight } from 'lucide-react';
import { formatDateTime } from '../utils/formatters';

export default function RecentReadingsCard({ records = [] }) {
  const recent = [...records]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 6);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Clock className="h-5 w-5 text-blue-600" />
          <h2 className="text-base font-bold text-slate-900">Recent Sensor Readings</h2>
        </div>
        <Link
          to="/history"
          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
        >
          Full History
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {recent.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 py-8 text-center text-xs text-slate-500">
          No sensor packets recorded yet. Send telemetry to <code className="font-mono">POST /api/data</code>.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100 text-left text-xs">
            <thead className="text-[11px] font-semibold uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-3">Time</th>
                <th className="py-2 pr-3">SpO2</th>
                <th className="py-2 pr-3">Pulse</th>
                <th className="py-2 pr-3">Temp</th>
                <th className="py-2 pr-3">GPS</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recent.map((r) => (
                <tr key={r._id} className="hover:bg-slate-50">
                  <td className="py-2.5 pr-3 whitespace-nowrap text-slate-600">
                    {formatDateTime(r.createdAt)}
                  </td>
                  <td className="py-2.5 pr-3 font-semibold text-slate-900">{r.spo2}%</td>
                  <td className="py-2.5 pr-3 font-semibold text-slate-900">{r.pulseRate} BPM</td>
                  <td className="py-2.5 pr-3 text-slate-700">
                    {Number(r.temperature).toFixed(1)} °C
                  </td>
                  <td className="py-2.5 pr-3 font-mono text-[11px] text-slate-600">
                    {r.latitude.toFixed(4)}, {r.longitude.toFixed(4)}
                  </td>
                  <td className="py-2.5">
                    {r.sos || r.fallDetected ? (
                      <span className="inline-flex rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-700">
                        {r.sos && r.fallDetected
                          ? 'SOS + Fall'
                          : r.sos
                          ? 'SOS'
                          : 'Fall'}
                      </span>
                    ) : (
                      <span className="inline-flex rounded-full bg-green-50 px-2 py-0.5 text-[11px] font-semibold text-green-700">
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
  );
}
