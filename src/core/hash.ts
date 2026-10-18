/**
 * FNV-1a 64 — durum hash'i (SYSTEM_SPEC §2.4).
 * BigInt tabanlı; hash yalnız snapshot/kayıt anında hesaplanır (hot path dışı),
 * bu yüzden BigInt maliyeti kabul edilir; sonuç hex string olarak döner.
 */

const OFFSET_BASIS = 0xcbf29ce484222325n;
const PRIME = 0x100000001b3n;
const MASK64 = 0xffffffffffffffffn;

export function fnv1a64(bytes: Uint8Array): string {
  let hash = OFFSET_BASIS;
  for (let i = 0; i < bytes.length; i++) {
    const octet = bytes[i];
    if (octet === undefined) {
      break;
    }
    hash = (hash ^ BigInt(octet)) & MASK64;
    hash = (hash * PRIME) & MASK64;
  }
  return hash.toString(16).padStart(16, "0");
}

export function fnv1a64Text(text: string): string {
  const utf8 = new TextEncoder().encode(text);
  return fnv1a64(utf8);
}
