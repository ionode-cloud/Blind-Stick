import { useState } from 'react';
import {
  Search,
  Eye,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Download,
  RotateCcw,
  Loader2,
} from 'lucide-react';
import { formatDate, formatTime } from '../utils/formatters';
import { ViewRecordModal, EditRecordModal, DeleteRecordModal } from './RecordModals';

export default function HistoryTable({
  records = [],
  pagination = { total: 0, page: 1, limit: 10, totalPages: 1 },
  filters,
  onFilterChange,
  onResetFilters,
  loading,
  onUpdateRecord,
  onDeleteRecord,
  onDownloadExcel,
  exporting,
}) {
  const [viewTarget, setViewTarget] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">Sensor History Records</h2>
          <p className="text-xs text-slate-500">
            {pagination.total} total stored record{pagination.total === 1 ? '' : 's'} in MongoDB
          </p>
        </div>

        <button
          type="button"
          onClick={onDownloadExcel}
          disabled={exporting}
          className="inline-flex items-center gap-1.5 rounded-xl bg-green-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-green-700 disabled:opacity-60"
        >
          {exporting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          Download Excel (.xlsx)
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="mb-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => onFilterChange({ search: e.target.value, page: 1 })}
            placeholder="Search ID, SpO2, Pulse, SOS..."
            className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-xs text-slate-800 focus:border-blue-500 focus:outline-none sm:text-sm"
          />
        </div>

        <input
          type="date"
          value={filters.date}
          onChange={(e) => onFilterChange({ date: e.target.value, page: 1 })}
          aria-label="Filter by date"
          className="rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-700 focus:border-blue-500 focus:outline-none sm:text-sm"
        />

        <select
          value={filters.sos}
          onChange={(e) => onFilterChange({ sos: e.target.value, page: 1 })}
          aria-label="Filter SOS events"
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:border-blue-500 focus:outline-none sm:text-sm"
        >
          <option value="">All SOS States</option>
          <option value="true">SOS Activated (True)</option>
          <option value="false">SOS Normal (False)</option>
        </select>

        <select
          value={filters.fallDetected}
          onChange={(e) => onFilterChange({ fallDetected: e.target.value, page: 1 })}
          aria-label="Filter Fall Detection events"
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:border-blue-500 focus:outline-none sm:text-sm"
        >
          <option value="">All Fall States</option>
          <option value="true">Fall Detected (True)</option>
          <option value="false">No Fall (False)</option>
        </select>

        <div className="flex gap-2">
          <select
            value={filters.sort}
            onChange={(e) => onFilterChange({ sort: e.target.value, page: 1 })}
            aria-label="Sort order"
            className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:border-blue-500 focus:outline-none sm:text-sm"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
          </select>

          <button
            type="button"
            onClick={onResetFilters}
            title="Reset filters"
            className="rounded-xl border border-slate-200 px-2.5 text-slate-500 hover:bg-slate-50 hover:text-slate-800"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Mobile Card View */}
      <div className="space-y-3 md:hidden">
        {loading ? (
          <div className="rounded-xl border border-slate-200 py-8 text-center text-xs text-slate-500">
            <span className="inline-flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
              Loading sensor history...
            </span>
          </div>
        ) : records.length === 0 ? (
          <div className="rounded-xl border border-slate-200 py-8 text-center text-xs text-slate-500">
            No sensor records match your current filters.
          </div>
        ) : (
          records.map((rec) => (
            <div
              key={rec._id}
              className={`rounded-xl border p-3.5 text-xs ${
                rec.sos || rec.fallDetected
                  ? 'border-red-200 bg-red-50/40'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                <span className="font-mono text-[11px] text-slate-500">...{rec._id.slice(-6)}</span>
                <span className="text-slate-600">
                  {formatDate(rec.createdAt)} {formatTime(rec.createdAt)}
                </span>
              </div>
              <div className="mt-2.5 grid grid-cols-3 gap-2">
                <div>
                  <p className="text-[11px] text-slate-500">SpO2</p>
                  <p className="font-semibold text-slate-900">{rec.spo2}%</p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">Pulse</p>
                  <p className="font-semibold text-slate-900">{rec.pulseRate} BPM</p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">Temp</p>
                  <p className="font-semibold text-slate-900">{Number(rec.temperature).toFixed(1)} °C</p>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-mono text-slate-600">
                  {Number(rec.latitude).toFixed(4)}, {Number(rec.longitude).toFixed(4)}
                </span>
                <div className="flex gap-1.5">
                  <span
                    className={`rounded-full px-2 py-0.5 font-semibold ${
                      rec.sos ? 'bg-red-100 text-red-700' : 'bg-green-50 text-green-700'
                    }`}
                  >
                    SOS: {rec.sos ? 'True' : 'False'}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-semibold ${
                      rec.fallDetected ? 'bg-red-100 text-red-700' : 'bg-green-50 text-green-700'
                    }`}
                  >
                    Fall: {rec.fallDetected ? 'True' : 'False'}
                  </span>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-end gap-2 border-t border-slate-100 pt-2">
                <button
                  type="button"
                  onClick={() => setViewTarget(rec)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-slate-700 hover:bg-blue-50 hover:text-blue-600"
                >
                  <Eye className="h-3.5 w-3.5" />
                  View
                </button>
                <button
                  type="button"
                  onClick={() => setEditTarget(rec)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-slate-700 hover:bg-orange-50 hover:text-orange-600"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(rec)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-slate-700 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Responsive Desktop Table */}
      <div className="hidden overflow-x-auto rounded-xl border border-slate-200 md:block">
        <table className="min-w-full divide-y divide-slate-200 text-left text-xs sm:text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
            <tr>
              <th className="px-3.5 py-3">ID</th>
              <th className="px-3.5 py-3">SpO2</th>
              <th className="px-3.5 py-3">Pulse Rate</th>
              <th className="px-3.5 py-3">Temperature</th>
              <th className="px-3.5 py-3">Latitude</th>
              <th className="px-3.5 py-3">Longitude</th>
              <th className="px-3.5 py-3">SOS</th>
              <th className="px-3.5 py-3">Fall Detection</th>
              <th className="px-3.5 py-3">Date</th>
              <th className="px-3.5 py-3">Time</th>
              <th className="px-3.5 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {loading ? (
              <tr>
                <td colSpan={11} className="px-4 py-10 text-center text-slate-500">
                  <span className="inline-flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                    Loading sensor history...
                  </span>
                </td>
              </tr>
            ) : records.length === 0 ? (
              <tr>
                <td colSpan={11} className="px-4 py-10 text-center text-slate-500">
                  No sensor records match your current filters.
                </td>
              </tr>
            ) : (
              records.map((rec) => (
                <tr
                  key={rec._id}
                  className={`transition-colors hover:bg-slate-50 ${
                    rec.sos || rec.fallDetected ? 'bg-red-50/40' : ''
                  }`}
                >
                  <td
                    className="px-3.5 py-2.5 font-mono text-xs text-slate-500"
                    title={rec._id}
                  >
                    ...{rec._id.slice(-6)}
                  </td>
                  <td className="px-3.5 py-2.5 font-semibold text-slate-900">{rec.spo2}%</td>
                  <td className="px-3.5 py-2.5 font-semibold text-slate-900">
                    {rec.pulseRate} BPM
                  </td>
                  <td className="px-3.5 py-2.5 text-slate-700">
                    {Number(rec.temperature).toFixed(1)} °C
                  </td>
                  <td className="px-3.5 py-2.5 font-mono text-xs text-slate-700">
                    {Number(rec.latitude).toFixed(4)}
                  </td>
                  <td className="px-3.5 py-2.5 font-mono text-xs text-slate-700">
                    {Number(rec.longitude).toFixed(4)}
                  </td>
                  <td className="px-3.5 py-2.5">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        rec.sos
                          ? 'bg-red-100 text-red-700 ring-1 ring-red-200'
                          : 'bg-green-50 text-green-700 ring-1 ring-green-200'
                      }`}
                    >
                      {rec.sos ? 'True' : 'False'}
                    </span>
                  </td>
                  <td className="px-3.5 py-2.5">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        rec.fallDetected
                          ? 'bg-red-100 text-red-700 ring-1 ring-red-200'
                          : 'bg-green-50 text-green-700 ring-1 ring-green-200'
                      }`}
                    >
                      {rec.fallDetected ? 'True' : 'False'}
                    </span>
                  </td>
                  <td className="px-3.5 py-2.5 whitespace-nowrap text-slate-600">
                    {formatDate(rec.createdAt)}
                  </td>
                  <td className="px-3.5 py-2.5 whitespace-nowrap text-slate-600">
                    {formatTime(rec.createdAt)}
                  </td>
                  <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setViewTarget(rec)}
                        title="View details"
                        className="rounded-lg p-1.5 text-slate-600 hover:bg-blue-50 hover:text-blue-600"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditTarget(rec)}
                        title="Edit record"
                        className="rounded-lg p-1.5 text-slate-600 hover:bg-orange-50 hover:text-orange-600"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(rec)}
                        title="Delete record"
                        className="rounded-lg p-1.5 text-slate-600 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <span>
            Page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages}</strong> (
            {pagination.total} records)
          </span>
          <select
            value={filters.limit}
            onChange={(e) => onFilterChange({ limit: Number(e.target.value), page: 1 })}
            aria-label="Rows per page"
            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs"
          >
            <option value={10}>10 / page</option>
            <option value={25}>25 / page</option>
            <option value={50}>50 / page</option>
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={pagination.page <= 1}
            onClick={() => onFilterChange({ page: pagination.page - 1 })}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            Prev
          </button>
          <button
            type="button"
            disabled={pagination.page >= pagination.totalPages}
            onClick={() => onFilterChange({ page: pagination.page + 1 })}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <ViewRecordModal record={viewTarget} onClose={() => setViewTarget(null)} />
      <EditRecordModal
        record={editTarget}
        onClose={() => setEditTarget(null)}
        onSave={onUpdateRecord}
      />
      <DeleteRecordModal
        record={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={onDeleteRecord}
      />
    </div>
  );
}
