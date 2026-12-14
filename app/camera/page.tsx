"use client";

import { useEffect, useRef, useState } from "react";
import { Viewfinder, type CaptureSource } from "./_components/viewfinder";
import { PhotoReview, type Shot } from "./_components/photo-review";

/**
 * Full-screen camera. The viewfinder and the review of the photo just
 * taken swap in place; the camera is switched off while reviewing.
 */
const Camera = () => {
  const [shot, setShot] = useState<Shot | null>(null);
  const [flashes, setFlashes] = useState(0);
  // Preview URLs handed to a Butler chat, which shows the photo from them.
  const handedOff = useRef(new Set<string>());

  const release = (url: string) => {
    if (!handedOff.current.has(url)) URL.revokeObjectURL(url);
  };

  const handleCapture = (blob: Blob, source: CaptureSource) => {
    setShot({ blob, url: URL.createObjectURL(blob) });
    if (source === "camera") setFlashes((n) => n + 1);
  };

  const retake = () => {
    if (shot) release(shot.url);
    setShot(null);
  };

  // Free the last preview when leaving the page.
  const shotRef = useRef(shot);
  useEffect(() => {
    shotRef.current = shot;
  }, [shot]);
  useEffect(
    () => () => {
      if (shotRef.current) {
        const url = shotRef.current.url;
        if (!handedOff.current.has(url)) URL.revokeObjectURL(url);
      }
    },
    [],
  );

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-black text-white">
      {shot ? (
        <PhotoReview
          shot={shot}
          onRetake={retake}
          onHandOff={(url) => handedOff.current.add(url)}
        />
      ) : (
        <Viewfinder onCapture={handleCapture} />
      )}

      {/* The shutter flash: a white frame that fades as the photo appears. */}
      {flashes > 0 && (
        <div
          key={flashes}
          aria-hidden
          className="animate-camera-flash pointer-events-none absolute inset-0 z-[70] bg-white"
        />
      )}
    </div>
  );
};

export default Camera;
