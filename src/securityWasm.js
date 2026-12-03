import {
  initShield,
  isShieldActive,
  shieldCheckRateLimit,
  shieldIsAdminEmail,
  shieldSanitizeFilename,
  shieldSanitizeText,
  shieldVerifyGameEntry,
} from './security/shield.js';

export async function initSecurityWasm() {
  return initShield();
}

export function isWasmActive() {
  return isShieldActive();
}

export function wasmSanitizeText(input) {
  return shieldSanitizeText(input);
}

export function wasmSanitizeFilename(name) {
  return shieldSanitizeFilename(name);
}

export function wasmVerifyGameEntry(downloadUrl, sha256) {
  return shieldVerifyGameEntry(downloadUrl, sha256);
}

export function wasmIsAdminEmail(email) {
  return shieldIsAdminEmail(email);
}

export function wasmCheckRateLimit(action) {
  return shieldCheckRateLimit(action);
}
