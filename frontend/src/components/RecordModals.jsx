import { useState, useEffect } from 'react';
import { X, AlertTriangle, MapPin, Loader2, Trash2, Save } from 'lucide-react';
import { formatDate, formatTime } from '../utils/formatters';

export function ViewRecordModal({ record, onClose }) {
  if (!record) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Sensor Record Details</h3>
            <p className="mt-0.5 font-mono text-xs text-slate-500">{record._id}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-xs text-slate-500">SpO2</p>
            <p className="mt-0.5 font-bold text-slate-900">{record.spo2}%</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-xs text-slate-500">Pulse Rate</p>
            <p className="mt-0.5 font-bold text-slate-900">{record.pulseRate} BPM</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-xs text-slate-500">Temperature</p>
            <p className="mt-0.5 font-bold text-slate-900">
              {Number(record.temperature).toFixed(1)} °C
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-xs text-slate-500">Device ID</p>
            <p className="mt-0.5 font-semibold text-slate-900">
              {record.deviceId || 'BLIND-STICK-01'}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-xs text-slate-500">Latitude</p>
            <p className="mt-0.5 font-mono font-semibold text-slate-900">
              {Number(record.latitude).toFixed(4)}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-xs text-slate-500">Longitude</p>
            <p className="mt-0.5 font-mono font-semibold text-slate-900">
              {Number(record.longitude).toFixed(4)}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-xs text-slate-500">SOS Status</p>
            <span
              className={`mt-1 inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                record.sos ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
              }`}
            >
              {record.sos ? 'True (SOS Activated)' : 'False (Normal)'}
            </span>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-xs text-slate-500">Fall Detection</p>
            <span
              className={`mt-1 inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                record.fallDetected ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
              }`}
            >
              {record.fallDetected ? 'True (Fall Detected)' : 'False (No Fall)'}
            </span>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-xs text-slate-500">Recorded Date</p>
            <p className="mt-0.5 font-semibold text-slate-900">{formatDate(record.createdAt)}</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-xs text-slate-500">Recorded Time</p>
            <p className="mt-0.5 font-semibold text-slate-900">{formatTime(record.createdAt)}</p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
          <a
            href={`https://www.openstreetmap.org/?mlat=${record.latitude}&mlon=${record.longitude}#map=17/${record.latitude}/${record.longitude}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline"
          >
            <MapPin className="h-3.5 w-3.5" />
            View Location on OpenStreetMap
          </a>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export function EditRecordModal({ record, onClose, onSave }) {
  const [form, setForm] = useState({
    spo2: '',
    pulseRate: '',
    temperature: '',
    latitude: '',
    longitude: '',
    sos: false,
    fallDetected: false,
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (record) {
      setForm({
        spo2: String(record.spo2),
        pulseRate: String(record.pulseRate),
        temperature: String(record.temperature),
        latitude: String(record.latitude),
        longitude: String(record.longitude),
        sos: Boolean(record.sos),
        fallDetected: Boolean(record.fallDetected),
      });
      setError('');
    }
  }, [record]);

  if (!record) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onSave(record._id, {
        spo2: Number(form.spo2),
        pulseRate: Number(form.pulseRate),
        temperature: Number(form.temperature),
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        sos: Boolean(form.sos),
        fallDetected: Boolean(form.fallDetected),
      });
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update record.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Edit Sensor Record</h3>
            <p className="mt-0.5 font-mono text-xs text-slate-500">{record._id}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">SpO2 (%)</label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="100"
                required
                value={form.spo2}
                onChange={(e) => setForm((f) => ({ ...f, spo2: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Pulse Rate (BPM)
              </label>
              <input
                type="number"
                step="1"
                min="0"
                max="250"
                required
                value={form.pulseRate}
                onChange={(e) => setForm((f) => ({ ...f, pulseRate: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Temp (°C)
              </label>
              <input
                type="number"
                step="0.1"
                min="-20"
                max="60"
                required
                value={form.temperature}
                onChange={(e) => setForm((f) => ({ ...f, temperature: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Latitude (-90 to 90)
              </label>
              <input
                type="number"
                step="any"
                min="-90"
                max="90"
                required
                value={form.latitude}
                onChange={(e) => setForm((f) => ({ ...f, latitude: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Longitude (-180 to 180)
              </label>
              <input
                type="number"
                step="any"
                min="-180"
                max="180"
                required
                value={form.longitude}
                onChange={(e) => setForm((f) => ({ ...f, longitude: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
              <span className="text-xs font-semibold text-slate-700">SOS Activated</span>
              <input
                type="checkbox"
                checked={form.sos}
                onChange={(e) => setForm((f) => ({ ...f, sos: e.target.checked }))}
                className="h-4 w-4 accent-red-600"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
              <span className="text-xs font-semibold text-slate-700">Fall Detected</span>
              <input
                type="checkbox"
                checked={form.fallDetected}
                onChange={(e) => setForm((f) => ({ ...f, fallDetected: e.target.checked }))}
                className="h-4 w-4 accent-red-600"
              />
            </label>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function DeleteRecordModal({ record, onClose, onConfirm }) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  if (!record) return null;

  const handleConfirm = async () => {
    setError('');
    setDeleting(true);
    try {
      await onConfirm(record._id);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete record.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">Delete Sensor Record</h3>
            <p className="mt-1 text-xs text-slate-600">
              Are you sure you want to permanently delete record{' '}
              <span className="font-mono font-semibold text-slate-900">{record._id}</span>? This will also remove its red GPS marker from the map.
            </p>
          </div>
        </div>

        {error && (
          <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={deleting}
            className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
          >
            {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            Confirm Delete
          </button>
        </div>
      </div>
    </div>
  );
}
