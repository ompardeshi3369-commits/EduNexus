/**
 * Compresses and resizes an uploaded user photo using HTML5 Canvas.
 * Outputs a compact, high-quality WebP or JPEG data URL suitable for storage.
 */
export function compressImage(file: File, maxDim = 320, quality = 0.85): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("Please select an image file (PNG, JPG, WebP, etc.)."));
      return;
    }

    // Guard max file size before reading (10MB limit)
    if (file.size > 10 * 1024 * 1024) {
      reject(new Error("Please choose an image under 10 MB."));
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxDim) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          }
        } else {
          if (height > maxDim) {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(e.target?.result as string);
          return;
        }

        // Draw smoothly
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, width, height);

        try {
          const webpData = canvas.toDataURL("image/webp", quality);
          // Fallback if browser doesn't support WebP export
          if (webpData.startsWith("data:image/webp")) {
            resolve(webpData);
          } else {
            resolve(canvas.toDataURL("image/jpeg", quality));
          }
        } catch {
          resolve(canvas.toDataURL("image/jpeg", quality));
        }
      };

      img.onerror = () => reject(new Error("Failed to load the selected image."));
      img.src = e.target?.result as string;
    };

    reader.onerror = () => reject(new Error("Failed to read the image file."));
    reader.readAsDataURL(file);
  });
}
