import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { z } from "zod";
import { signAwsRequest } from "../../lib/awsSigV4";
import { env } from "../../lib/env";
import { HttpError } from "../../lib/errors";

export const UploadImageSchema = z.object({
  dataUrl: z.string().min(1, "Image data is required."),
  filename: z.string().trim().max(120).optional()
});

const DATA_URL_RE = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/i;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const EXT_MAP: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp"
};

export const UPLOADS_DIR = path.resolve(process.cwd(), "uploads");

function isS3Configured(): boolean {
  return Boolean(
    env.S3_BUCKET &&
      env.S3_REGION &&
      env.AWS_ACCESS_KEY_ID &&
      env.AWS_SECRET_ACCESS_KEY
  );
}

export function getCloudinarySignature() {
  if (env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET) {
    const timestamp = Math.floor(Date.now() / 1000);
    const folder = "martin-cortis/products";
    const toSign = `folder=${folder}&timestamp=${timestamp}${env.CLOUDINARY_API_SECRET}`;
    const signature = crypto.createHash("sha1").update(toSign).digest("hex");

    return {
      mode: "cloudinary" as const,
      cloudName: env.CLOUDINARY_CLOUD_NAME,
      apiKey: env.CLOUDINARY_API_KEY,
      timestamp,
      folder,
      signature
    };
  }

  if (isS3Configured()) {
    return {
      mode: "s3" as const,
      bucket: env.S3_BUCKET,
      region: env.S3_REGION,
      uploadEndpoint: "/api/admin/uploads"
    };
  }

  return {
    mode: "local" as const,
    uploadEndpoint: "/api/admin/uploads"
  };
}

export async function uploadProductImage(dataUrl: string): Promise<{ url: string }> {
  const match = DATA_URL_RE.exec(dataUrl.trim());
  if (!match) {
    throw new HttpError(400, "Only JPG, PNG, or WEBP base64 images are supported.");
  }

  const mime = match[1].toLowerCase();
  const base64 = match[2];
  const buffer = Buffer.from(base64, "base64");
  if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) {
    throw new HttpError(400, "Image must be between 1 byte and 5 MB.");
  }

  if (env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET) {
    const sig = getCloudinarySignature();
    if (sig.mode === "cloudinary") {
      const form = new FormData();
      form.append("file", dataUrl);
      form.append("api_key", sig.apiKey);
      form.append("timestamp", String(sig.timestamp));
      form.append("folder", sig.folder);
      form.append("signature", sig.signature);

      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`,
        { method: "POST", body: form }
      );
      if (!response.ok) {
        throw new HttpError(502, "Cloudinary image upload failed.");
      }
      const data = (await response.json()) as { secure_url: string };
      return { url: data.secure_url };
    }
  }

  const ext = EXT_MAP[mime] || "jpg";
  const fileName = `${crypto.randomUUID()}.${ext}`;

  if (isS3Configured()) {
    const key = `products/${fileName}`;
    const objectUrl = `https://${env.S3_BUCKET}.s3.${env.S3_REGION}.amazonaws.com/${key}`;
    const headers = signAwsRequest({
      method: "PUT",
      url: objectUrl,
      service: "s3",
      region: env.S3_REGION,
      accessKeyId: env.AWS_ACCESS_KEY_ID,
      secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
      sessionToken: env.AWS_SESSION_TOKEN || undefined,
      body: buffer,
      headers: {
        "content-type": mime,
        "cache-control": "public, max-age=31536000, immutable"
      }
    });

    const response = await fetch(objectUrl, {
      method: "PUT",
      headers,
      body: new Uint8Array(buffer)
    });

    if (!response.ok) {
      throw new HttpError(502, "S3 image upload failed.");
    }
    return { url: objectUrl };
  }

  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOADS_DIR, fileName), buffer);

  return { url: `/uploads/${fileName}` };
}
