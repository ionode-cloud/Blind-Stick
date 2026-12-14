import { useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import { formatTime } from '../utils/formatters';

export default function SensorCharts({ records = [] }) {
  const [visibleMetrics, setVisibleMetrics] = useState({
    spo2: true,
    pulseRate: true,
    temperature: true,
  });

  // Show the most recent 25 points in chronological order for readability
  const chartData = [...records]
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    .slice(-25)
    .map((r) => ({
      time: formatTime(r.createdAt),
      spo2: r.spo2,
      pulseRate: r.pulseRate,
      temperature: r.temperature,
    }));

  const toggleMetric = (key) => {
    setVisibleMetrics((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-blue-600" />
          <div>
            <h2 className="text-base font-bold text-slate-900">Sensor Readings Trend</h2>
            <p className="text-xs text-slate-500">
              Latest {chartData.length} live telemetry readings
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => toggleMetric('spo2')}
            className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
              visibleMetrics.spo2
                ? 'border-blue-200 bg-blue-50 text-blue-700'
                : 'border-slate-200 bg-white text-slate-400'
            }`}
          >
            SpO2 (%)
          </button>
          <button
            type="button"
            onClick={() => toggleMetric('pulseRate')}
            className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
              visibleMetrics.pulseRate
                ? 'border-red-200 bg-red-50 text-red-700'
                : 'border-slate-200 bg-white text-slate-400'
            }`}
          >
            Pulse (BPM)
          </button>
          <button
            type="button"
            onClick={() => toggleMetric('temperature')}
            className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
              visibleMetrics.temperature
                ? 'border-orange-200 bg-orange-50 text-orange-700'
                : 'border-slate-200 bg-white text-slate-400'
            }`}
          >
            Temp (°C)
          </button>
        </div>
      </div>

      {chartData.length === 0 ? (
        <div className="flex min-h-[320px] flex-1 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-sm text-slate-500">
          Waiting for incoming sensor data to render telemetry chart...
        </div>
      ) : (
        <div className="relative min-h-[320px] w-full flex-1">
          <div className="absolute inset-0">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 16, left: -8, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis
                dataKey="time"
                tick={{ fontSize: 11, fill: '#64748B' }}
                stroke="#CBD5E1"
              />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} stroke="#CBD5E1" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#E2E8F0',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              {visibleMetrics.spo2 && (
                <Line
                  type="monotone"
                  dataKey="spo2"
                  name="SpO2 (%)"
                  stroke="#2563EB"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                  activeDot={{ r: 5 }}
                />
              )}
              {visibleMetrics.pulseRate && (
                <Line
                  type="monotone"
                  dataKey="pulseRate"
                  name="Pulse Rate (BPM)"
                  stroke="#DC2626"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                  activeDot={{ r: 5 }}
                />
              )}
              {visibleMetrics.temperature && (
                <Line
                  type="monotone"
                  dataKey="temperature"
                  name="Temperature (°C)"
                  stroke="#EA580C"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                  activeDot={{ r: 5 }}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
