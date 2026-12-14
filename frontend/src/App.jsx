import { useState, useEffect, useCallback, useRef } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import DashboardPage from './pages/DashboardPage';
import GpsTrackingPage from './pages/GpsTrackingPage';
import SensorHistoryPage from './pages/SensorHistoryPage';
import { useSocket } from './hooks/useSocket';
import { sensorService } from './services/api';
import { exportSensorHistoryToExcel } from './utils/excelExport';

const INITIAL_FILTERS = {
  search: '',
  date: '',
  sos: '',
  fallDetected: '',
  sort: 'newest',
  page: 1,
  limit: 10,
};

export default function App() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [latest, setLatest] = useState(null);
  const [mapRecords, setMapRecords] = useState([]);
  const [historyRecords, setHistoryRecords] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });
  const [historyLoading, setHistoryLoading] = useState(false);
  const [filters, setFilters] = useState(INITIAL_FILTERS);

  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, tone = 'info') => {
    setToast({ message, tone, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const fetchHistory = useCallback(async (activeFilters) => {
    setHistoryLoading(true);
    try {
      const params = {
        sort: activeFilters.sort,
        page: activeFilters.page,
        limit: activeFilters.limit,
        tzOffset: new Date().getTimezoneOffset(),
      };
      if (activeFilters.search.trim()) params.search = activeFilters.search.trim();
      if (activeFilters.date) params.date = activeFilters.date;
      if (activeFilters.sos) params.sos = activeFilters.sos;
      if (activeFilters.fallDetected) params.fallDetected = activeFilters.fallDetected;

      const res = await sensorService.getSensors(params);
      setHistoryRecords(res.data || []);
      setPagination(res.pagination || { total: 0, page: 1, limit: 10, totalPages: 1 });
    } catch {
      // Handled gracefully in UI
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  const fetchInitialData = useCallback(async () => {
    try {
      const [latestRes, allRes] = await Promise.all([
        sensorService.getLatest(),
        sensorService.getAllSensors({ sort: 'newest' }),
      ]);
      setLatest(latestRes.data || null);
      setMapRecords(allRes.data || []);
    } catch {
      // Backend might still be starting up
    }
  }, []);

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  useEffect(() => {
    fetchHistory(filters);
  }, [filters, fetchHistory]);

  const filtersRef = useRef(filters);
  filtersRef.current = filters;

  const { connected } = useSocket({
    onNewSensor: (record) => {
      setLatest(record);
      setMapRecords((prev) => {
        if (prev.some((item) => item._id === record._id)) return prev;
        return [record, ...prev];
      });
      fetchHistory(filtersRef.current);
    },
    onUpdatedSensor: (record) => {
      setMapRecords((prev) => prev.map((item) => (item._id === record._id ? record : item)));
      setHistoryRecords((prev) => prev.map((item) => (item._id === record._id ? record : item)));
      setLatest((prev) => (prev && prev._id === record._id ? record : prev));
    },
    onDeletedSensor: ({ id }) => {
      setMapRecords((prev) => prev.filter((item) => item._id !== id));
      fetchHistory(filtersRef.current);
      setLatest((prev) => {
        if (prev && prev._id === id) {
          sensorService
            .getLatest()
            .then((res) => setLatest(res.data || null))
            .catch(() => {});
        }
        return prev;
      });
    },
    onEmergencyAlert: (incomingAlerts) => {
      const list = Array.isArray(incomingAlerts) ? incomingAlerts : [incomingAlerts];
      const first = list[0];
      if (first) {
        showToast(
          first.type === 'SOS'
            ? 'CRITICAL ALERT: SOS Button Activated!'
            : 'CRITICAL ALERT: Fall Detected!',
          'error'
        );
      }
    },
  });

  const handleFilterChange = useCallback((patch) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS);
  }, []);

  const handleUpdateRecord = useCallback(
    async (id, payload) => {
      await sensorService.update(id, payload);
      showToast('Sensor record updated successfully.', 'success');
    },
    [showToast]
  );

  const handleDeleteRecord = useCallback(
    async (id) => {
      await sensorService.remove(id);
      showToast('Sensor record and GPS marker removed.', 'success');
    },
    [showToast]
  );

  const handleDownloadExcel = useCallback(async () => {
    setExporting(true);
    try {
      const res = await sensorService.getAllSensors({ sort: 'newest' });
      const allRecords = res.data || [];
      if (allRecords.length === 0) {
        showToast('No sensor history available to export.', 'info');
        return;
      }
      exportSensorHistoryToExcel(allRecords);
      showToast(`Exported ${allRecords.length} records to Blind_Stick_History.xlsx`, 'success');
    } catch {
      showToast('Failed to export Excel file.', 'error');
    } finally {
      setExporting(false);
    }
  }, [showToast]);

  return (
    <BrowserRouter>
      <div className="flex min-h-screen overflow-x-hidden bg-slate-50 text-slate-900">
        <Sidebar
          mobileOpen={mobileMenuOpen}
          onClose={() => setMobileMenuOpen(false)}
          connected={connected}
        />

        <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
          <TopBar
            onMenuOpen={() => setMobileMenuOpen(true)}
            connected={connected}
            lastUpdated={latest?.createdAt}
            onDownloadExcel={handleDownloadExcel}
            exporting={exporting}
          />

          <main className="mx-auto w-full max-w-[1600px] flex-1 space-y-5 p-4 sm:p-6">
            <Routes>
              <Route
                path="/"
                element={<DashboardPage latest={latest} mapRecords={mapRecords} />}
              />
              <Route
                path="/gps"
                element={<GpsTrackingPage mapRecords={mapRecords} latest={latest} />}
              />
              <Route
                path="/history"
                element={
                  <SensorHistoryPage
                    records={historyRecords}
                    pagination={pagination}
                    filters={filters}
                    onFilterChange={handleFilterChange}
                    onResetFilters={handleResetFilters}
                    loading={historyLoading}
                    onUpdateRecord={handleUpdateRecord}
                    onDeleteRecord={handleDeleteRecord}
                    onDownloadExcel={handleDownloadExcel}
                    exporting={exporting}
                  />
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </div>

      {toast && (
        <div
          className={`fixed right-5 bottom-5 z-50 rounded-xl px-4 py-3 text-xs font-semibold text-white shadow-lg ${
            toast.tone === 'error'
              ? 'bg-red-600'
              : toast.tone === 'success'
              ? 'bg-green-600'
              : 'bg-slate-900'
          }`}
        >
          {toast.message}
        </div>
      )}
    </BrowserRouter>
  );
}
