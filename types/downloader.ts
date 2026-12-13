export type DownloaderInterfaceState =
  | "idle"
  | "invalid_url"
  | "validating"
  | "processing"
  | "success"
  | "unsupported"
  | "expired"
  | "error"
  | "downloading"
  | "completed";

export type InstagramUrlKind = "post" | "reel" | "tv" | "stories" | "profile" | "unknown";

export type InstagramMediaType = "video" | "reel" | "image" | "carousel" | "embed" | "unknown";

export type MediaAvailabilityStatus =
  | "available"
  | "unsupported"
  | "unavailable"
  | "expired"
  | "error";

export interface DownloadOption {
  /** Unique identifier within the resolved media response */
  id: string;
  /** Human-readable label derived strictly from verified provider metadata */
  label: string;
  /** Media item type */
  mediaType: "video" | "image";
  /** Verified MIME content type */
  contentType: string;
  /** Safe download filename */
  filename: string;
  /** Signed short-lived server download token (never exposes raw arbitrary URL proxy) */
  downloadToken: string;
  /** Optional known byte size from provider */
  fileSizeBytes?: number;
  /** Optional resolution label ONLY when explicitly provided by upstream metadata */
  resolution?: string;
  /** Optional safe thumbnail URL for individual carousel items */
  thumbnailUrl?: string;
  /** Optional expiration timestamp ISO string */
  expiresAt?: string;
}

export interface MediaResolutionData {
  platform: "instagram";
  providerName: string;
  normalizedUrl: string;
  shortcode: string | null;
  urlKind: InstagramUrlKind;
  mediaType: InstagramMediaType;
  availability: MediaAvailabilityStatus;
  reasonCode: string;
  message: string;
  /** Preview image/thumbnail URL only when genuinely returned by an authorized provider */
  previewUrl?: string;
  /** Caption or title text when available */
  caption?: string;
  /** Author handle when available */
  authorUsername?: string;
  /** Published timestamp ISO when available */
  timestamp?: string;
  /** Actual downloadable options (only populated when authorized media URLs exist) */
  options: DownloadOption[];
  /** Official embed attribution metadata when oEmbed Read is configured (never treated as download) */
  embedInfo?: {
    providerName: string;
    width?: number;
    type: string;
  };
  /** Optional guidance for self-hosting / official provider setup */
  limitationDetail?: string;
}

export interface ResolveApiResponse {
  ok: boolean;
  data?: MediaResolutionData;
  error?: {
    code: string;
    message: string;
  };
}

export interface DownloadProgressState {
  optionId: string | null;
  filename: string | null;
  loadedBytes: number;
  totalBytes: number | null;
  percent: number | null;
}
