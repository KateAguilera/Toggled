import toggledExportCss from "../../supabase/functions/_dist/toggled-export.css?inline";
import { renderToggledDocument, type ToggledSsrDocumentInput } from "@/server/renderToggledDocument";

/** Browser-side Toggled HTML (same pipeline as `render-toggled-creative` preview mode). */
export function renderToggledCreativeClientHtml(input: ToggledSsrDocumentInput): string {
  return renderToggledDocument({
    ...input,
    bundledCss: input.bundledCss ?? toggledExportCss,
  });
}
