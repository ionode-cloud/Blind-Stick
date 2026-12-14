import {
  Menu,
  Download,
  Wifi,
  WifiOff,
  Clock,
  Loader2,
} from 'lucide-react';
import { formatDateTime } from '../utils/formatters';

export default function TopBar({
  onMenuOpen,
  connected,
  lastUpdated,
  onDownloadExcel,
  exporting,
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onMenuOpen}
            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0">
            <h1 className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-xl">
              Blind Stick Monitoring System
            </h1>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 sm:text-xs">
              <span
                className={`inline-flex items-center gap-1.5 font-medium ${
                  connected ? 'text-green-700' : 'text-red-600'
                }`}
              >
                {connected ? (
                  <>
                    <Wifi className="h-3.5 w-3.5" />
                    Device Stream Connected
                  </>
                ) : (
                  <>
                    <WifiOff className="h-3.5 w-3.5" />
                    Disconnected from Server
                  </>
                )}
              </span>

              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                Last updated: {lastUpdated ? formatDateTime(lastUpdated) : 'Waiting for data'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onDownloadExcel}
            disabled={exporting}
            className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
          >
            {exporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            <span>{exporting ? 'Exporting...' : 'Download Excel'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
