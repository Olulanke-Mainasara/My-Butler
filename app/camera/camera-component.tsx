"use client";

import React from "react";
import { CameraOff, SwitchCamera } from "lucide-react";
import GalleryDrawerTrigger from "@/components/Custom-UI/Buttons/GalleryDrawerTrigger";

const CameraComponent = ({
  handleCapture,
  setDeleting,
}: {
  handleCapture: (image: string) => void;
  setDeleting: React.Dispatch<React.SetStateAction<boolean>>;
}) => {
  const videoRef = React.useRef<HTMLVideoElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const [cameraMode, setCameraMode] = React.useState("user");
  // Set when the browser won't give us the camera (permission denied, no
  // camera, or it's in use elsewhere). Retrying bumps `attempt`.
  const [cameraError, setCameraError] = React.useState<string | null>(null);
  const [attempt, setAttempt] = React.useState(0);

  const toggleCamera = () => {
    if (cameraMode === "environment") {
      setCameraMode("user");
    } else {
      setCameraMode("environment");
    }
  };

  React.useEffect(() => {
    const video = videoRef.current;

    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 1920 },
            height: { ideal: 1080 },
            facingMode: cameraMode,
          },
        });
        if (video) {
          video.srcObject = stream;
        }
        setCameraError(null);
      } catch (error) {
        console.error("Error accessing the camera:", error);
        const name = error instanceof DOMException ? error.name : "";
        setCameraError(
          name === "NotAllowedError"
            ? "Camera access is turned off. Allow it in your browser's site settings, then try again."
            : name === "NotFoundError" || name === "OverconstrainedError"
              ? "We couldn't find a camera on this device."
              : name === "NotReadableError"
                ? "Your camera is being used by another app. Close it, then try again."
                : "We couldn't start your camera. Try again.",
        );
      }
    };

    startCamera();

    return () => {
      if (video && video.srcObject instanceof MediaStream) {
        const tracks = video.srcObject.getTracks();
        tracks.forEach((track) => track.stop());
      }
    };
  }, [cameraMode, attempt]);

  const capturePhoto = () => {
    const canvas = canvasRef.current;
    const video = videoRef.current;

    if (canvas && video) {
      const context = canvas.getContext("2d");

      // Set canvas size to video size
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      if (cameraMode === "user") {
        // Flip the image horizontally (mirror effect)
        context?.translate(canvas.width, 0);
        context?.scale(-1, 1);
      }

      // Draw the video frame onto the canvas
      context?.drawImage(video, 0, 0, canvas.width, canvas.height);

      // JPEG at high quality: a fraction of a PNG's size, so saving is quick.
      const imageDataURL = canvas.toDataURL("image/jpeg", 0.92);
      handleCapture(imageDataURL);

      // Stop the video stream
      if (video.srcObject instanceof MediaStream) {
        const tracks = video.srcObject.getTracks();
        tracks.forEach((track) => track.stop());
      }
    }
  };

  return (
    <div>
      <div id="cameraContainer" className="relative bg-black">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`w-full h-dvh object-cover ${
            cameraMode !== "environment" ? "scale-x-[-1]" : ""
          }`}
        ></video>

        {cameraError && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 px-6 text-center text-white animate-rise-in">
            <CameraOff className="size-10 text-neutral-400" />
            <p className="max-w-sm text-lg">{cameraError}</p>
            <button
              type="button"
              onClick={() => setAttempt((n) => n + 1)}
              className="h-11 rounded-full bg-white px-5 text-sm font-medium text-black transition-transform active:scale-95"
            >
              Try again
            </button>
          </div>
        )}

        <div className="absolute bottom-0 w-full p-6 pb-8 z-20 flex items-center justify-center gap-16 text-white">
          <GalleryDrawerTrigger setDeleting={setDeleting} />
          {/* Shutter: a white disc inside a ring, pressed in on tap. */}
          <button
            type="button"
            onClick={capturePhoto}
            disabled={!!cameraError}
            aria-label="Take photo"
            className="group flex size-20 items-center justify-center rounded-full border-4 border-white/90 transition-transform duration-150 ease-out active:scale-90 disabled:opacity-40"
          >
            <span className="size-15 rounded-full bg-white transition-transform duration-150 ease-out group-hover:scale-95" />
          </button>
          <button
            type="button"
            aria-label="Switch camera"
            className="transition-transform duration-300 ease-out active:rotate-180 2xl:invisible"
            onClick={() => toggleCamera()}
          >
            <SwitchCamera size={30} />
          </button>
        </div>

        <canvas ref={canvasRef} className="hidden"></canvas>
      </div>
    </div>
  );
};

export default CameraComponent;
