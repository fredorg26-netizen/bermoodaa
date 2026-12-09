// Browser-only helper: decode any phone-gallery image (JPEG/PNG/WEBP/HEIC...),
// fix its orientation, resize it and return a compact JPEG data URL.
const EXT = /\.(jpe?g|png|gif|webp|bmp|avif|heic|heif)$/i;
const HEIC = /heic|heif/i;
const MAX_CHARS = 3_500_000; // keep well under the server's 4M-char limit

type Decoded = { source: CanvasImageSource; width: number; height: number; close: () => void };

async function decode(blob: Blob): Promise<Decoded> {
  if (typeof createImageBitmap === "function") {
    try {
      const bmp = await createImageBitmap(blob, { imageOrientation: "from-image" } as ImageBitmapOptions);
      return { source: bmp, width: bmp.width, height: bmp.height, close: () => bmp.close() };
    } catch { /* fall through to <img> */ }
  }
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error("decode"));
      i.src = url;
    });
    return { source: img, width: img.naturalWidth || img.width, height: img.naturalHeight || img.height, close: () => {} };
  } finally {
    URL.revokeObjectURL(url);
  }
}

function encode(d: Decoded, max: number, quality: number) {
  const scale = Math.min(1, max / Math.max(d.width, d.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(d.width * scale));
  canvas.height = Math.max(1, Math.round(d.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("پردازش تصویر ممکن نشد.");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(d.source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", quality);
}

export async function imageToDataUrl(file: File): Promise<string> {
  const name = file.name || "";
  const isHeic = HEIC.test(file.type) || /\.(heic|heif)$/i.test(name);
  // Some phones give an empty MIME type, so only reject files that clearly are not images.
  if (file.type && !file.type.startsWith("image/") && !EXT.test(name)) throw new Error("فقط فایل تصویری قابل ارسال است.");
  if (file.size > 80 * 1024 * 1024) throw new Error("حجم تصویر بیش از حد مجاز است.");

  let decoded: Decoded | null = null;
  try {
    decoded = await decode(file);
  } catch {
    if (isHeic) {
      try {
        const { default: heic2any } = await import("heic2any");
        const out = await heic2any({ blob: file, toType: "image/jpeg", quality: 0.85 });
        decoded = await decode(Array.isArray(out) ? out[0] : out);
      } catch { /* handled below */ }
    }
  }
  if (!decoded) throw new Error(isHeic ? "این عکس با فرمت HEIC قابل خواندن نبود؛ لطفاً آن را به‌صورت JPG ذخیره کنید یا از آن اسکرین‌شات بگیرید." : "خواندن این تصویر ممکن نشد؛ لطفاً عکس دیگری انتخاب کنید.");

  try {
    for (const [max, q] of [[1280, 0.82], [1024, 0.75], [800, 0.7], [600, 0.65]] as const) {
      const url = encode(decoded, max, q);
      if (url.length <= MAX_CHARS) return url;
    }
    throw new Error("حجم تصویر زیاد است؛ لطفاً تصویر کوچک‌تری انتخاب کنید.");
  } finally {
    decoded.close();
  }
}
