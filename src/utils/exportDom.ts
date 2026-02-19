import { toPng } from 'html-to-image';

type ExportOptions = {
  filename: string;
  pixelRatio?: number;
  backgroundColor?: string | null;
};

export async function downloadNodeAsPng(node: HTMLElement, options: ExportOptions): Promise<void> {
  if (!node) {
    throw new Error('Export node is missing');
  }

  if (document?.fonts?.ready) {
    await document.fonts.ready;
  }

  const dataUrl = await toPng(node, {
    cacheBust: true,
    pixelRatio: options.pixelRatio ?? 2,
    backgroundColor: options.backgroundColor === null ? undefined : options.backgroundColor,
  });

  const link = document.createElement('a');
  link.download = options.filename || 'creative.png';
  link.href = dataUrl;
  link.click();
}

