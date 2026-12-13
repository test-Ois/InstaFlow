import type { InstagramUrlKind } from "@/types/downloader";

const ALLOWED_INSTAGRAM_HOSTS = new Set([
  "instagram.com",
  "www.instagram.com",
  "m.instagram.com",
  "instagr.am",
  "www.instagr.am",
]);

const MAX_URL_LENGTH = 2048;
const SHORTCODE_REGEX = /^[A-Za-z0-9_-]{5,64}$/;
const USERNAME_REGEX = /^[A-Za-z0-9._]{1,30}$/;
const RESERVED_TOP_LEVEL_SEGMENTS = new Set([
  "about",
  "accounts",
  "api",
  "challenge",
  "create",
  "developer",
  "developers",
  "direct",
  "directory",
  "explore",
  "legal",
  "nametag",
  "oauth",
  "privacy",
  "reels",
  "search",
  "session",
  "sessions",
  "settings",
  "terms",
  "web",
]);

export type InstagramUrlValidationCode =
  | "VALID"
  | "EMPTY_URL"
  | "URL_TOO_LONG"
  | "MALFORMED_URL"
  | "INVALID_PROTOCOL"
  | "INVALID_CREDENTIALS"
  | "UNSUPPORTED_DOMAIN"
  | "UNSUPPORTED_PORT"
  | "UNSUPPORTED_CONTENT_TYPE"
  | "PROFILE_URL_NOT_MEDIA"
  | "UNRECOGNIZED_PATH";

export interface ValidatedInstagramUrl {
  isValid: boolean;
  supportedForLookup: boolean;
  code: InstagramUrlValidationCode;
  message: string;
  normalizedUrl: string | null;
  kind: InstagramUrlKind;
  shortcode: string | null;
  username: string | null;
}

function invalidResult(
  code: InstagramUrlValidationCode,
  message: string,
  kind: InstagramUrlKind = "unknown"
): ValidatedInstagramUrl {
  return {
    isValid: false,
    supportedForLookup: false,
    code,
    message,
    normalizedUrl: null,
    kind,
    shortcode: null,
    username: null,
  };
}

/**
 * Strictly validates and normalizes a user-supplied Instagram URL.
 * Rejects arbitrary external domains, non-HTTP(S) schemes, embedded credentials,
 * explicit ports, control characters, and malformed paths.
 */
export function validateInstagramUrl(rawInput: string): ValidatedInstagramUrl {
  if (typeof rawInput !== "string") {
    return invalidResult("EMPTY_URL", "Please paste an Instagram link.");
  }

  const trimmed = rawInput.trim();
  if (!trimmed) {
    return invalidResult("EMPTY_URL", "Please paste an Instagram link.");
  }

  if (trimmed.length > MAX_URL_LENGTH) {
    return invalidResult(
      "URL_TOO_LONG",
      "This URL is too long. Please paste a standard Instagram post or Reel link."
    );
  }

  if (/[\u0000-\u001F\u007F]/.test(trimmed)) {
    return invalidResult("MALFORMED_URL", "The URL contains invalid control characters.");
  }

  let candidate = trimmed;
  const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(candidate);
  if (!hasScheme) {
    // Allow scheme-less paste only when the host starts with an allowlisted Instagram domain
    const hostPrefix = candidate.split("/")[0]?.split("?")[0]?.toLowerCase() ?? "";
    if (!ALLOWED_INSTAGRAM_HOSTS.has(hostPrefix)) {
      return invalidResult(
        "UNSUPPORTED_DOMAIN",
        "Please enter a valid Instagram link (e.g., https://www.instagram.com/reel/...)."
      );
    }
    candidate = `https://${candidate}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return invalidResult(
      "MALFORMED_URL",
      "That does not look like a valid URL. Check the link and try again."
    );
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return invalidResult(
      "INVALID_PROTOCOL",
      "Only standard web links (https://) are permitted."
    );
  }

  if (parsed.username || parsed.password) {
    return invalidResult(
      "INVALID_CREDENTIALS",
      "Links containing embedded credentials are not allowed."
    );
  }

  if (parsed.port !== "") {
    return invalidResult(
      "UNSUPPORTED_PORT",
      "Instagram links with custom ports are not allowed."
    );
  }

  const hostname = parsed.hostname.toLowerCase();
  if (!ALLOWED_INSTAGRAM_HOSTS.has(hostname)) {
    return invalidResult(
      "UNSUPPORTED_DOMAIN",
      "Only official Instagram links (instagram.com or instagr.am) are supported."
    );
  }

  const segments = parsed.pathname
    .split("/")
    .map((segment) => segment.trim())
    .filter(Boolean);

  if (segments.length === 0) {
    return invalidResult(
      "UNRECOGNIZED_PATH",
      "Please paste a link to a specific Instagram post, Reel, or video — not the homepage."
    );
  }

  const first = segments[0] ?? "";
  const second = segments[1] ?? "";
  const third = segments[2] ?? "";

  // Canonical /{p|reel|reels|tv}/{shortcode}
  if ((first === "p" || first === "reel" || first === "reels" || first === "tv") && second) {
    if (!SHORTCODE_REGEX.test(second)) {
      return invalidResult(
        "MALFORMED_URL",
        "The Instagram media code in this link appears incomplete or invalid."
      );
    }

    const kind: InstagramUrlKind =
      first === "p" ? "post" : first === "tv" ? "tv" : "reel";
    const canonicalSegment = kind === "post" ? "p" : kind === "tv" ? "tv" : "reel";

    return {
      isValid: true,
      supportedForLookup: true,
      code: "VALID",
      message: "Valid Instagram media link.",
      normalizedUrl: `https://www.instagram.com/${canonicalSegment}/${second}/`,
      kind,
      shortcode: second,
      username: null,
    };
  }

  // User-scoped /{username}/{p|reel|reels|tv}/{shortcode}
  if (
    USERNAME_REGEX.test(first) &&
    !RESERVED_TOP_LEVEL_SEGMENTS.has(first.toLowerCase()) &&
    (second === "p" || second === "reel" || second === "reels" || second === "tv") &&
    third
  ) {
    if (!SHORTCODE_REGEX.test(third)) {
      return invalidResult(
        "MALFORMED_URL",
        "The Instagram media code in this link appears incomplete or invalid."
      );
    }

    const kind: InstagramUrlKind =
      second === "p" ? "post" : second === "tv" ? "tv" : "reel";
    const canonicalSegment = kind === "post" ? "p" : kind === "tv" ? "tv" : "reel";

    return {
      isValid: true,
      supportedForLookup: true,
      code: "VALID",
      message: "Valid Instagram media link.",
      normalizedUrl: `https://www.instagram.com/${canonicalSegment}/${third}/`,
      kind,
      shortcode: third,
      username: first,
    };
  }

  // Stories: /stories/{username}/...
  if (first === "stories" && second && USERNAME_REGEX.test(second)) {
    return {
      isValid: true,
      supportedForLookup: false,
      code: "UNSUPPORTED_CONTENT_TYPE",
      message:
        "Instagram Stories are ephemeral and are not supported for direct downloading. Paste a public post or Reel link instead.",
      normalizedUrl: `https://www.instagram.com/stories/${second}/`,
      kind: "stories",
      shortcode: null,
      username: second,
    };
  }

  // Share links: /share/...
  if (first === "share") {
    return {
      isValid: true,
      supportedForLookup: false,
      code: "UNSUPPORTED_CONTENT_TYPE",
      message:
        "Short Instagram /share/ links require an unverified redirect. Please open the post or Reel and copy its direct /p/ or /reel/ link.",
      normalizedUrl: null,
      kind: "unknown",
      shortcode: null,
      username: null,
    };
  }

  // Profile links: /{username}
  if (
    segments.length === 1 &&
    USERNAME_REGEX.test(first) &&
    !RESERVED_TOP_LEVEL_SEGMENTS.has(first.toLowerCase())
  ) {
    return {
      isValid: true,
      supportedForLookup: false,
      code: "PROFILE_URL_NOT_MEDIA",
      message:
        "This looks like an Instagram profile link. Please paste a specific post (/p/) or Reel (/reel/) URL.",
      normalizedUrl: `https://www.instagram.com/${first}/`,
      kind: "profile",
      shortcode: null,
      username: first,
    };
  }

  return invalidResult(
    "UNRECOGNIZED_PATH",
    "This Instagram URL format is not supported. Use a post (/p/), Reel (/reel/), or video (/tv/) link."
  );
}
