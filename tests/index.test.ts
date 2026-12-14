import { describe, expect, it } from "vitest";
import {
  buildFpsQrPayload,
  buildPayNowQrPayload,
  buildPixQrPayload,
  buildPromptPayQrPayload,
  buildSepaQrPayload,
  buildUpiQrPayload,
  buildVietQrPayload,
  crc16Ccitt,
} from "../src/index.js";

describe("instant-payment-qr", () => {
  it("computes standard EMVCo CRC-16/CCITT-FALSE checksums", () => {
    expect(crc16Ccitt("123456789")).toBe("29B1");
  });

  it("builds valid Vietnam VietQR (Napas 247) payloads", () => {
    expect(buildVietQrPayload({ bankBin: "123", accountNumber: "0909888666" })).toBe("");
    const payload = buildVietQrPayload({
      bankBin: "970436",
      accountNumber: "0909888666",
      amount: 50000,
      memo: "ORDER102",
    });
    expect(payload).toContain("A000000727");
    expect(payload).toContain("QRIBFTTA");
    expect(payload).toContain("5303704");
    expect(payload).toContain("540550000");
    expect(payload).toContain("5802VN");
    expect(payload.slice(-4)).toBe(crc16Ccitt(payload.slice(0, -4)));
  });

  it("builds valid India UPI payloads", () => {
    expect(buildUpiQrPayload({ upiId: "invalid" })).toBe("");
    const upi = buildUpiQrPayload({
      upiId: "chai@okaxis",
      merchantName: "Chai & Co",
      amount: 250,
      note: "Table 04",
    });
    expect(upi).toBe("upi://pay?pa=chai%40okaxis&pn=Chai%20%26%20Co&cu=INR&am=250&tn=Table%2004");
  });

  it("builds valid Singapore PayNow payloads", () => {
    expect(buildPayNowQrPayload({ proxyType: "mobile", proxyValue: "1234" })).toBe("");
    const paynow = buildPayNowQrPayload({
      proxyType: "mobile",
      proxyValue: "9123 4567",
      merchantName: "Lion Roastery",
      amount: 12.5,
      editable: false,
      reference: "ORD01",
    });
    expect(paynow).toContain("SG.PAYNOW");
    expect(paynow).toContain("+6591234567");
    expect(paynow).toContain("5303702");
    expect(paynow.slice(-4)).toBe(crc16Ccitt(paynow.slice(0, -4)));
  });

  it("builds valid Thailand PromptPay payloads", () => {
    expect(buildPromptPayQrPayload({ target: "123" })).toBe("");
    const pp = buildPromptPayQrPayload({
      target: "081-234-5678",
      merchantName: "Bangkok Brew",
      amount: 150,
    });
    expect(pp).toContain("A000000677010111");
    expect(pp).toContain("5303764");
    expect(pp.slice(-4)).toBe(crc16Ccitt(pp.slice(0, -4)));
  });

  it("builds valid Europe SEPA / GiroCode payloads", () => {
    expect(buildSepaQrPayload({ iban: "123" })).toBe("");
    const sepa = buildSepaQrPayload({
      iban: "DE89 3704 0044 0532 0130 00",
      beneficiaryName: "Berlin Roasters GmbH",
      bic: "COBADEFFXXX",
      amount: 19.9,
      reference: "INV-2026-01",
    });
    expect(sepa).toContain("BCD\n002\n1\nSCT\nCOBADEFFXXX");
    expect(sepa).toContain("EUR19.90");
  });

  it("builds valid Hong Kong FPS payloads", () => {
    expect(buildFpsQrPayload({ proxyType: "fps_id", proxyValue: "12" })).toBe("");
    const fps = buildFpsQrPayload({
      proxyType: "fps_id",
      proxyValue: "1234567",
      merchantName: "Victoria Cafe",
      amount: 48,
    });
    expect(fps).toContain("hk.com.hkicl");
    expect(fps).toContain("5303344");
    expect(fps.slice(-4)).toBe(crc16Ccitt(fps.slice(0, -4)));
  });

  it("builds valid Brazil Pix payloads", () => {
    expect(buildPixQrPayload({ pixKey: "ab" })).toBe("");
    const pix = buildPixQrPayload({
      pixKey: "contato@padaria.com.br",
      merchantName: "Padaria Central",
      merchantCity: "Sao Paulo",
      amount: 35.5,
      txid: "PEDIDO01",
    });
    expect(pix).toContain("br.gov.bcb.pix");
    expect(pix).toContain("5303986");
    expect(pix.slice(-4)).toBe(crc16Ccitt(pix.slice(0, -4)));
  });
});
