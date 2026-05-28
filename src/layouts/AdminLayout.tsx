import { Link, useSearchParams } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AdminTemplatesTab } from "@/components/admin/AdminTemplatesTab";
import { AdminCampaignsTab } from "@/components/admin/AdminCampaignsTab";
import { FeedPreview } from "@/components/preview/FeedPreview";

const ADMIN_TAB_VALUES = ["templates", "campaigns", "feed-preview"] as const;
type AdminTabValue = (typeof ADMIN_TAB_VALUES)[number];

function parseAdminTab(raw: string | null): AdminTabValue {
  if (raw && ADMIN_TAB_VALUES.includes(raw as AdminTabValue)) {
    return raw as AdminTabValue;
  }
  return "feed-preview";
}

export function AdminLayout() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = parseAdminTab(searchParams.get("tab"));

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border px-6 py-4 flex items-center justify-between gap-4">
        <div className="flex items-baseline gap-3">
          <h1 className="text-lg font-semibold tracking-tight">toggled. admin</h1>
          <span className="text-xs text-muted-foreground uppercase tracking-wide">Internal</span>
        </div>
        <Link
          to="/app"
          className="text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          Exit to app
        </Link>
      </header>

      <main className="px-6 py-6 max-w-[1600px] mx-auto">
        <Tabs
          value={tab}
          onValueChange={(value) => {
            setSearchParams(
              (prev) => {
                const next = new URLSearchParams(prev);
                next.set("tab", value);
                return next;
              },
              { replace: true },
            );
          }}
          className="space-y-6"
        >
          <TabsList className="grid w-full max-w-2xl grid-cols-3 h-auto gap-1 py-1">
            <TabsTrigger value="templates" className="whitespace-normal text-center leading-tight py-2 px-2">
              Creative previews
              <span className="block text-[10px] font-normal text-muted-foreground">V1 edge HTML</span>
            </TabsTrigger>
            <TabsTrigger value="campaigns" className="whitespace-normal text-center leading-tight py-2 px-2">
              Recipes
            </TabsTrigger>
            <TabsTrigger value="feed-preview" className="whitespace-normal text-center leading-tight py-2 px-2">
              toggled. layouts
              <span className="block text-[10px] font-normal text-muted-foreground">6 React templates</span>
            </TabsTrigger>
          </TabsList>
          <TabsContent value="templates" className="mt-0 focus-visible:outline-none">
            <AdminTemplatesTab />
          </TabsContent>
          <TabsContent value="campaigns" className="mt-0 focus-visible:outline-none">
            <AdminCampaignsTab />
          </TabsContent>
          <TabsContent value="feed-preview" className="mt-0 max-h-[calc(100vh-10rem)] overflow-y-auto focus-visible:outline-none">
            <p className="mb-6 max-w-3xl text-sm text-muted-foreground">
              These cards use the same React components as onboarding and <span className="font-mono text-xs">/feed-preview</span>{" "}
              (Hero, Editorial split, Typography, Moodboard, Promo, Quote) — not the V1 grid on the first tab.
            </p>
            <FeedPreview />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
