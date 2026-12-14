/**
 * Takes the frame the person sees. The viewfinder fills the screen with
 * `object-fit: cover`, which crops the camera's frame; drawing the whole
 * frame saved a wider (or taller) photo than the one they lined up. This
 * crops the same centred region, at the camera's full resolution, and
 * mirrors it when the preview is mirrored.
 */
export function captureVisibleFrame(
  video: HTMLVideoElement,
  { mirrored, quality = 0.92 }: { mirrored: boolean; quality?: number },
): Promise<Blob> {
  const sourceWidth = video.videoWidth;
  const sourceHeight = video.videoHeight;
  const shownWidth = video.clientWidth || sourceWidth;
  const shownHeight = video.clientHeight || sourceHeight;

  if (!sourceWidth || !sourceHeight) {
    return Promise.reject(new Error("The camera hasn't started yet."));
  }

  const scale = Math.max(shownWidth / sourceWidth, shownHeight / sourceHeight);
  const cropWidth = Math.min(sourceWidth, shownWidth / scale);
  const cropHeight = Math.min(sourceHeight, shownHeight / scale);
  const cropX = (sourceWidth - cropWidth) / 2;
  const cropY = (sourceHeight - cropHeight) / 2;

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(cropWidth);
  canvas.height = Math.round(cropHeight);
  const context = canvas.getContext("2d");
  if (!context) return Promise.reject(new Error("Canvas is not available."));

  if (mirrored) {
    context.translate(canvas.width, 0);
    context.scale(-1, 1);
  }
  context.drawImage(
    video,
    cropX,
    cropY,
    cropWidth,
    cropHeight,
    0,
    0,
    canvas.width,
    canvas.height,
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Could not save the frame."))),
      "image/jpeg",
      quality,
    );
  });
}
