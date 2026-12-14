/**
 * Shrinks a photo to fit within `maxDimension` px and re-encodes it as JPEG,
 * in the browser. A phone photo goes from several MB to a couple of hundred
 * KB, which uploads quickly and costs the model far fewer tokens to read.
 *
 * JPEG has no transparency, so transparent areas are filled white rather
 * than turning black. Throws if the browser can't decode the file.
 */
export async function compressImage(
  file: Blob,
  maxDimension: number,
  quality = 0.85,
): Promise<Blob> {
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
  });

  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    throw new Error("Canvas is not available.");
  }

  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("Could not encode the image.")),
      "image/jpeg",
      quality,
    );
  });
}
