import type {
  InstagramMediaType,
  InstagramUrlKind,
  MediaAvailabilityStatus,
  MediaResolutionData,
} from "@/types/downloader";

export interface NormalizedInstagramTarget {
  normalizedUrl: string;
  shortcode: string;
  kind: InstagramUrlKind;
  username: string | null;
}

export interface ProviderResolvedItem {
  id: string;
  label: string;
  mediaType: "video" | "image";
  mediaUrl: string;
  contentType: string;
  fileSizeBytes?: number;
  resolution?: string;
  thumbnailUrl?: string;
}

export interface ProviderResolveOutput {
  handled: boolean;
  providerName: string;
  availability: MediaAvailabilityStatus;
  mediaType: InstagramMediaType;
  reasonCode: string;
  message: string;
  previewUrl?: string;
  caption?: string;
  authorUsername?: string;
  timestamp?: string;
  items: ProviderResolvedItem[];
  embedInfo?: {
    providerName: string;
    width?: number;
    type: string;
  };
  limitationDetail?: string;
}

export interface ProviderContext {
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
}

export interface MediaProvider {
  readonly name: string;
  isConfigured(): boolean;
  resolve(
    target: NormalizedInstagramTarget,
    context?: ProviderContext
  ): Promise<ProviderResolveOutput>;
}

export type MediaResolutionBuilderInput = {
  target: NormalizedInstagramTarget;
  output: ProviderResolveOutput;
};

export type MediaResolutionResult = MediaResolutionData;
