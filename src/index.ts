/**
 * Zero-dependency, 100% browser- and server-safe payload generators for 7
 * national instant-payment QR standards (EMVCo, EPC069-12, and NPCI UPI).
 */

export interface VietQrParams {
  bankBin: string;
  accountNumber: string;
  amount?: number;
  memo?: string;
}

export interface UpiQrParams {
  upiId: string;
  merchantName?: string;
  amount?: number;
  note?: string;
}

export interface PayNowQrParams {
  proxyType: "mobile" | "uen";
  proxyValue: string;
  merchantName?: string;
  amount?: number;
  editable?: boolean;
  reference?: string;
}

export interface PromptPayQrParams {
  target: string;
  merchantName?: string;
  amount?: number;
}

export interface SepaQrParams {
  iban: string;
  beneficiaryName?: string;
  bic?: string;
  amount?: number;
  reference?: string;
}

export interface FpsQrParams {
  proxyType: "fps_id" | "mobile" | "email";
  proxyValue: string;
  merchantName?: string;
  amount?: number;
  reference?: string;
}

export interface PixQrParams {
  pixKey: string;
  merchantName?: string;
  merchantCity?: string;
  amount?: number;
  description?: string;
  txid?: string;
}

/** Standard EMVCo CRC-16/CCITT-FALSE (polynomial 0x1021, init 0xFFFF). */
export function crc16Ccitt(input: string): string {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i += 1) {
    crc ^= (input.charCodeAt(i) & 0xff) << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export function formatEmvTlv(id: string, value: string): string {
  return `${id}${String(value.length).padStart(2, "0")}${value}`;
}

function toAsciiSafe(raw: string | undefined, maxLen: number, fallback = ""): string {
  const cleaned = (raw ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
  return cleaned || fallback;
}

/**
 * Vietnam VietQR (Napas 247 EMVCo `A000000727`, service code `QRIBFTTA`).
 */
export function buildVietQrPayload(params: VietQrParams): string {
  const bankBin = params.bankBin.replace(/\D/g, "");
  const accountNumber = params.accountNumber.trim().replace(/\s+/g, "");
  if (bankBin.length !== 6 || !/^[A-Za-z0-9]{4,32}$/.test(accountNumber)) {
    return "";
  }

  const beneficiaryInfo = [
    formatEmvTlv("00", bankBin),
    formatEmvTlv("01", accountNumber),
  ].join("");

  const merchantAccountInfo = [
    formatEmvTlv("00", "A000000727"),
    formatEmvTlv("01", beneficiaryInfo),
    formatEmvTlv("02", "QRIBFTTA"),
  ].join("");

  const hasAmount =
    typeof params.amount === "number" && Number.isFinite(params.amount) && params.amount > 0;

  const parts: string[] = [
    formatEmvTlv("00", "01"),
    formatEmvTlv("01", hasAmount ? "12" : "11"),
    formatEmvTlv("38", merchantAccountInfo),
    formatEmvTlv("53", "704"),
  ];

  if (hasAmount) {
    parts.push(formatEmvTlv("54", String(Math.round(params.amount!))));
  }

  parts.push(formatEmvTlv("58", "VN"));

  const memo = toAsciiSafe(params.memo, 50);
  if (memo) {
    parts.push(formatEmvTlv("62", formatEmvTlv("08", memo)));
  }

  const withoutCrc = `${parts.join("")}6304`;
  return `${withoutCrc}${crc16Ccitt(withoutCrc)}`;
}

/**
 * India UPI QR (`upi://pay?...`, NPCI specification).
 */
export function buildUpiQrPayload(params: UpiQrParams): string {
  const pa = params.upiId.trim();
  if (!pa || !pa.includes("@")) {
    return "";
  }

  const pn = toAsciiSafe(params.merchantName, 50, "Merchant");
  const queryParts: string[] = [
    `pa=${encodeURIComponent(pa)}`,
    `pn=${encodeURIComponent(pn)}`,
    "cu=INR",
  ];

  if (typeof params.amount === "number" && Number.isFinite(params.amount) && params.amount > 0) {
    const formattedAmount = Number(params.amount.toFixed(2)).toString();
    queryParts.push(`am=${encodeURIComponent(formattedAmount)}`);
  }

  const tn = toAsciiSafe(params.note, 50);
  if (tn) {
    queryParts.push(`tn=${encodeURIComponent(tn)}`);
  }

  return `upi://pay?${queryParts.join("&")}`;
}

function normalizeSgMobile(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 8 && /^[89]\d{7}$/.test(digits)) {
    return `+65${digits}`;
  }
  if (digits.length === 10 && digits.startsWith("65") && /^65[89]\d{7}$/.test(digits)) {
    return `+${digits}`;
  }
  return "";
}

/**
 * Singapore PayNow EMVCo SGQR (`SG.PAYNOW`).
 */
export function buildPayNowQrPayload(params: PayNowQrParams): string {
  const proxy =
    params.proxyType === "mobile"
      ? normalizeSgMobile(params.proxyValue)
      : params.proxyValue.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");

  if (!proxy || (params.proxyType === "uen" && proxy.length < 5)) {
    return "";
  }

  const hasAmount =
    typeof params.amount === "number" && Number.isFinite(params.amount) && params.amount > 0;
  const isEditable = params.editable ?? !hasAmount;

  const merchantAccountInfo = [
    formatEmvTlv("00", "SG.PAYNOW"),
    formatEmvTlv("01", params.proxyType === "mobile" ? "0" : "2"),
    formatEmvTlv("02", proxy),
    formatEmvTlv("03", isEditable ? "1" : "0"),
  ].join("");

  const parts: string[] = [
    formatEmvTlv("00", "01"),
    formatEmvTlv("01", hasAmount ? "12" : "11"),
    formatEmvTlv("26", merchantAccountInfo),
    formatEmvTlv("52", "0000"),
    formatEmvTlv("53", "702"),
  ];

  if (hasAmount) {
    parts.push(formatEmvTlv("54", params.amount!.toFixed(2)));
  }

  parts.push(formatEmvTlv("58", "SG"));
  parts.push(formatEmvTlv("59", toAsciiSafe(params.merchantName, 25, "NA")));
  parts.push(formatEmvTlv("60", "Singapore"));

  const ref = toAsciiSafe(params.reference, 25);
  if (ref) {
    parts.push(formatEmvTlv("62", formatEmvTlv("01", ref)));
  }

  const withoutCrc = `${parts.join("")}6304`;
  return `${withoutCrc}${crc16Ccitt(withoutCrc)}`;
}

/**
 * Thailand PromptPay EMVCo (`A000000677010111`).
 */
export function buildPromptPayQrPayload(params: PromptPayQrParams): string {
  const digits = params.target.replace(/\D/g, "");
  let subTag = "";
  let formattedTarget = "";

  if (digits.length === 10 && digits.startsWith("0")) {
    subTag = "01";
    formattedTarget = `0066${digits.slice(1)}`;
  } else if (digits.length === 11 && digits.startsWith("66")) {
    subTag = "01";
    formattedTarget = `00${digits}`;
  } else if (digits.length === 13) {
    subTag = "02";
    formattedTarget = digits;
  } else if (digits.length === 15) {
    subTag = "03";
    formattedTarget = digits;
  } else {
    return "";
  }

  const hasAmount =
    typeof params.amount === "number" && Number.isFinite(params.amount) && params.amount > 0;

  const merchantAccountInfo = [
    formatEmvTlv("00", "A000000677010111"),
    formatEmvTlv(subTag, formattedTarget),
  ].join("");

  const parts: string[] = [
    formatEmvTlv("00", "01"),
    formatEmvTlv("01", hasAmount ? "12" : "11"),
    formatEmvTlv("29", merchantAccountInfo),
    formatEmvTlv("53", "764"),
  ];

  if (hasAmount) {
    parts.push(formatEmvTlv("54", params.amount!.toFixed(2)));
  }

  parts.push(formatEmvTlv("58", "TH"));

  const name = toAsciiSafe(params.merchantName, 25);
  if (name) {
    parts.push(formatEmvTlv("59", name));
  }

  const withoutCrc = `${parts.join("")}6304`;
  return `${withoutCrc}${crc16Ccitt(withoutCrc)}`;
}

/**
 * Europe SEPA / GiroCode / EPC069-12 Quick Response Code (EUR credit transfer from IBAN).
 */
export function buildSepaQrPayload(params: SepaQrParams): string {
  const iban = params.iban.replace(/\s+/g, "").toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban)) {
    return "";
  }

  const bic = (params.bic ?? "").replace(/\s+/g, "").toUpperCase().slice(0, 11);
  const name = toAsciiSafe(params.beneficiaryName, 70, "Merchant");
  const hasAmount =
    typeof params.amount === "number" && Number.isFinite(params.amount) && params.amount > 0;
  const amountLine = hasAmount ? `EUR${params.amount!.toFixed(2)}` : "";
  const ref = toAsciiSafe(params.reference, 140);

  const lines = [
    "BCD",
    "002",
    "1",
    "SCT",
    bic,
    name,
    iban,
    amountLine,
    "",
    "",
    ref,
  ];

  while (lines.length > 7 && lines[lines.length - 1] === "") {
    lines.pop();
  }

  return lines.join("\n");
}

function normalizeHkMobile(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 8) {
    return `+852-${digits}`;
  }
  if (digits.length === 11 && digits.startsWith("852")) {
    return `+852-${digits.slice(3)}`;
  }
  return "";
}

/**
 * Hong Kong Faster Payment System (FPS) EMVCo HKQR (`hk.com.hkicl`).
 */
export function buildFpsQrPayload(params: FpsQrParams): string {
  let subTag = "";
  let proxy = "";

  if (params.proxyType === "fps_id") {
    const digits = params.proxyValue.replace(/\D/g, "");
    if (digits.length >= 7 && digits.length <= 9) {
      subTag = "02";
      proxy = digits;
    }
  } else if (params.proxyType === "mobile") {
    const formatted = normalizeHkMobile(params.proxyValue);
    if (formatted) {
      subTag = "03";
      proxy = formatted;
    }
  } else {
    const email = params.proxyValue.trim().toLowerCase();
    if (email.includes("@") && email.length >= 5) {
      subTag = "04";
      proxy = email.slice(0, 50);
    }
  }

  if (!subTag || !proxy) {
    return "";
  }

  const hasAmount =
    typeof params.amount === "number" && Number.isFinite(params.amount) && params.amount > 0;

  const merchantAccountInfo = [
    formatEmvTlv("00", "hk.com.hkicl"),
    formatEmvTlv(subTag, proxy),
  ].join("");

  const parts: string[] = [
    formatEmvTlv("00", "01"),
    formatEmvTlv("01", hasAmount ? "12" : "11"),
    formatEmvTlv("26", merchantAccountInfo),
    formatEmvTlv("52", "0000"),
    formatEmvTlv("53", "344"),
  ];

  if (hasAmount) {
    parts.push(formatEmvTlv("54", params.amount!.toFixed(2)));
  }

  parts.push(formatEmvTlv("58", "HK"));
  parts.push(formatEmvTlv("59", toAsciiSafe(params.merchantName, 25, "NA")));
  parts.push(formatEmvTlv("60", "HK"));

  const ref = toAsciiSafe(params.reference, 25);
  if (ref) {
    parts.push(formatEmvTlv("62", formatEmvTlv("05", ref)));
  }

  const withoutCrc = `${parts.join("")}6304`;
  return `${withoutCrc}${crc16Ccitt(withoutCrc)}`;
}

/**
 * Brazil Pix Instant Payment EMVCo BR Code (`br.gov.bcb.pix`).
 */
export function buildPixQrPayload(params: PixQrParams): string {
  const pixKey = params.pixKey.trim();
  if (pixKey.length < 3) {
    return "";
  }

  const hasAmount =
    typeof params.amount === "number" && Number.isFinite(params.amount) && params.amount > 0;

  const maiParts: string[] = [
    formatEmvTlv("00", "br.gov.bcb.pix"),
    formatEmvTlv("01", pixKey.slice(0, 77)),
  ];
  const desc = toAsciiSafe(params.description, 40);
  if (desc) {
    maiParts.push(formatEmvTlv("02", desc));
  }

  const txidClean = (params.txid ?? "").replace(/[^A-Za-z0-9]/g, "").slice(0, 25) || "***";

  const parts: string[] = [
    formatEmvTlv("00", "01"),
    formatEmvTlv("01", hasAmount ? "12" : "11"),
    formatEmvTlv("26", maiParts.join("")),
    formatEmvTlv("52", "0000"),
    formatEmvTlv("53", "986"),
  ];

  if (hasAmount) {
    parts.push(formatEmvTlv("54", params.amount!.toFixed(2)));
  }

  parts.push(formatEmvTlv("58", "BR"));
  parts.push(formatEmvTlv("59", toAsciiSafe(params.merchantName, 25, "MERCHANT")));
  parts.push(formatEmvTlv("60", toAsciiSafe(params.merchantCity, 15, "SAO PAULO")));
  parts.push(formatEmvTlv("62", formatEmvTlv("05", txidClean)));

  const withoutCrc = `${parts.join("")}6304`;
  return `${withoutCrc}${crc16Ccitt(withoutCrc)}`;
}
