import * as XLSX from 'xlsx';
import { formatDate, formatTime } from './formatters';

/**
 * Export all sensor records to an Excel (.xlsx) workbook with a formatted
 * 'Blind Stick History' worksheet and filename 'Blind_Stick_History.xlsx'.
 */
export function exportSensorHistoryToExcel(records) {
  const rows = records.map((rec) => ({
    'Record ID': rec._id,
    'SpO2 (%)': rec.spo2,
    'Pulse Rate (BPM)': rec.pulseRate,
    'Temperature (°C)': rec.temperature,
    Latitude: rec.latitude,
    Longitude: rec.longitude,
    'SOS Status': rec.sos ? 'True' : 'False',
    'Fall Detection': rec.fallDetected ? 'True' : 'False',
    Date: formatDate(rec.createdAt),
    Time: formatTime(rec.createdAt),
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet['!cols'] = [
    { wch: 26 },
    { wch: 12 },
    { wch: 18 },
    { wch: 18 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 16 },
    { wch: 14 },
    { wch: 12 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Blind Stick History');
  XLSX.writeFile(workbook, 'Blind_Stick_History.xlsx');
}
