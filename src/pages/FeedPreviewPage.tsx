import { AppLayout } from "@/components/AppLayout";
import { FeedPreview } from "@/components/preview/FeedPreview";

export default function FeedPreviewPage() {
  return (
    <AppLayout>
      <div className="mx-auto max-w-7xl pb-16 pt-8">
        <h1 className="mb-2 px-4 text-2xl font-semibold tracking-tight md:px-10">toggled. template system</h1>
        <p className="mb-10 px-4 text-muted-foreground md:px-10">
          Six reusable layouts × three vibe packs. Structure is shared; only theme tokens change the look.
        </p>
        <FeedPreview />
      </div>
    </AppLayout>
  );
}
