import crypto from "node:crypto";
import dns from "node:dns/promises";
import net from "node:net";

const INSTAGRAM_CDN_SUFFIXES = [".cdninstagram.com", ".fbcdn.net"] as const;
const INSTAGRAM_CDN_EXACT = new Set(["cdninstagram.com", "fbcdn.net"]);
const OFFICIAL_API_HOSTS = new Set(["graph.instagram.com", "graph.facebook.com"]);

const TOKEN_TTL_SECONDS = 600; // 10 minutes
const MAX_REDIRECT_HOPS = 3;

export type DnsLookupFn = (
  hostname: string
) => Promise<Array<{ address: string; family: number }>>;

const defaultDnsLookup: DnsLookupFn = async (hostname) => {
  const results = await dns.lookup(hostname, { all: true, verbatim: true });
  return results.map((entry) => ({ address: entry.address, family: entry.family }));
};

function ipv4ToInt(ip: string): number | null {
  const parts = ip.split(".");
  if (parts.length !== 4) return null;
  let value = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const num = Number.parseInt(part, 10);
    if (num < 0 || num > 255) return null;
    value = (value << 8) | num;
  }
  return value >>> 0;
}

function inCidr4(ipInt: number, base: string, prefixLen: number): boolean {
  const baseInt = ipv4ToInt(base);
  if (baseInt === null) return false;
  const mask = prefixLen === 0 ? 0 : (~0 << (32 - prefixLen)) >>> 0;
  return (ipInt & mask) === (baseInt & mask);
}

function isPrivateOrReservedIpv4(ip: string): boolean {
  const ipInt = ipv4ToInt(ip);
  if (ipInt === null) return true;

  return (
    inCidr4(ipInt, "0.0.0.0", 8) ||
    inCidr4(ipInt, "10.0.0.0", 8) ||
    inCidr4(ipInt, "100.64.0.0", 10) ||
    inCidr4(ipInt, "127.0.0.0", 8) ||
    inCidr4(ipInt, "169.254.0.0", 16) ||
    inCidr4(ipInt, "172.16.0.0", 12) ||
    inCidr4(ipInt, "192.0.0.0", 24) ||
    inCidr4(ipInt, "192.0.2.0", 24) ||
    inCidr4(ipInt, "192.88.99.0", 24) ||
    inCidr4(ipInt, "192.168.0.0", 16) ||
    inCidr4(ipInt, "198.18.0.0", 15) ||
    inCidr4(ipInt, "198.51.100.0", 24) ||
    inCidr4(ipInt, "203.0.113.0", 24) ||
    inCidr4(ipInt, "224.0.0.0", 4) ||
    inCidr4(ipInt, "240.0.0.0", 4)
  );
}

function expandIpv6(ip: string): number[] | null {
  const withoutZone = ip.split("%")[0] ?? "";
  let normalized = withoutZone.toLowerCase();

  // Handle IPv4-embedded IPv6 suffix (e.g. ::ffff:127.0.0.1)
  const lastColon = normalized.lastIndexOf(":");
  if (normalized.includes(".")) {
    if (lastColon === -1) return null;
    const ipv4Part = normalized.slice(lastColon + 1);
    const ipv4Int = ipv4ToInt(ipv4Part);
    if (ipv4Int === null) return null;
    const high = ((ipv4Int >>> 16) & 0xffff).toString(16);
    const low = (ipv4Int & 0xffff).toString(16);
    normalized = `${normalized.slice(0, lastColon)}:${high}:${low}`;
  }

  const doubleColonParts = normalized.split("::");
  if (doubleColonParts.length > 2) return null;

  const left = doubleColonParts[0] ? doubleColonParts[0].split(":").filter(Boolean) : [];
  const right =
    doubleColonParts.length === 2 && doubleColonParts[1]
      ? doubleColonParts[1].split(":").filter(Boolean)
      : [];

  const totalHextets = left.length + right.length;
  if (doubleColonParts.length === 1 && totalHextets !== 8) return null;
  if (doubleColonParts.length === 2 && totalHextets >= 8) return null;

  const missing = doubleColonParts.length === 2 ? 8 - totalHextets : 0;
  const full = [...left, ...Array<string>(missing).fill("0"), ...right];
  if (full.length !== 8) return null;

  const hextets: number[] = [];
  for (const part of full) {
    if (!/^[0-9a-f]{1,4}$/.test(part)) return null;
    hextets.push(Number.parseInt(part, 16));
  }
  return hextets;
}

/**
 * Checks whether an IPv4 or IPv6 address is loopback, private, link-local,
 * carrier-grade NAT, multicast, unspecified, or reserved.
 */
export function isPrivateOrReservedIp(rawIp: string): boolean {
  const trimmed = rawIp.trim();
  const zoneStripped = trimmed.split("%")[0] ?? "";
  const ipVersion = net.isIP(zoneStripped);

  if (ipVersion === 4) {
    return isPrivateOrReservedIpv4(zoneStripped);
  }
  if (ipVersion === 6) {
    const hextets = expandIpv6(trimmed);
    if (!hextets) return true;

    const allZeroExceptLast =
      hextets.slice(0, 7).every((h) => h === 0) &&
      (hextets[7] === 0 || hextets[7] === 1);
    if (allZeroExceptLast) return true; // :: and ::1

    const first = hextets[0] ?? 0;
    // fc00::/7 Unique local IPv6
    if ((first & 0xfe00) === 0xfc00) return true;
    // fe80::/10 Link-local IPv6
    if ((first & 0xffc0) === 0xfe80) return true;
    // ff00::/8 Multicast
    if ((first & 0xff00) === 0xff00) return true;
    // 2001:db8::/32 Documentation
    if (first === 0x2001 && hextets[1] === 0x0db8) return true;

    // ::ffff:0:0/96 IPv4-mapped IPv6
    const isIpv4Mapped =
      hextets[0] === 0 &&
      hextets[1] === 0 &&
      hextets[2] === 0 &&
      hextets[3] === 0 &&
      hextets[4] === 0 &&
      hextets[5] === 0xffff;
    if (isIpv4Mapped) {
      const h6 = hextets[6] ?? 0;
      const h7 = hextets[7] ?? 0;
      const mappedIp = `${(h6 >>> 8) & 0xff}.${h6 & 0xff}.${(h7 >>> 8) & 0xff}.${h7 & 0xff}`;
      return isPrivateOrReservedIpv4(mappedIp);
    }

    // 64:ff9b::/96 NAT64 well-known prefix
    const isNat64 =
      hextets[0] === 0x0064 &&
      hextets[1] === 0xff9b &&
      hextets[2] === 0 &&
      hextets[3] === 0 &&
      hextets[4] === 0 &&
      hextets[5] === 0;
    if (isNat64) {
      const h6 = hextets[6] ?? 0;
      const h7 = hextets[7] ?? 0;
      const embeddedIp = `${(h6 >>> 8) & 0xff}.${h6 & 0xff}.${(h7 >>> 8) & 0xff}.${h7 & 0xff}`;
      return isPrivateOrReservedIpv4(embeddedIp);
    }

    return false;
  }

  // Unrecognized IP format is unsafe
  return true;
}

function getExtraMediaHosts(): string[] {
  const raw = process.env.INSTAFLOW_EXTRA_MEDIA_HOSTS ?? "";
  return raw
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter((item) => /^[a-z0-9.-]+$/.test(item) && !item.startsWith(".") && !item.endsWith("."));
}

export function isAllowedMediaHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (INSTAGRAM_CDN_EXACT.has(host)) return true;
  if (INSTAGRAM_CDN_SUFFIXES.some((suffix) => host.endsWith(suffix))) return true;

  const extra = getExtraMediaHosts();
  return extra.some((allowed) => host === allowed || host.endsWith(`.${allowed}`));
}

export function isAllowedOfficialApiHost(hostname: string): boolean {
  return OFFICIAL_API_HOSTS.has(hostname.toLowerCase());
}

export function isAllowedConfiguredPartnerHost(
  hostname: string,
  configuredOriginHost: string
): boolean {
  return hostname.toLowerCase() === configuredOriginHost.toLowerCase();
}

export interface UrlSafetyOptions {
  dnsLookup?: DnsLookupFn;
  allowHttpForTests?: boolean;
}

/**
 * Validates that a remote URL is HTTPS, has no credentials or custom port,
 * is not an IP literal, passes the explicit host allowlist, and resolves
 * solely to public non-internal IP addresses.
 */
export async function assertSafeRemoteUrl(
  rawUrl: string,
  hostAllowlistCheck: (hostname: string) => boolean,
  options: UrlSafetyOptions = {}
): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("UNSAFE_URL_FORMAT");
  }

  const allowedProtocol = options.allowHttpForTests
    ? parsed.protocol === "https:" || parsed.protocol === "http:"
    : parsed.protocol === "https:";
  if (!allowedProtocol) {
    throw new Error("UNSAFE_URL_PROTOCOL");
  }

  if (parsed.username || parsed.password) {
    throw new Error("UNSAFE_URL_CREDENTIALS");
  }

  if (parsed.port !== "" && parsed.port !== "443" && !(options.allowHttpForTests && parsed.port)) {
    throw new Error("UNSAFE_URL_PORT");
  }

  const hostname = parsed.hostname.toLowerCase().replace(/\.+$/, "");
  if (!hostname || net.isIP(hostname) !== 0 || net.isIP(hostname.replace(/^\[|\]$/g, "")) !== 0) {
    throw new Error("UNSAFE_URL_IP_LITERAL");
  }

  if (!hostAllowlistCheck(hostname)) {
    throw new Error("UNSAFE_URL_DISALLOWED_HOST");
  }

  const lookup = options.dnsLookup ?? defaultDnsLookup;
  let records: Array<{ address: string; family: number }>;
  try {
    records = await lookup(hostname);
  } catch {
    throw new Error("UNSAFE_URL_DNS_FAILED");
  }

  if (!records || records.length === 0) {
    throw new Error("UNSAFE_URL_DNS_EMPTY");
  }

  for (const record of records) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new Error("UNSAFE_URL_PRIVATE_IP");
    }
  }

  return parsed;
}

export interface SafeFetchOptions extends UrlSafetyOptions {
  timeoutMs?: number;
  maxRedirects?: number;
  fetchImpl?: typeof fetch;
}

/**
 * Fetches an external resource safely while enforcing SSRF checks on the initial URL
 * and on every HTTP redirect hop (disabling automatic redirects).
 */
export async function safeFetchWithRedirects(
  rawUrl: string,
  init: RequestInit,
  hostAllowlistCheck: (hostname: string) => boolean,
  options: SafeFetchOptions = {}
): Promise<Response> {
  const maxRedirects = options.maxRedirects ?? MAX_REDIRECT_HOPS;
  const timeoutMs = options.timeoutMs ?? 12_000;
  const fetchImpl = options.fetchImpl ?? fetch;

  let currentUrl = rawUrl;

  for (let hop = 0; hop <= maxRedirects; hop += 1) {
    const validatedUrl = await assertSafeRemoteUrl(currentUrl, hostAllowlistCheck, options);

    const timeoutSignal = AbortSignal.timeout(timeoutMs);
    const combinedSignal = init.signal
      ? AbortSignal.any([init.signal, timeoutSignal])
      : timeoutSignal;

    const response = await fetchImpl(validatedUrl.toString(), {
      ...init,
      redirect: "manual",
      signal: combinedSignal,
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      // Cancel unread redirect body promptly
      await response.body?.cancel().catch(() => undefined);

      if (!location) {
        throw new Error("UNSAFE_REDIRECT_NO_LOCATION");
      }
      if (hop === maxRedirects) {
        throw new Error("UNSAFE_REDIRECT_LIMIT_EXCEEDED");
      }

      try {
        currentUrl = new URL(location, validatedUrl).toString();
      } catch {
        throw new Error("UNSAFE_REDIRECT_INVALID_LOCATION");
      }
      continue;
    }

    return response;
  }

  throw new Error("UNSAFE_REDIRECT_LIMIT_EXCEEDED");
}

const MIME_TO_EXTENSION: Record<string, string> = {
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function cleanFilenameStem(value: string): string {
  return value
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .replace(/[/\\]+/g, "_")
    .replace(/\.\.+/g, "_")
    .replace(/\.[A-Za-z0-9]{1,8}$/, "")
    .replace(/[^A-Za-z0-9._-]+/g, "_")
    .replace(/^[_.-]+|[_.-]+$/g, "")
    .slice(0, 80);
}

/**
 * Generates a path-safe, header-injection-safe filename matching the verified MIME type.
 */
export function sanitizeFilename(
  rawName: string | null | undefined,
  fallbackBase: string,
  contentType: string
): string {
  const normalizedMime = (contentType.split(";")[0] ?? "").trim().toLowerCase();
  const ext = MIME_TO_EXTENSION[normalizedMime] ?? "bin";

  const cleanedRaw = rawName ? cleanFilenameStem(rawName) : "";
  const cleanedFallback = cleanFilenameStem(fallbackBase);
  const safeBase = cleanedRaw || cleanedFallback || "instaflow_media";
  return `${safeBase}.${ext}`;
}

export interface DownloadTokenPayload {
  mediaUrl: string;
  filename: string;
  contentType: string;
  mediaType: "video" | "image";
  iat: number;
  exp: number;
}

const globalSecretKey = Symbol.for("instaflow.ephemeral.download.secret");

function getSigningSecret(): Buffer {
  const configured = process.env.INSTAFLOW_DOWNLOAD_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return crypto.createHash("sha256").update(`instaflow-hmac-v1:${configured}`).digest();
  }

  const fallbackSource =
    process.env.INSTAGRAM_GRAPH_ACCESS_TOKEN?.trim() ||
    process.env.INSTAFLOW_AUTHORIZED_PROVIDER_TOKEN?.trim();
  if (fallbackSource) {
    return crypto.createHash("sha256").update(`instaflow-derived-v1:${fallbackSource}`).digest();
  }

  const g = globalThis as Record<symbol, Buffer | undefined>;
  if (!g[globalSecretKey]) {
    g[globalSecretKey] = crypto.randomBytes(32);
  }
  return g[globalSecretKey];
}

export function createDownloadToken(
  input: Omit<DownloadTokenPayload, "iat" | "exp">,
  ttlSeconds = TOKEN_TTL_SECONDS
): { token: string; expiresAt: string } {
  const nowSec = Math.floor(Date.now() / 1000);
  const exp = nowSec + ttlSeconds;
  const payload: DownloadTokenPayload = {
    ...input,
    iat: nowSec,
    exp,
  };

  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encodedPayload)
    .digest("base64url");

  return {
    token: `${encodedPayload}.${signature}`,
    expiresAt: new Date(exp * 1000).toISOString(),
  };
}

export type VerifyTokenResult =
  | { ok: true; payload: DownloadTokenPayload }
  | { ok: false; code: "INVALID_TOKEN" | "EXPIRED_TOKEN" };

export function verifyDownloadToken(token: string, nowSec = Math.floor(Date.now() / 1000)): VerifyTokenResult {
  if (!token || token.length > 4096 || !token.includes(".")) {
    return { ok: false, code: "INVALID_TOKEN" };
  }

  const parts = token.split(".");
  if (parts.length !== 2) {
    return { ok: false, code: "INVALID_TOKEN" };
  }

  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) {
    return { ok: false, code: "INVALID_TOKEN" };
  }

  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encodedPayload)
    .digest("base64url");

  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return { ok: false, code: "INVALID_TOKEN" };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8"));
  } catch {
    return { ok: false, code: "INVALID_TOKEN" };
  }

  if (
    typeof parsed !== "object" ||
    parsed === null ||
    typeof (parsed as DownloadTokenPayload).mediaUrl !== "string" ||
    typeof (parsed as DownloadTokenPayload).filename !== "string" ||
    typeof (parsed as DownloadTokenPayload).contentType !== "string" ||
    ((parsed as DownloadTokenPayload).mediaType !== "video" &&
      (parsed as DownloadTokenPayload).mediaType !== "image") ||
    typeof (parsed as DownloadTokenPayload).exp !== "number"
  ) {
    return { ok: false, code: "INVALID_TOKEN" };
  }

  const payload = parsed as DownloadTokenPayload;
  if (nowSec >= payload.exp) {
    return { ok: false, code: "EXPIRED_TOKEN" };
  }

  return { ok: true, payload };
}
