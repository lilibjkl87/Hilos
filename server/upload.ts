import fs from "fs";
import path from "path";
import { randomBytes } from "crypto";

const MAX_BYTES = 2 * 1024 * 1024;
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export function isImageUrl(value: string): boolean {
  if (value.startsWith("/uploads/")) return true;
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export async function storeProductImage(input: {
  base64: string;
  mimeType: string;
  fileName?: string;
}): Promise<string> {
  const mime = input.mimeType.toLowerCase();
  if (!ALLOWED.has(mime)) {
    throw Object.assign(new Error("Formato no permitido (usa JPG, PNG, WebP o GIF)"), {
      status: 400,
    });
  }

  const buf = Buffer.from(input.base64, "base64");
  if (buf.length > MAX_BYTES) {
    throw Object.assign(new Error("Imagen demasiado grande (máx. 2 MB)"), { status: 400 });
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (cloudName && apiKey && apiSecret) {
    const { v2: cloudinary } = await import("cloudinary");
    cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret });
    const dataUri = `data:${mime};base64,${input.base64}`;
    const result = await cloudinary.uploader.upload(dataUri, {
      folder: "hilo-connect/products",
      resource_type: "image",
    });
    return result.secure_url;
  }

  const ext = mime.split("/")[1]?.replace("jpeg", "jpg") ?? "jpg";
  const safeName =
    (input.fileName ?? "img")
      .replace(/[^a-zA-Z0-9.-]/g, "")
      .slice(0, 40) || "img";
  const file = `${Date.now()}-${randomBytes(4).toString("hex")}-${safeName}.${ext}`;
  const dir = path.join(process.cwd(), "public", "uploads");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, file), buf);
  return `/uploads/${file}`;
}
