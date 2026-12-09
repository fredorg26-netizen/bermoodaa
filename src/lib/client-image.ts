// Browser-only helper: resize/compress a chosen image into a JPEG data URL.
export async function imageToDataUrl(file: File, max = 1280): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("فقط فایل تصویری قابل ارسال است.");
  if (file.size > 20 * 1024 * 1024) throw new Error("حجم تصویر بیش از حد مجاز است.");
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error("خواندن تصویر ممکن نشد."));
      i.src = url;
    });
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("پردازش تصویر ممکن نشد.");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.82);
  } finally {
    URL.revokeObjectURL(url);
  }
}
