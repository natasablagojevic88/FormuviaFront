import { describe, expect, it } from "vitest";
import { certificateFingerprint, certificateText } from "./certificate-file";

const bytes = (text: string) => new Uint8Array([...text].map((c) => c.charCodeAt(0)));

describe("certificate file", () => {
  it("sends a PEM file as it is, so the server reads its BEGIN and END lines", () => {
    const pem = "-----BEGIN CERTIFICATE-----\nMIIBfDCCASGg\n-----END CERTIFICATE-----\n";
    expect(certificateText(bytes(pem))).toBe(pem);
  });

  it("sends a binary DER file as Base64 of its bytes", () => {
    expect(certificateText(new Uint8Array([0x30, 0x82, 0x01, 0x7c, 0xff]))).toBe("MIIBfP8=");
  });

  it("a private key in PEM goes along as text too, so the server can refuse it by name", () => {
    const key = "-----BEGIN PRIVATE KEY-----\nMIGH\n-----END PRIVATE KEY-----";
    expect(certificateText(bytes(key))).toBe(key);
  });

  it("writes the fingerprint the way browsers and openssl show it", async () => {
    // SHA-256 of "abc"
    expect(await certificateFingerprint(btoa("abc"))).toBe(
      "BA:78:16:BF:8F:01:CF:EA:41:41:40:DE:5D:AE:22:23:B0:03:61:A3:96:17:7A:9C:B4:10:FF:61:F2:00:15:AD");
  });
});
