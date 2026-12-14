"use client";

import { useEffect, useRef, useState } from "react";

export type FacingMode = "user" | "environment";

export type CameraProblem =
  | "denied"
  | "missing"
  | "busy"
  | "insecure"
  | "unknown";

type CameraState = {
  /** Which request this state belongs to (facing mode + attempt). */
  key: string;
  status: "ready" | "error";
  problem: CameraProblem | null;
  canSwitch: boolean;
};

function classify(error: unknown): CameraProblem {
  if (typeof navigator !== "undefined" && !navigator.mediaDevices) {
    // Browsers only offer the camera on https (or localhost).
    return "insecure";
  }
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") return "denied";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "missing";
  if (name === "NotReadableError" || name === "AbortError") return "busy";
  return "unknown";
}

/**
 * Runs the device camera into a <video>. Restarts when the facing mode or
 * `attempt` changes, and always stops the camera it started: also when the
 * page is left, or the mode switched, before the camera finished starting.
 * (Before, a stream that arrived late was never stopped and the camera
 * light stayed on.)
 */
export function useCameraStream(facingMode: FacingMode, attempt: number) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const key = `${facingMode}:${attempt}`;
  const [state, setState] = useState<CameraState | null>(null);

  useEffect(() => {
    let cancelled = false;
    let stream: MediaStream | null = null;
    const video = videoRef.current;

    const start = async () => {
      try {
        const next = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            // "ideal", not "exact": a laptop with only a front camera still
            // gets a picture instead of an error.
            facingMode: { ideal: facingMode },
            width: { ideal: 1920 },
            height: { ideal: 1920 },
          },
        });

        if (cancelled) {
          next.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = next;

        if (video) {
          video.srcObject = next;
          await video.play().catch(() => {
            // Autoplay can refuse; the muted, inline video still shows frames.
          });
        }

        // Device labels and counts are only reliable once permission is in.
        const devices = await navigator.mediaDevices.enumerateDevices();
        if (cancelled) return;

        setState({
          key,
          status: "ready",
          problem: null,
          canSwitch:
            devices.filter((device) => device.kind === "videoinput").length > 1,
        });
      } catch (error) {
        if (cancelled) return;
        console.error("Camera could not start:", error);
        setState({ key, status: "error", problem: classify(error), canSwitch: false });
      }
    };

    void start();

    // The video keeps its last frame until the next stream replaces it, so
    // a camera switch blurs that frame (see the viewfinder) instead of
    // cutting to black.
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [facingMode, attempt, key]);

  // A state left over from the previous mode or attempt means the new
  // camera is still starting.
  const current = state?.key === key ? state : null;

  return {
    videoRef,
    status: current?.status ?? "starting",
    problem: current?.problem ?? null,
    // Keep the switch button through a restart, so it doesn't blink out.
    canSwitch: current ? current.canSwitch : (state?.canSwitch ?? false),
  };
}
