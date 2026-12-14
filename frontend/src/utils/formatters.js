export function formatDate(dateInput) {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '—';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatTime(dateInput) {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

export function formatDateTime(dateInput) {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '—';
  return `${formatDate(date)} ${formatTime(date)}`;
}

export function getSpo2Status(spo2) {
  if (spo2 === null || spo2 === undefined) {
    return { label: 'No Data', tone: 'neutral', isAbnormal: false };
  }
  if (spo2 >= 95) {
    return { label: 'Normal', tone: 'green', isAbnormal: false };
  }
  if (spo2 >= 90) {
    return { label: 'Below Normal', tone: 'orange', isAbnormal: true };
  }
  return { label: 'Low Reading', tone: 'red', isAbnormal: true };
}

export function getPulseStatus(pulseRate) {
  if (pulseRate === null || pulseRate === undefined) {
    return { label: 'No Data', tone: 'neutral' };
  }
  if (pulseRate >= 60 && pulseRate <= 100) {
    return { label: 'Normal Range', tone: 'green' };
  }
  if ((pulseRate >= 50 && pulseRate < 60) || (pulseRate > 100 && pulseRate <= 120)) {
    return { label: 'Elevated / Low', tone: 'orange' };
  }
  return { label: 'Out of Range', tone: 'red' };
}

export function getTemperatureStatus(temp) {
  if (temp === null || temp === undefined) {
    return { label: 'No Data', tone: 'neutral' };
  }
  if (temp >= 36.1 && temp <= 37.5) {
    return { label: 'Normal', tone: 'green' };
  }
  if (temp > 37.5 && temp <= 38.5) {
    return { label: 'Elevated', tone: 'orange' };
  }
  if (temp < 35.0 || temp > 38.5) {
    return { label: 'Abnormal', tone: 'red' };
  }
  return { label: 'Slightly Cool', tone: 'blue' };
}
