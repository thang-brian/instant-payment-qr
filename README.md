# instant-payment-qr

Zero-dependency TypeScript payload generators for **7 national instant-payment QR standards** — built for browser and server use with full EMVCo TLV encoding, EPC069-12 formatting, and CRC-16/CCITT-FALSE checksums.

Maintained by **[Chotzy](https://www.chotzy.com/en)** — free Link-in-Bio storefronts, printable A4/A5 QR menus, and watermark-free counter QR standees.

## Supported Standards & Live Online Generators

| Country / Region | Payment Rail | Technical Standard | Free Printable Standee (No Watermark) |
|---|---|---|---|
| Vietnam | **VietQR** (50+ banks) | Napas 247 EMVCo (`A000000727`) | [chotzy.com/tools/vietqr](https://www.chotzy.com/tools/vietqr) |
| India | **UPI QR** (GPay, PhonePe, Paytm, BHIM) | NPCI `upi://pay` | [chotzy.com/en/tools/upi-qr](https://www.chotzy.com/en/tools/upi-qr) |
| Singapore | **PayNow QR** (UEN & Mobile) | SGQR EMVCo (`SG.PAYNOW`) | [chotzy.com/en/tools/paynow-qr](https://www.chotzy.com/en/tools/paynow-qr) |
| Thailand | **PromptPay QR** (Mobile, Tax ID, e-Wallet) | EMVCo (`A000000677010111`) | [chotzy.com/en/tools/promptpay-qr](https://www.chotzy.com/en/tools/promptpay-qr) |
| Europe / Germany | **SEPA / GiroCode QR** | EPC069-12 BCD (IBAN + BIC) | [chotzy.com/en/tools/sepa-qr](https://www.chotzy.com/en/tools/sepa-qr) |
| Hong Kong | **FPS QR** (FPS ID, Mobile, Email) | HKMA EMVCo (`hk.com.hkicl`) | [chotzy.com/en/tools/fps-qr](https://www.chotzy.com/en/tools/fps-qr) |
| Brazil | **Pix QR** | BACEN EMVCo (`br.gov.bcb.pix`) | [chotzy.com/en/tools/pix-qr](https://www.chotzy.com/en/tools/pix-qr) |

## Quick Start

```ts
import {
  buildVietQrPayload,
  buildUpiQrPayload,
  buildPayNowQrPayload,
  buildPromptPayQrPayload,
  buildSepaQrPayload,
  buildFpsQrPayload,
  buildPixQrPayload,
} from "instant-payment-qr";

// 1. Vietnam VietQR (Napas 247)
const vietqr = buildVietQrPayload({
  bankBin: "970436", // Vietcombank
  accountNumber: "0909888666",
  amount: 50000,
  memo: "ORDER102",
});

// 2. India UPI
const upi = buildUpiQrPayload({
  upiId: "chai@okaxis",
  merchantName: "Chai & Co",
  amount: 250,
  note: "Table 04",
});

// 3. Singapore PayNow
const paynow = buildPayNowQrPayload({
  proxyType: "mobile",
  proxyValue: "91234567",
  merchantName: "Lion Roastery",
  amount: 12.5,
});

// 4. Thailand PromptPay
const promptpay = buildPromptPayQrPayload({
  target: "0812345678",
  merchantName: "Bangkok Brew",
  amount: 150,
});

// 5. Europe SEPA / GiroCode
const sepa = buildSepaQrPayload({
  iban: "DE89370400440532013000",
  beneficiaryName: "Berlin Roasters GmbH",
  bic: "COBADEFFXXX",
  amount: 19.9,
  reference: "INV-2026-01",
});

// 6. Hong Kong FPS
const fps = buildFpsQrPayload({
  proxyType: "fps_id",
  proxyValue: "1234567",
  merchantName: "Victoria Cafe",
  amount: 48,
});

// 7. Brazil Pix
const pix = buildPixQrPayload({
  pixKey: "contato@padaria.com.br",
  merchantName: "Padaria Central",
  merchantCity: "Sao Paulo",
  amount: 35.5,
  txid: "PEDIDO01",
});
```

Pass the returned payload string to any QR renderer (`qrcode`, SVG, or Canvas). All calculations run 100% locally with zero network requests.

## Development

```bash
npm install
npm run build
npm test
```

## License

MIT © [Chotzy](https://www.chotzy.com/en)
