// Paystack webhook signature checks. Only node:crypto, so it can be checked
// from a plain script as well as used by the webhook route.
//
// Two headers can arrive (confirmed from Paystack's Webhooks page on
// 2026-12-09):
// - `Paystack-Signature: t=<unix>,v1=<key id>:<hex>`, an HMAC-SHA512 of
//   `t + "." + raw body` keyed with the webhook signing secret (whsec_...).
//   Timestamped, so old events can't be replayed.
// - `x-paystack-signature: <hex>`, an HMAC-SHA512 of the raw body keyed with
//   the secret key. Sent for as long as the integration has a secret key.
import { createHmac, timingSafeEqual } from "node:crypto";

/** How far `t` may be from the server's clock, in seconds. */
export const SIGNATURE_TOLERANCE_SECONDS = 300;

const HEX_SHA512 = /^[0-9a-f]{128}$/;

function matches(expected: Buffer, hex: string): boolean {
  return HEX_SHA512.test(hex) && timingSafeEqual(expected, Buffer.from(hex, "hex"));
}

/** Checks the legacy `x-paystack-signature` header. */
export function isValidPaystackSignature(
  rawBody: string | Buffer,
  signature: string | null,
  secret: string,
): boolean {
  if (!signature || !secret) return false;
  const expected = createHmac("sha512", secret).update(rawBody).digest();
  return matches(expected, signature.trim());
}

/** Checks the timestamped `Paystack-Signature` header. */
export function isValidPaystackSignatureHeader(
  rawBody: string | Buffer,
  header: string | null,
  signingSecret: string,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): boolean {
  if (!header || !signingSecret) return false;

  let t: number | null = null;
  const signatures: string[] = [];

  for (const part of header.split(",")) {
    const i = part.indexOf("=");
    if (i === -1) continue;
    const key = part.slice(0, i).trim();
    const value = part.slice(i + 1).trim();

    if (key === "t") {
      if (t !== null || !/^[0-9]+$/.test(value)) return false;
      t = Number(value);
    } else if (key === "v1") {
      const j = value.indexOf(":");
      if (j !== -1) signatures.push(value.slice(j + 1));
    }
  }

  if (t === null || signatures.length === 0) return false;
  if (Math.abs(nowSeconds - t) > SIGNATURE_TOLERANCE_SECONDS) return false;

  const expected = createHmac("sha512", signingSecret)
    .update(`${t}.`)
    .update(rawBody)
    .digest();

  return signatures.some((hex) => matches(expected, hex));
}

/**
 * Verifies a webhook. With a webhook signing secret configured, the
 * timestamped `Paystack-Signature` header is required, so a replayed event
 * can't fall back to the untimestamped header. Without one, the legacy
 * `x-paystack-signature` is checked against the secret key.
 */
export function verifyPaystackWebhook(
  rawBody: string | Buffer,
  headers: { paystackSignature: string | null; xPaystackSignature: string | null },
  secrets: { webhookSecret?: string; secretKey: string },
  nowSeconds?: number,
): boolean {
  if (secrets.webhookSecret) {
    return isValidPaystackSignatureHeader(
      rawBody,
      headers.paystackSignature,
      secrets.webhookSecret,
      nowSeconds,
    );
  }

  return isValidPaystackSignature(rawBody, headers.xPaystackSignature, secrets.secretKey);
}
