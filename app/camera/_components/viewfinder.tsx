"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Camera,
  CameraOff,
  Grid3x3,
  ImageUp,
  SwitchCamera,
  Timer,
  TimerOff,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { captureVisibleFrame } from "@/lib/camera/capture";
import { compressImage } from "@/lib/chat/compress-image";
import {
  useCameraStream,
  type CameraProblem,
  type FacingMode,
} from "@/hooks/use-camera-stream";
import { GallerySheet } from "@/components/Custom-UI/Gallery/GallerySheet";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const TIMERS = [0, 3, 10] as const;
type TimerSeconds = (typeof TIMERS)[number];

// Photos picked from the device are re-encoded like camera shots, so the
// gallery and Butler only ever deal with JPEGs of a sensible size.
const PICKED_MAX_DIMENSION = 2048;

const PROBLEMS: Record<CameraProblem, { title: string; body: string }> = {
  denied: {
    title: "Camera access is off",
    body: "Allow camera access for Drape in your browser’s site settings, then try again.",
  },
  missing: {
    title: "No camera found",
    body: "We couldn’t find a camera on this device. You can still choose a photo.",
  },
  busy: {
    title: "Your camera is busy",
    body: "Another app is using it. Close that app, then try again.",
  },
  insecure: {
    title: "The camera needs a secure connection",
    body: "Open Drape over https to use the camera. You can still choose a photo.",
  },
  unknown: {
    title: "Couldn’t start the camera",
    body: "Something went wrong on our side of the lens. Try again.",
  },
};

export type CaptureSource = "camera" | "upload";

function ToolButton({
  label,
  pressed,
  onClick,
  children,
}: {
  label: string;
  pressed?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "inline-flex h-9 min-w-9 items-center justify-center gap-1 rounded-full px-2.5 text-xs font-semibold tabular-nums transition-[background-color,color,transform,scale] duration-150 ease-out active:scale-90 [&_svg]:size-[18px]",
        pressed
          ? "bg-white text-black"
          : "text-white hover:bg-white/15",
      )}
    >
      {children}
    </button>
  );
}

/**
 * The live camera: framing tools at the top, and the gallery, shutter and
 * camera switch along the bottom.
 */
export function Viewfinder({
  onCapture,
}: {
  onCapture: (photo: Blob, source: CaptureSource) => void;
}) {
  const [facingMode, setFacingMode] = useState<FacingMode>("user");
  const [attempt, setAttempt] = useState(0);
  const { videoRef, status, problem, canSwitch } = useCameraStream(facingMode, attempt);
  const [grid, setGrid] = useState(false);
  const [timer, setTimer] = useState<TimerSeconds>(0);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [switchTurns, setSwitchTurns] = useState(0);
  const countdownRef = useRef<number | undefined>(undefined);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const mirrored = facingMode === "user";
  const ready = status === "ready";

  useEffect(() => () => window.clearInterval(countdownRef.current), []);

  const capture = async () => {
    const video = videoRef.current;
    if (!video) return;
    try {
      onCapture(await captureVisibleFrame(video, { mirrored }), "camera");
    } catch (error) {
      console.error("Capture failed:", error);
      toast.error("Couldn’t take that photo. Try again.");
    }
  };

  const cancelCountdown = () => {
    window.clearInterval(countdownRef.current);
    setCountdown(null);
  };

  const pressShutter = () => {
    // Before, the shutter worked before the camera had a picture and
    // saved an empty image.
    if (!ready) return;
    if (countdown !== null) {
      cancelCountdown();
      return;
    }
    if (timer === 0) {
      void capture();
      return;
    }

    let remaining: number = timer;
    setCountdown(remaining);
    countdownRef.current = window.setInterval(() => {
      remaining -= 1;
      if (remaining > 0) {
        setCountdown(remaining);
        return;
      }
      window.clearInterval(countdownRef.current);
      setCountdown(null);
      void capture();
    }, 1000);
  };

  const pickPhoto = async (file: File | undefined) => {
    if (!file) return;
    try {
      onCapture(await compressImage(file, PICKED_MAX_DIMENSION, 0.9), "upload");
    } catch {
      toast.error("Couldn’t read that image. Try a JPG, PNG or WebP.");
    }
  };

  const nextTimer = () =>
    setTimer(TIMERS[(TIMERS.indexOf(timer) + 1) % TIMERS.length]);

  return (
    <div className="absolute inset-0">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        aria-label="Camera preview"
        className={cn(
          "absolute inset-0 size-full object-cover transition-[filter,opacity] duration-300 ease-out",
          mirrored && "-scale-x-100",
          // While a camera switch settles, the last frame blurs instead of
          // freezing.
          status === "starting" && "opacity-70 blur-lg",
          status === "error" && "opacity-0",
        )}
      />

      {status === "starting" && (
        <div
          aria-live="polite"
          className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 text-sm text-white/70 opacity-0 animate-[fade-in_300ms_ease-out_400ms_forwards]"
        >
          <Camera className="animate-pulse-soft size-7" />
          Starting camera
        </div>
      )}

      {grid && ready && (
        <div aria-hidden className="pointer-events-none absolute inset-0 animate-[fade-in_200ms_ease-out]">
          <div className="absolute inset-y-0 left-1/3 w-px bg-white/35" />
          <div className="absolute inset-y-0 left-2/3 w-px bg-white/35" />
          <div className="absolute inset-x-0 top-1/3 h-px bg-white/35" />
          <div className="absolute inset-x-0 top-2/3 h-px bg-white/35" />
        </div>
      )}

      <AnimatePresence>
        {countdown !== null && (
          <motion.span
            key={countdown}
            aria-live="assertive"
            initial={{ opacity: 0, scale: 1.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.7 }}
            transition={{ duration: 0.35, ease: EASE_OUT }}
            className="pointer-events-none absolute inset-0 m-auto flex size-48 items-center justify-center font-display text-[120px] leading-none font-semibold tracking-tight text-white tabular-nums [text-shadow:0_2px_24px_rgb(0_0_0/0.45)]"
          >
            {countdown}
          </motion.span>
        )}
      </AnimatePresence>

      {problem && (
        <div className="animate-rise-in absolute inset-0 z-10 flex flex-col items-center justify-center gap-5 px-6 text-center text-white">
          <CameraOff className="size-10 text-white/50" />
          <div className="flex max-w-sm flex-col gap-2">
            <p className="text-2xl font-semibold tracking-tight">{PROBLEMS[problem].title}</p>
            <p className="text-white/70">{PROBLEMS[problem].body}</p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {problem !== "missing" && problem !== "insecure" && (
              <button
                type="button"
                onClick={() => setAttempt((n) => n + 1)}
                className="h-11 rounded-full bg-white px-5 text-sm font-medium text-black transition-transform duration-150 ease-out active:scale-[0.97]"
              >
                Try again
              </button>
            )}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-11 rounded-full px-5 text-sm font-medium text-white ring-1 ring-white/30 transition-[background-color,transform,scale] duration-150 ease-out hover:bg-white/10 active:scale-[0.97]"
            >
              Choose a photo
            </button>
          </div>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          void pickPhoto(event.target.files?.[0]);
          event.target.value = "";
        }}
      />

      {/* Framing tools, centred in the navbar's row. */}
      {!problem && (
        <div className="absolute top-3.5 left-1/2 z-[55] flex -translate-x-1/2 items-center gap-0.5 rounded-full bg-black/45 p-0.5">
          <ToolButton label="Grid" pressed={grid} onClick={() => setGrid((on) => !on)}>
            <Grid3x3 />
          </ToolButton>
          <ToolButton
            label={timer ? `Timer, ${timer} seconds` : "Timer off"}
            pressed={timer > 0}
            onClick={nextTimer}
          >
            {timer ? <Timer /> : <TimerOff />}
            {timer > 0 && <span>{timer}s</span>}
          </ToolButton>
          <ToolButton label="Choose a photo" onClick={() => fileInputRef.current?.click()}>
            <ImageUp />
          </ToolButton>
        </div>
      )}

      <div className="absolute inset-x-0 bottom-0 z-20 flex items-center justify-center gap-14 px-6 pt-6 pb-[max(2rem,env(safe-area-inset-bottom))] text-white sm:gap-20">
        <GallerySheet />

        <button
          type="button"
          onClick={pressShutter}
          disabled={!ready}
          aria-label={countdown !== null ? "Cancel timer" : "Take photo"}
          className="group flex size-20 items-center justify-center rounded-full border-4 border-white transition-[transform,scale,opacity] duration-150 ease-out active:scale-95 disabled:opacity-40"
        >
          {/* A white disc that, during a countdown, becomes a red stop square. */}
          <span
            className={cn(
              "size-[60px] transition-[transform,border-radius,background-color] duration-200 ease-out",
              countdown !== null
                ? "scale-50 rounded-[22%] bg-red-500"
                : "rounded-full bg-white group-active:scale-90",
            )}
          />
        </button>

        {canSwitch ? (
          <button
            type="button"
            aria-label="Switch camera"
            disabled={countdown !== null}
            onClick={() => {
              setFacingMode((mode) => (mode === "user" ? "environment" : "user"));
              setSwitchTurns((turns) => turns + 1);
            }}
            className="flex size-12 items-center justify-center rounded-full bg-black/45 transition-[transform,scale,opacity] duration-150 ease-out active:scale-95 disabled:opacity-40"
          >
            <motion.span
              animate={{ rotate: switchTurns * 180 }}
              transition={{ type: "spring", duration: 0.55, bounce: 0.2 }}
              className="flex"
            >
              <SwitchCamera className="size-6" />
            </motion.span>
          </button>
        ) : (
          // Keeps the shutter centred when there's only one camera.
          <span aria-hidden className="size-12" />
        )}
      </div>
    </div>
  );
}
