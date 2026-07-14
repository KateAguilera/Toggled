import { callEdgeFunction, type ExportCreativeAiPngResponse } from "@/actions/edgeFunctions";
import {
  downloadBlob,
  downloadFilesAsZip,
  downloadPngsAsZip,
  exportPngEntryName,
  exportPostCaptionEntryName,
  exportPostPngEntryName,
  exportZipFilename,
  pngBlobFromExportResponse,
} from "@/lib/exportCreativeDownloads";
import { sanitizeUserFacingMessage } from "@/lib/sanitizeUserFacingMessage";

export type CreativeExportRow = {
  id: string;
  header_text?: string | null;
  caption_text?: string | null;
};

export type ExportJobPhase = "exporting" | "zipping";

export type RunCreativeExportJobResult = {
  successCount: number;
  failedCount: number;
  downloadFilename: string | null;
  errorMessage?: string;
};

const EXPORT_CONCURRENCY = 2;

async function exportOneCreative(
  id: string,
  orderIndex: number,
  row: CreativeExportRow | undefined,
): Promise<
  | { ok: true; orderIndex: number; filename: string; blob: Blob; imageUrl: string }
  | { ok: false; orderIndex: number }
> {
  try {
    const data = await callEdgeFunction<ExportCreativeAiPngResponse>("export-creative-ai-png", {
      creativeId: id,
    });

    if (!data.success || typeof data.imageUrl !== "string") {
      throw new Error("Invalid export response from server");
    }

    const blob = await pngBlobFromExportResponse(data);
    return {
      ok: true,
      orderIndex,
      filename: exportPngEntryName(orderIndex, row?.header_text, row?.caption_text),
      blob,
      imageUrl: data.imageUrl,
    };
  } catch {
    return { ok: false, orderIndex };
  }
}

async function runPool<T>(
  items: T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<void>,
): Promise<void> {
  if (items.length === 0) return;
  let nextIndex = 0;

  async function runWorker(): Promise<void> {
    while (nextIndex < items.length) {
      const index = nextIndex;
      nextIndex += 1;
      await worker(items[index]!, index);
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, items.length) }, () => runWorker());
  await Promise.all(workers);
}

export async function runCreativeExportJob(options: {
  ids: string[];
  creativesById: Map<string, CreativeExportRow>;
  campaignTitle?: string | null;
  includeCaptionFiles?: boolean;
  onProgress: (current: number, total: number, phase?: ExportJobPhase) => void;
  onCreativeExported?: (id: string, imageUrl: string) => void;
}): Promise<RunCreativeExportJobResult> {
  const { ids, creativesById, campaignTitle, includeCaptionFiles = false, onProgress, onCreativeExported } = options;
  const total = ids.length;

  if (total === 0) {
    return { successCount: 0, failedCount: 0, downloadFilename: null, errorMessage: "No posts selected." };
  }

  onProgress(0, total, "exporting");

  const successes: Array<{ orderIndex: number; filename: string; blob: Blob }> = [];
  let failedCount = 0;
  let completed = 0;

  await runPool(ids, EXPORT_CONCURRENCY, async (id, orderIndex) => {
    const row = creativesById.get(id);
    const result = await exportOneCreative(id, orderIndex, row);

    if (result.ok) {
      successes.push({
        orderIndex: result.orderIndex,
        filename: result.filename,
        blob: result.blob,
      });
      onCreativeExported?.(id, result.imageUrl);
    } else {
      failedCount += 1;
    }

    completed += 1;
    onProgress(completed, total, "exporting");
  });

  if (successes.length === 0) {
    return {
      successCount: 0,
      failedCount,
      downloadFilename: null,
      errorMessage: sanitizeUserFacingMessage("Could not export any posts. Please try again."),
    };
  }

  successes.sort((a, b) => a.orderIndex - b.orderIndex);
  const entries = successes.map(({ orderIndex, filename, blob }) => ({
    filename: includeCaptionFiles ? exportPostPngEntryName(orderIndex) : filename,
    blob,
  }));

  onProgress(total, total, "zipping");

  let downloadFilename: string;

  if (entries.length === 1 && !includeCaptionFiles) {
    downloadFilename = entries[0]!.filename;
    downloadBlob(entries[0]!.blob, downloadFilename);
  } else {
    downloadFilename = exportZipFilename(campaignTitle);
    if (includeCaptionFiles) {
      const captionEntries = successes.flatMap(({ orderIndex }) => {
        const row = creativesById.get(ids[orderIndex]!);
        const caption = row?.caption_text?.trim() ?? "";
        return caption ? [{ filename: exportPostCaptionEntryName(orderIndex), blob: caption }] : [];
      });
      const combinedCaptions = successes
        .map(({ orderIndex }) => {
          const row = creativesById.get(ids[orderIndex]!);
          const title = row?.header_text?.trim() || `Post ${orderIndex + 1}`;
          const caption = row?.caption_text?.trim() || "No caption saved.";
          return [`Post ${orderIndex + 1}: ${title}`, "", caption].join("\n");
        })
        .join("\n\n---\n\n");
      await downloadFilesAsZip(
        [
          ...entries,
          ...captionEntries,
          {
            filename: "campaign-captions.txt",
            blob: [campaignTitle?.trim() || "Campaign captions", "", combinedCaptions].join("\n"),
          },
        ],
        downloadFilename,
      );
    } else {
      await downloadPngsAsZip(entries, downloadFilename);
    }
  }

  return {
    successCount: successes.length,
    failedCount,
    downloadFilename,
  };
}
