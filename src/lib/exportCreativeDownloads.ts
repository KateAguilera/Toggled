import { zipSync } from "fflate";
import type { ExportCreativeAiPngResponse } from "@/actions/edgeFunctions";

function slugify(value: string, maxLen = 50): string {
  return value
    .trim()
    .slice(0, maxLen)
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
}

export function exportPngEntryName(
  index: number,
  headerText?: string | null,
  captionText?: string | null,
): string {
  const slug = slugify(headerText || captionText || "", 40);
  const prefix = String(index + 1).padStart(2, "0");
  return slug ? `${prefix}-${slug}.png` : `${prefix}-post.png`;
}

export function exportPostPngEntryName(index: number): string {
  const prefix = String(index + 1).padStart(2, "0");
  return `post-${prefix}.png`;
}

export function exportPostCaptionEntryName(index: number): string {
  const prefix = String(index + 1).padStart(2, "0");
  return `post-${prefix}-caption.txt`;
}

export function exportZipFilename(campaignTitle?: string | null): string {
  const slug = slugify(campaignTitle || "recipe-export", 50);
  return `${slug || "recipe-export"}.zip`;
}

export async function pngBlobFromExportResponse(
  data: ExportCreativeAiPngResponse,
): Promise<Blob> {
  if (typeof data.imagePngBase64 === "string" && data.imagePngBase64.length > 0) {
    const binary = atob(data.imagePngBase64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: "image/png" });
  }

  const imgRes = await fetch(data.imageUrl);
  if (!imgRes.ok) {
    throw new Error(`Download failed: ${imgRes.status}`);
  }
  return imgRes.blob();
}

export async function blobToUint8Array(blob: Blob): Promise<Uint8Array> {
  const buffer = await blob.arrayBuffer();
  return new Uint8Array(buffer);
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export async function downloadPngsAsZip(
  entries: { filename: string; blob: Blob }[],
  zipFilename: string,
): Promise<void> {
  await downloadFilesAsZip(entries, zipFilename);
}

export async function downloadFilesAsZip(
  entries: { filename: string; blob: Blob | string }[],
  zipFilename: string,
): Promise<void> {
  const files: Record<string, Uint8Array> = {};
  for (const entry of entries) {
    const blob = typeof entry.blob === "string"
      ? new Blob([entry.blob], { type: "text/plain;charset=utf-8" })
      : entry.blob;
    files[entry.filename] = await blobToUint8Array(blob);
  }
  const zipped = zipSync(files);
  downloadBlob(new Blob([zipped], { type: "application/zip" }), zipFilename);
}
