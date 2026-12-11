import type { Esp32RfidScanPayload, RfidMode } from '../types/lab';
import { formatRfidUid } from './labStorage';

/**
 * Prepares a standardized payload matching what an ESP32 + RC522 firmware
 * will POST to a future LabAssist Edge Function / REST endpoint.
 */
export function buildEsp32ScanPayload(
  rawUid: string,
  mode: RfidMode,
  deviceId = 'ESP32-LAB-BENCH-01'
): Esp32RfidScanPayload {
  return {
    rfid_uid: formatRfidUid(rawUid),
    mode,
    device_id: deviceId,
    reader_model: 'RC522',
    timestamp: new Date().toISOString(),
  };
}

export const ESP32_ENDPOINT_SPEC = {
  endpoint: '/functions/v1/rfid-scan (Future Supabase Edge Function)',
  method: 'POST',
  hardwareComponents: [
    'ESP32 DevKit V1 (Wi-Fi)',
    'MFRC522 13.56MHz RFID Reader (SPI)',
    'Green Status LED (GPIO 25) — Confirmed Issue / Available',
    'Red Status LED (GPIO 26) — Unknown Tag / Out of Stock / Error',
  ],
};
