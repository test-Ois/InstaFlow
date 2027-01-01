import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import HomePage from "@/app/page";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import {
  GlassDangerButton,
  GlassIconButton,
  GlassPillButton,
  GlassPrimaryButton,
  GlassSecondaryButton,
} from "@/components/ui/glass-button";
import { ToastProvider } from "@/components/ui/toast";

describe("InstaFlow UI and Downloader interactions", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders all Liquid Glass button variants cleanly", () => {
    render(
      <div>
        <GlassPrimaryButton>Primary</GlassPrimaryButton>
        <GlassSecondaryButton>Secondary</GlassSecondaryButton>
        <GlassIconButton aria-label="Icon action">X</GlassIconButton>
        <GlassPillButton active>Pill</GlassPillButton>
        <GlassDangerButton>Danger</GlassDangerButton>
      </div>
    );

    expect(screen.getByRole("button", { name: "Primary" })).toHaveClass("liquid-glass-primary");
    expect(screen.getByRole("button", { name: "Secondary" })).toHaveClass(
      "liquid-glass-secondary"
    );
    expect(screen.getByRole("button", { name: "Icon action" })).toHaveClass(
      "liquid-glass-secondary"
    );
    expect(screen.getByRole("button", { name: "Pill" })).toHaveClass("rounded-full");
    expect(screen.getByRole("button", { name: "Danger" })).toHaveClass("liquid-glass-danger");
  });

  it("renders a minimal homepage without FAQ, filler sections, or account links", () => {
    render(
      <ToastProvider>
        <Navbar />
        <HomePage />
        <Footer />
      </ToastProvider>
    );

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Instagram downloader"
    );
    expect(screen.getByPlaceholderText("https://www.instagram.com/reel/...")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Check link/i })).toBeInTheDocument();
    expect(screen.queryByText(/Frequently Asked Questions/i)).toBeNull();
    expect(screen.queryByText(/Why InstaFlow/i)).toBeNull();
    expect(screen.queryByText(/How It Works/i)).toBeNull();
    expect(
      screen.getByText(/not affiliated with Instagram or Meta/i)
    ).toBeInTheDocument();

    expect(screen.queryByRole("link", { name: /login|sign in|register|dashboard/i })).toBeNull();
  });

  it("validates invalid URLs, handles paste & clear, and displays authorized/unsupported API states", async () => {
    const readTextMock = vi
      .fn()
      .mockResolvedValue("https://www.instagram.com/reel/C8Sample123/");
    Object.defineProperty(navigator, "clipboard", {
      value: { readText: readTextMock },
      configurable: true,
    });

    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          ok: true,
          data: {
            platform: "instagram",
            providerName: "official-policy-guard",
            normalizedUrl: "https://www.instagram.com/reel/C8Sample123/",
            shortcode: "C8Sample123",
            urlKind: "reel",
            mediaType: "unknown",
            availability: "unsupported",
            reasonCode: "NO_AUTHORIZED_PROVIDER_CONFIGURED",
            message:
              "Direct download is unavailable because no authorized provider is configured.",
            options: [],
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    render(
      <ToastProvider>
        <HomePage />
      </ToastProvider>
    );

    const input = screen.getByPlaceholderText("https://www.instagram.com/reel/...");
    const submitBtn = screen.getByRole("button", { name: /Check link/i });

    fireEvent.change(input, { target: { value: "https://youtube.com/watch?v=123" } });
    fireEvent.click(submitBtn);

    expect(await screen.findByText(/Invalid Instagram URL/i)).toBeInTheDocument();

    const clearBtn = screen.getByRole("button", { name: /Clear link/i });
    fireEvent.click(clearBtn);
    expect(input).toHaveValue("");

    const pasteBtn = screen.getByRole("button", { name: /Paste from clipboard/i });
    fireEvent.click(pasteBtn);
    await waitFor(() => {
      expect(input).toHaveValue("https://www.instagram.com/reel/C8Sample123/");
    });

    fireEvent.click(submitBtn);
    expect(await screen.findByText(/Download not available/i)).toBeInTheDocument();
  });

  it("displays authorized preview & download options and runs download flow cleanly", async () => {
    const createObjectUrlMock = vi.fn(() => "blob:mock-media");
    const revokeObjectUrlMock = vi.fn();
    Object.defineProperty(URL, "createObjectURL", {
      value: createObjectUrlMock,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      value: revokeObjectUrlMock,
      configurable: true,
      writable: true,
    });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);

    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            ok: true,
            data: {
              platform: "instagram",
              providerName: "Instagram Graph API",
              normalizedUrl: "https://www.instagram.com/reel/C8Sample123/",
              shortcode: "C8Sample123",
              urlKind: "reel",
              mediaType: "reel",
              availability: "available",
              reasonCode: "AUTHORIZED_GRAPH_MEDIA",
              message: "Authorized media options retrieved successfully.",
              caption: "Ocean sunset timelapse",
              authorUsername: "instaflow",
              options: [
                {
                  id: "opt-1",
                  label: "Instagram Reel (MP4)",
                  mediaType: "video",
                  contentType: "video/mp4",
                  filename: "instaflow_reel_C8Sample123_1.mp4",
                  downloadToken: "signed.token",
                },
              ],
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      )
      .mockResolvedValueOnce(
        new Response(new Uint8Array([1, 2, 3, 4]), {
          status: 200,
          headers: {
            "Content-Type": "video/mp4",
            "Content-Length": "4",
          },
        })
      );
    vi.stubGlobal("fetch", fetchMock);

    render(
      <ToastProvider>
        <HomePage />
      </ToastProvider>
    );

    const input = screen.getByPlaceholderText("https://www.instagram.com/reel/...");
    fireEvent.change(input, {
      target: { value: "https://www.instagram.com/reel/C8Sample123/" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Check link/i }));

    expect(await screen.findByText("Ocean sunset timelapse")).toBeInTheDocument();
    expect(screen.getByText("Instagram Reel (MP4)")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^Download$/i }));

    expect(
      await screen.findByText(/Download completed for instaflow_reel_C8Sample123_1.mp4/i)
    ).toBeInTheDocument();
  });
});
