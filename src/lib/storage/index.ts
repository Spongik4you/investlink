import { createHmac, timingSafeEqual } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";

import { DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

/**
 * Stocarea fișierelor atașate.
 *
 *  - "r2":       Cloudflare R2 (S3-compatibil). Browserul încarcă/descarcă DIRECT
 *                prin URL-uri semnate; serverul nu transportă fișierele.
 *  - "local":    doar în dev, fără chei R2: fișierele stau în `.uploads/`, servite
 *                de /api/uploads/local cu URL-uri semnate HMAC (același flux).
 *  - "disabled": producție fără R2 — atașamentele sunt oprite.
 */
export type StorageMode = "r2" | "local" | "disabled";

export function storageMode(): StorageMode {
  const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET } = process.env;
  if (R2_ACCOUNT_ID && R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY && R2_BUCKET) return "r2";
  return process.env.NODE_ENV === "production" ? "disabled" : "local";
}

const UPLOAD_URL_TTL_S = 10 * 60;
const DOWNLOAD_URL_TTL_S = 5 * 60;

// ─── R2 ──────────────────────────────────────────────────────────────

const globalForS3 = globalThis as unknown as { r2?: S3Client };

function r2() {
  globalForS3.r2 ??= new S3Client({
    region: "auto",
    endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID!,
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
    },
  });
  return globalForS3.r2;
}

const bucket = () => process.env.R2_BUCKET!;

// ─── local (dev) ─────────────────────────────────────────────────────

const LOCAL_ROOT = path.join(process.cwd(), ".uploads");

export function localPath(key: string) {
  const full = path.join(LOCAL_ROOT, key);
  if (!full.startsWith(LOCAL_ROOT + path.sep)) throw new Error("Invalid key");
  return full;
}

function sign(payload: string) {
  return createHmac("sha256", process.env.NEXTAUTH_SECRET ?? "dev-secret").update(payload).digest("hex");
}

type LocalOp = "put" | "get";

function localUrl(op: LocalOp, key: string, ttlS: number, extra: Record<string, string>) {
  const exp = String(Math.floor(Date.now() / 1000) + ttlS);
  const params = new URLSearchParams({ op, key, exp, ...extra });
  params.set("sig", sign(params.toString()));
  return `/api/uploads/local?${params}`;
}

/** Verifică semnătura unui URL local. Întoarce parametrii sau null. */
export function verifyLocalUrl(search: URLSearchParams, op: LocalOp) {
  const sig = search.get("sig") ?? "";
  const rest = new URLSearchParams(search);
  rest.delete("sig");
  const expected = sign(rest.toString());
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  if (rest.get("op") !== op) return null;
  if (Number(rest.get("exp")) < Date.now() / 1000) return null;
  return rest;
}

// ─── API comun ───────────────────────────────────────────────────────

function contentDisposition(fileName: string, inline: boolean) {
  const ascii = fileName.replace(/[^\x20-\x7E]/g, "_").replace(/["\\]/g, "_");
  return `${inline ? "inline" : "attachment"}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(fileName)}`;
}

/** URL la care browserul face PUT cu fișierul (Content-Type trebuie să fie exact cel dat). */
export async function presignUpload(key: string, contentType: string, size: number): Promise<string> {
  if (storageMode() === "r2") {
    return getSignedUrl(
      r2(),
      new PutObjectCommand({ Bucket: bucket(), Key: key, ContentType: contentType, ContentLength: size }),
      { expiresIn: UPLOAD_URL_TTL_S },
    );
  }
  return localUrl("put", key, UPLOAD_URL_TTL_S, { type: contentType, size: String(size) });
}

export async function presignDownload(
  key: string,
  fileName: string,
  contentType: string,
  inline: boolean,
): Promise<string> {
  const disposition = contentDisposition(fileName, inline);
  if (storageMode() === "r2") {
    return getSignedUrl(
      r2(),
      new GetObjectCommand({
        Bucket: bucket(),
        Key: key,
        ResponseContentDisposition: disposition,
        ResponseContentType: contentType,
      }),
      { expiresIn: DOWNLOAD_URL_TTL_S },
    );
  }
  return localUrl("get", key, DOWNLOAD_URL_TTL_S, { type: contentType, disposition });
}

/** Mărimea fișierului încărcat, sau null dacă nu există (încărcarea n-a reușit). */
export async function objectSize(key: string): Promise<number | null> {
  try {
    if (storageMode() === "r2") {
      const head = await r2().send(new HeadObjectCommand({ Bucket: bucket(), Key: key }));
      return head.ContentLength ?? null;
    }
    return (await fs.stat(localPath(key))).size;
  } catch {
    return null;
  }
}

export async function deleteObject(key: string) {
  try {
    if (storageMode() === "r2") {
      await r2().send(new DeleteObjectCommand({ Bucket: bucket(), Key: key }));
    } else {
      await fs.rm(localPath(key), { force: true });
    }
  } catch (e) {
    console.error(`[storage] delete ${key} failed`, e);
  }
}
