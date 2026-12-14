# Blind Stick Monitoring System — API Documentation

Complete REST API and Socket.IO event reference for the Smart Blind Stick Monitoring System backend.

---

## Base URL & General Info

- **Local Base URL:** `http://localhost:5000` (configured via `PORT` in `backend/.env`)
- **Content-Type:** `application/json`
- **Request Body Limit:** `100kb`
- **Rate Limit:** `1000` requests per `15` minutes per IP on `/api/*`
- **CORS:** Controlled by `CLIENT_ORIGIN` in `backend/.env` (non-browser IoT clients such as ESP32 and `curl` without an `Origin` header are allowed).

---

## Endpoints Overview

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Check API server uptime and MongoDB connection status |
| `POST` | `/api/data` | Save a new sensor reading, trigger alerts, and broadcast via Socket.IO |
| `GET` | `/api/data` | Retrieve sensor history with search, filters, sorting, and pagination |
| `GET` | `/api/data/latest` | Retrieve the most recent sensor reading |
| `GET` | `/api/data/:id` | Retrieve a single sensor record by MongoDB ObjectId |
| `PUT` | `/api/data/:id` | Update an existing sensor record and broadcast update |
| `DELETE` | `/api/data/:id` | Delete a sensor record, linked alerts, and broadcast removal |
| `GET` | `/api/alerts` | Retrieve emergency alert history (latest first) |
| `PATCH` | `/api/alerts/:id/acknowledge` | Acknowledge an active emergency alert |

---

## 1. System Health

### `GET /api/health`

Returns server status, uptime, and MongoDB connection state.

**Example Response (`200 OK`):**
```json
{
  "success": true,
  "service": "Blind Stick Monitoring System API",
  "uptimeSeconds": 124,
  "database": {
    "state": "connected",
    "readyState": 1,
    "inMemory": false
  },
  "timestamp": "2026-12-13T09:50:00.000Z"
}
```

---

## 2. Sensor Data (`/api/data`)

### Data Schema & Validation Rules

| Field | Type | Required on `POST` | Validation / Default |
|---|---|---|---|
| `spo2` | Number | Yes | `0` to `100` (%) |
| `pulseRate` | Number | Yes | `0` to `250` (BPM) |
| `temperature` | Number | Yes | `-20` to `60` (°C) |
| `latitude` | Number | Yes | `-90` to `90` |
| `longitude` | Number | Yes | `-180` to `180` |
| `sos` | Boolean | No | Default: `false` |
| `fallDetected` | Boolean | No | Default: `false` |
| `deviceId` | String | No | Max 64 chars, default: `"BLIND-STICK-01"` |

---

### `POST /api/data` — Create Sensor Reading

Saves a new IoT telemetry reading to MongoDB, checks for `false -> true` transitions on `sos` and `fallDetected` (to prevent duplicate alerts while continuously active), and broadcasts real-time updates over Socket.IO.

**Request Body:**
```json
{
  "spo2": 98,
  "pulseRate": 78,
  "temperature": 36.8,
  "latitude": 20.2961,
  "longitude": 85.8245,
  "sos": false,
  "fallDetected": false
}
```

**Success Response (`201 Created`):**
```json
{
  "success": true,
  "data": {
    "_id": "675c1234abcd5678ef901234",
    "spo2": 98,
    "pulseRate": 78,
    "temperature": 36.8,
    "latitude": 20.2961,
    "longitude": 85.8245,
    "sos": false,
    "fallDetected": false,
    "deviceId": "BLIND-STICK-01",
    "createdAt": "2026-12-13T09:51:12.345Z",
    "updatedAt": "2026-12-13T09:51:12.345Z"
  },
  "alertsTriggered": []
}
```

**Validation Error Response (`400 Bad Request`):**
```json
{
  "success": false,
  "message": "Latitude (latitude) must be between -90 and 90",
  "errors": [
    "Latitude (latitude) must be between -90 and 90"
  ]
}
```

**Socket.IO Broadcasts:**
- `sensor:new` — payload is the created `SensorData` document
- `emergency:alert` — emitted only if `alertsTriggered.length > 0`

---

### `GET /api/data` — Retrieve Sensor History

Fetches sensor records with optional search, filtering, sorting, and pagination.

**Query Parameters:**

| Parameter | Type | Default | Description |
|---|---|---|---|
| `search` | String | — | Matches `deviceId`, `_id`, numeric sensor/GPS values, `"sos"`, or `"fall"` |
| `date` | String | — | Filter by calendar date (`YYYY-MM-DD`) |
| `tzOffset` | Number | — | Client timezone offset in minutes (`new Date().getTimezoneOffset()`) |
| `sos` | String | — | Filter by `"true"` or `"false"` |
| `fallDetected` | String | — | Filter by `"true"` or `"false"` |
| `sort` | String | `"newest"` | `"newest"` (`-createdAt`) or `"oldest"` (`createdAt`) |
| `page` | Number | `1` | Page number (minimum `1`) |
| `limit` | Number | `10` | Records per page (`1` to `200`) |
| `all` | String | — | Set `"true"` to return all matching records without pagination (used for GPS map and Excel export) |

**Example Request:**
```text
GET /api/data?sos=true&sort=newest&page=1&limit=10
```

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "data": [
    {
      "_id": "675c1234abcd5678ef901235",
      "spo2": 94,
      "pulseRate": 112,
      "temperature": 37.1,
      "latitude": 20.2965,
      "longitude": 85.825,
      "sos": true,
      "fallDetected": false,
      "deviceId": "BLIND-STICK-01",
      "createdAt": "2026-12-13T09:52:00.000Z",
      "updatedAt": "2026-12-13T09:52:00.000Z"
    }
  ],
  "pagination": {
    "total": 1,
    "page": 1,
    "limit": 10,
    "totalPages": 1
  }
}
```

---

### `GET /api/data/latest` — Retrieve Latest Sensor Reading

Returns the most recent sensor record, or `null` if no records exist yet.

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "_id": "675c1234abcd5678ef901235",
    "spo2": 98,
    "pulseRate": 78,
    "temperature": 36.8,
    "latitude": 20.2961,
    "longitude": 85.8245,
    "sos": false,
    "fallDetected": false,
    "deviceId": "BLIND-STICK-01",
    "createdAt": "2026-12-13T09:52:00.000Z",
    "updatedAt": "2026-12-13T09:52:00.000Z"
  }
}
```

---

### `GET /api/data/:id` — Retrieve Single Sensor Record

Fetches a specific record by its MongoDB ObjectId.

**Error Responses:**
- `400 Bad Request` — `{ "success": false, "message": "Invalid sensor record ID" }`
- `404 Not Found` — `{ "success": false, "message": "Sensor record not found" }`

---

### `PUT /api/data/:id` — Update Sensor Record

Updates one or more fields on an existing sensor record. All provided fields are validated against the schema bounds.

**Request Body (partial or full):**
```json
{
  "spo2": 99,
  "pulseRate": 76,
  "sos": false
}
```

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "_id": "675c1234abcd5678ef901234",
    "spo2": 99,
    "pulseRate": 76,
    "temperature": 36.8,
    "latitude": 20.2961,
    "longitude": 85.8245,
    "sos": false,
    "fallDetected": false,
    "deviceId": "BLIND-STICK-01",
    "createdAt": "2026-12-13T09:51:12.345Z",
    "updatedAt": "2026-12-13T09:54:00.000Z"
  },
  "alertsTriggered": []
}
```

**Socket.IO Broadcasts:**
- `sensor:updated` — updated record
- `emergency:alert` — if `sos` or `fallDetected` changed from `false` to `true`

---

### `DELETE /api/data/:id` — Delete Sensor Record

Deletes the specified sensor record and any emergency alerts linked to `sensorRecordId`.

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Sensor record deleted successfully",
  "id": "675c1234abcd5678ef901234"
}
```

**Socket.IO Broadcasts:**
- `sensor:deleted` — `{ "id": "675c1234abcd5678ef901234" }`
- `alert:deleted` — `{ "sensorRecordId": "675c1234abcd5678ef901234" }` (when linked alerts existed)

---

## 3. Emergency Alerts (`/api/alerts`)

### `GET /api/alerts` — Retrieve Emergency Alert History

Returns emergency alerts sorted newest-first (`-createdAt`), along with the count of unacknowledged alerts.

**Query Parameters:**

| Parameter | Type | Default | Description |
|---|---|---|---|
| `type` | String | — | Filter by `"SOS"` or `"FALL"` |
| `acknowledged` | String | — | Filter by `"true"` or `"false"` |
| `page` | Number | `1` | Page number |
| `limit` | Number | `50` | Items per page (`1` to `200`) |

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "data": [
    {
      "_id": "675c9999abcd5678ef901111",
      "sensorRecordId": "675c1234abcd5678ef901235",
      "type": "SOS",
      "message": "SOS button activated on BLIND-STICK-01 at (20.2965, 85.8250)",
      "latitude": 20.2965,
      "longitude": 85.825,
      "spo2": 94,
      "pulseRate": 112,
      "temperature": 37.1,
      "deviceId": "BLIND-STICK-01",
      "acknowledged": false,
      "acknowledgedAt": null,
      "acknowledgedBy": null,
      "createdAt": "2026-12-13T09:52:00.000Z",
      "updatedAt": "2026-12-13T09:52:00.000Z"
    }
  ],
  "unacknowledgedCount": 1,
  "pagination": {
    "total": 1,
    "page": 1,
    "limit": 50,
    "totalPages": 1
  }
}
```

---

### `PATCH /api/alerts/:id/acknowledge` — Acknowledge Alert

Marks an emergency alert as acknowledged and broadcasts `alert:acknowledged`.

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "_id": "675c9999abcd5678ef901111",
    "acknowledged": true,
    "acknowledgedAt": "2026-12-13T09:55:10.000Z",
    "acknowledgedBy": "operator"
  }
}
```

---

## 4. Socket.IO Real-Time Events

Connect via Socket.IO client to `http://localhost:5000`:

| Event | Direction | Payload | Description |
|---|---|---|---|
| `connection:status` | Server → Client | `{ connected, serverTime }` | Sent immediately on socket connect |
| `sensor:new` | Server → Client | `SensorData` object | Broadcast when `POST /api/data` creates a record |
| `sensor:updated` | Server → Client | `SensorData` object | Broadcast when `PUT /api/data/:id` updates a record |
| `sensor:deleted` | Server → Client | `{ id }` | Broadcast when `DELETE /api/data/:id` deletes a record |
| `emergency:alert` | Server → Client | `EmergencyAlert[]` | Broadcast when SOS or Fall transitions `false -> true` |
| `alert:acknowledged` | Server → Client | `EmergencyAlert` object | Broadcast when an alert is acknowledged |
| `alert:deleted` | Server → Client | `{ sensorRecordId }` | Broadcast when linked alerts are deleted with a record |

---

## 5. Client & IoT Integration Examples

### cURL
```bash
curl -X POST http://localhost:5000/api/data \
  -H "Content-Type: application/json" \
  -d '{
    "spo2": 98,
    "pulseRate": 78,
    "temperature": 36.8,
    "latitude": 20.2961,
    "longitude": 85.8245,
    "sos": false,
    "fallDetected": false
  }'
```

### PowerShell
```powershell
Invoke-RestMethod -Uri "http://localhost:5000/api/data" `
  -Method Post `
  -ContentType "application/json" `
  -Body '{"spo2":98,"pulseRate":78,"temperature":36.8,"latitude":20.2961,"longitude":85.8245,"sos":false,"fallDetected":false}'
```

### JavaScript (Axios)
```javascript
import axios from 'axios';

await axios.post('http://localhost:5000/api/data', {
  spo2: 98,
  pulseRate: 78,
  temperature: 36.8,
  latitude: 20.2961,
  longitude: 85.8245,
  sos: false,
  fallDetected: false,
});
```

### ESP32 Arduino (`HTTPClient`)
```cpp
#include <WiFi.h>
#include <HTTPClient.h>

const char* serverUrl = "http://<YOUR_PC_IP>:5000/api/data";

void sendData(float spo2, int pulseRate, float tempC, double lat, double lng, bool sos, bool fallDetected) {
  if (WiFi.status() != WL_CONNECTED) return;

  HTTPClient http;
  http.begin(serverUrl);
  http.addHeader("Content-Type", "application/json");

  String payload = "{";
  payload += "\"spo2\":" + String(spo2, 1) + ",";
  payload += "\"pulseRate\":" + String(pulseRate) + ",";
  payload += "\"temperature\":" + String(tempC, 1) + ",";
  payload += "\"latitude\":" + String(lat, 6) + ",";
  payload += "\"longitude\":" + String(lng, 6) + ",";
  payload += "\"sos\":" + String(sos ? "true" : "false") + ",";
  payload += "\"fallDetected\":" + String(fallDetected ? "true" : "false");
  payload += "}";

  int httpCode = http.POST(payload);
  http.end();
}
```
