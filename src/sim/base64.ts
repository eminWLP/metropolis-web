const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const REVERSE: Int8Array = (() => {
  const table = new Int8Array(128).fill(-1);
  for (let index = 0; index < ALPHABET.length; index++) table[ALPHABET.charCodeAt(index)] = index;
  return table;
})();

/** Kanonik base64: sabit alfabet ve pad yalnız sonda. */
export function bytesToBase64(bytes: Uint8Array): string {
  let text = "";
  const end = bytes.length - (bytes.length % 3);
  for (let index = 0; index < end; index += 3) {
    const value = (bytes[index]! << 16) | (bytes[index + 1]! << 8) | bytes[index + 2]!;
    text += ALPHABET[(value >>> 18) & 63]! + ALPHABET[(value >>> 12) & 63]! + ALPHABET[(value >>> 6) & 63]! + ALPHABET[value & 63]!;
  }
  const remaining = bytes.length - end;
  if (remaining === 1) {
    const value = bytes[end]! << 16;
    text += ALPHABET[(value >>> 18) & 63]! + ALPHABET[(value >>> 12) & 63]! + "==";
  } else if (remaining === 2) {
    const value = (bytes[end]! << 16) | (bytes[end + 1]! << 8);
    text += ALPHABET[(value >>> 18) & 63]! + ALPHABET[(value >>> 12) & 63]! + ALPHABET[(value >>> 6) & 63]! + "=";
  }
  return text;
}

/** Katı base64: biçim dışı uzunluk, karakter veya padding reddedilir. */
export function base64ToBytes(text: string): Uint8Array {
  if (text.length % 4 !== 0) throw new Error(`base64 uzunluğu 4'ün katı olmalı: ${text.length}`);
  const padding = text.endsWith("==") ? 2 : text.endsWith("=") ? 1 : 0;
  const firstPadding = text.indexOf("=");
  if (firstPadding >= 0 && firstPadding < text.length - padding) throw new Error("base64 padding geçersiz");
  const bytes = new Uint8Array((text.length / 4) * 3 - padding);
  let write = 0;
  for (let index = 0; index < text.length; index += 4) {
    const last = index + 4 === text.length;
    const quad = text.slice(index, index + 4);
    if (quad.includes("=") && (!last || (padding === 2 && quad !== quad.slice(0, 2) + "==") || (padding === 1 && quad[3] !== "="))) throw new Error("base64 padding geçersiz");
    const values = [text.charCodeAt(index), text.charCodeAt(index + 1), text.charCodeAt(index + 2), text.charCodeAt(index + 3)]
      .map((code) => code < 128 ? REVERSE[code]! : -1);
    if (values[0]! < 0 || values[1]! < 0 || (!last && (values[2]! < 0 || values[3]! < 0))) throw new Error(`base64 geçersiz karakter: ${text.slice(index, index + 4)}`);
    if (last && ((padding === 2 && (quad[2] !== "=" || quad[3] !== "=")) || (padding === 1 && quad[3] !== "="))) throw new Error("base64 padding geçersiz");
    const value = ((values[0]! & 63) << 18) | ((values[1]! & 63) << 12) | ((values[2]! < 0 ? 0 : values[2]!) << 6) | (values[3]! < 0 ? 0 : values[3]!);
    if (write < bytes.length) bytes[write++] = (value >>> 16) & 255;
    if (write < bytes.length) bytes[write++] = (value >>> 8) & 255;
    if (write < bytes.length) bytes[write++] = value & 255;
  }
  return bytes;
}
