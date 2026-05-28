import { supabase } from "@/integrations/supabase/client";

/** Buckets that are private; object URLs must be signed for browser access. */
export const PRIVATE_STORAGE_BUCKETS = new Set(["generated-content", "creative-assets"]);

const DEFAULT_SIGNED_URL_TTL_SEC = 60 * 60;

export interface StorageObjectRef {
  bucket: string;
  objectPath: string;
}

/** Parse a Supabase storage object URL (public, signed, or authenticated). */
export function parseStorageObjectRefFromUrl(url: string): StorageObjectRef | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }

  const markers = [
    "/storage/v1/object/public/",
    "/storage/v1/object/sign/",
    "/storage/v1/object/authenticated/",
  ];
  const marker = markers.find((entry) => parsed.pathname.includes(entry));
  if (!marker) return null;

  const suffix = parsed.pathname.slice(parsed.pathname.indexOf(marker) + marker.length);
  const firstSlash = suffix.indexOf("/");
  if (firstSlash <= 0) return null;

  const bucket = decodeURIComponent(suffix.slice(0, firstSlash));
  const rawObjectPath = suffix.slice(firstSlash + 1);
  if (!rawObjectPath) return null;

  let objectPath = rawObjectPath;
  try {
    objectPath = decodeURIComponent(rawObjectPath);
  } catch {
    // Keep raw encoded path.
  }
  return { bucket, objectPath };
}

/** Build a stable storage locator URL (used when persisting paths; resolve before display). */
export function buildStorageObjectUrl(bucket: string, objectPath: string): string {
  const base = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/, "") ?? "";
  const encodedPath = objectPath
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  return `${base}/storage/v1/object/public/${bucket}/${encodedPath}`;
}

export async function createSignedStorageUrl(
  bucket: string,
  objectPath: string,
  expiresInSec = DEFAULT_SIGNED_URL_TTL_SEC,
): Promise<string> {
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(objectPath, expiresInSec);

  if (error || !data?.signedUrl) {
    const details = error?.message ?? "Unknown storage signing error";
    throw new Error(`Failed to sign storage URL (${bucket}/${objectPath}): ${details}`);
  }

  return data.signedUrl;
}

/**
 * Returns a browser-reachable URL for display or fetch.
 * Private-bucket objects are signed; other URLs are returned unchanged.
 */
export async function resolveStorageDisplayUrl(
  rawUrl: string | null | undefined,
  expiresInSec = DEFAULT_SIGNED_URL_TTL_SEC,
): Promise<string | null> {
  const trimmed = typeof rawUrl === "string" ? rawUrl.trim() : "";
  if (!trimmed) return null;

  const ref = parseStorageObjectRefFromUrl(trimmed);
  if (!ref || !PRIVATE_STORAGE_BUCKETS.has(ref.bucket)) {
    return trimmed;
  }

  return createSignedStorageUrl(ref.bucket, ref.objectPath, expiresInSec);
}

export async function resolveStorageDisplayUrls(
  urls: Array<string | null | undefined>,
  expiresInSec = DEFAULT_SIGNED_URL_TTL_SEC,
): Promise<string[]> {
  const resolved = await Promise.all(
    urls.map((url) => resolveStorageDisplayUrl(url, expiresInSec)),
  );
  return resolved.filter((url): url is string => typeof url === "string" && url.length > 0);
}

/**
 * After upload to a private bucket, persist a stable locator URL and return a signed URL for immediate use.
 */
/** Normalize signed or public storage URLs to a stable locator for database persistence. */
export function toPersistStorageUrl(url: string | null | undefined): string | null {
  const trimmed = typeof url === "string" ? url.trim() : "";
  if (!trimmed) return null;

  const ref = parseStorageObjectRefFromUrl(trimmed);
  if (ref && PRIVATE_STORAGE_BUCKETS.has(ref.bucket)) {
    return buildStorageObjectUrl(ref.bucket, ref.objectPath);
  }

  return trimmed;
}

export async function storageUploadResult(
  bucket: string,
  objectPath: string,
  expiresInSec = DEFAULT_SIGNED_URL_TTL_SEC,
): Promise<{ persistUrl: string; displayUrl: string }> {
  const persistUrl = buildStorageObjectUrl(bucket, objectPath);
  const displayUrl = PRIVATE_STORAGE_BUCKETS.has(bucket)
    ? await createSignedStorageUrl(bucket, objectPath, expiresInSec)
    : persistUrl;
  return { persistUrl, displayUrl };
}
