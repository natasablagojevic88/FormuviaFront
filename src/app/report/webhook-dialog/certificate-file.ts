/** A certificate is a few kilobytes; anything much bigger is not one, so it is not even sent. */
export const CERTIFICATE_MAX_BYTES = 100_000;

/**
 * The certificate as the server takes it: a PEM file (text with BEGIN/END lines) is sent as it is,
 * and a DER file (.cer and .der are often binary) as Base64 of its bytes. The server checks it either
 * way, and also refuses a private key sent by mistake, so nothing is judged here.
 */
export function certificateText(bytes: Uint8Array): string {
  let text = "";
  for (const byte of bytes) {
    text += String.fromCharCode(byte);
  }
  return text.includes("-----BEGIN") ? text : btoa(text);
}

export async function readCertificateFile(file: File): Promise<string> {
  return certificateText(new Uint8Array(await file.arrayBuffer()));
}

/**
 * SHA-256 of the certificate the server keeps (Base64 of its DER bytes), written the way browsers
 * and openssl show it, so the one who holds the certificate can tell it is theirs.
 */
export async function certificateFingerprint(base64: string): Promise<string> {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return [...digest].map((byte) => byte.toString(16).padStart(2, "0").toUpperCase()).join(":");
}
