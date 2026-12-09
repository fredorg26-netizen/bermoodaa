import { sql } from "drizzle-orm";
import { supportMessages } from "@/db/schema";

export const convoId = (userId: number) => `u-${userId}`;
export function userIdFromConvo(id: string) {
  const m = /^u-(\d+)$/.exec(id);
  return m ? Number(m[1]) : null;
}

// Columns safe to send to the browser (never includes the raw image bytes).
export const publicColumns = {
  id: supportMessages.id,
  conversationId: supportMessages.conversationId,
  sender: supportMessages.sender,
  name: supportMessages.name,
  body: supportMessages.body,
  read: supportMessages.read,
  createdAt: supportMessages.createdAt,
  hasImage: sql<boolean>`(${supportMessages.imageMime} <> '')`,
};

const MAX_IMAGE_CHARS = 4_000_000; // ≈ 3 MB of binary data
const MAGIC: Record<string, (b: Buffer) => boolean> = {
  "image/jpeg": (b) => b[0] === 0xff && b[1] === 0xd8,
  "image/png": (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47,
  "image/gif": (b) => b.subarray(0, 3).toString("ascii") === "GIF",
  "image/webp": (b) => b.subarray(0, 4).toString("ascii") === "RIFF" && b.subarray(8, 12).toString("ascii") === "WEBP",
};

export type ParsedImage = { ok: true; mime: string; data: string } | { ok: false; error: string };

export function parseImage(value: unknown): ParsedImage {
  const m = /^data:(image\/(?:jpeg|png|gif|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(value ?? ""));
  if (!m) return { ok: false, error: "فرمت تصویر معتبر نیست (فقط JPG، PNG، GIF و WEBP)." };
  if (m[2].length > MAX_IMAGE_CHARS) return { ok: false, error: "حجم تصویر زیاد است (حداکثر ۳ مگابایت)." };
  const head = Buffer.from(m[2].slice(0, 24), "base64");
  if (!MAGIC[m[1]](head)) return { ok: false, error: "فایل ارسالی تصویر معتبر نیست." };
  return { ok: true, mime: m[1], data: m[2] };
}
