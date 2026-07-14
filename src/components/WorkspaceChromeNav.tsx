import { Link, useLocation, useParams } from "react-router-dom";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { WorkspaceSwitcher } from "@/components/WorkspaceSwitcher";
import { WorkspaceAccountMenu } from "@/components/WorkspaceAccountMenu";
import { FeedbackButton } from "@/components/FeedbackButton";
import { ToggledWordmark } from "@/components/ToggledWordmark";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import "@/styles/campaignsHome.css";

/**
 * Same top bar as the campaigns (home) page: workspace, logo, nav links, theme, account.
 */
export function WorkspaceChromeNav() {
  const { currentWorkspace } = useWorkspace();
  const { workspaceId: routeWorkspaceId } = useParams<{ workspaceId?: string }>();
  const location = useLocation();
  const { theme, setTheme } = useTheme();

  const wsId = currentWorkspace?.id ?? routeWorkspaceId ?? null;
  const basePath = wsId ? `/workspaces/${wsId}` : "";

  const pathMatch = (sub: string) => location.pathname.includes(sub);

  const isWorkspaceHome = location.pathname.includes(`${basePath}/home`);
  const isCampaigns = location.pathname === `${basePath}/campaigns`;
  const isBrandDna = pathMatch("/brand-dna");

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  if (!basePath) {
    return (
      <div className="workspace-chrome-nav-root campaigns-home w-full shrink-0">
        <nav className="ch-nav w-full shrink-0">
          <div className="flex items-center gap-3">
            <WorkspaceSwitcher variant="campaignsNav" />
            <ToggledWordmark size="sm" className="ch-nav-logo" />
          </div>
          <div className="ch-nav-links">
            <button
              type="button"
              className="ch-nav-theme-btn"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            >
              {theme === "dark" ? <Sun className="h-3.5 w-3.5" strokeWidth={2.25} /> : <Moon className="h-3.5 w-3.5" strokeWidth={2.25} />}
            </button>
            <FeedbackButton />
            <WorkspaceAccountMenu triggerClassName="ch-nav-avatar" />
          </div>
        </nav>
      </div>
    );
  }

  return (
    <div className="workspace-chrome-nav-root campaigns-home w-full shrink-0">
      <nav className="ch-nav w-full shrink-0">
        <div className="flex items-center gap-3">
          <WorkspaceSwitcher variant="campaignsNav" />
          <ToggledWordmark size="sm" className="ch-nav-logo" />
        </div>
        <div className="ch-nav-links">
          <Link className={`ch-nav-link ${isWorkspaceHome ? "ch-active" : ""}`} to={`${basePath}/home`} data-tour="nav-home">
            home
          </Link>
          <Link className={`ch-nav-link ${isCampaigns ? "ch-active" : ""}`} to={`${basePath}/campaigns`}>
            campaigns
          </Link>
          <Link className={`ch-nav-link ${isBrandDna ? "ch-active" : ""}`} to={`${basePath}/brand-dna`} data-tour="nav-brand">
            brand
          </Link>
          <button
            type="button"
            className="ch-nav-theme-btn"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          >
            {theme === "dark" ? <Sun className="h-3.5 w-3.5" strokeWidth={2.25} /> : <Moon className="h-3.5 w-3.5" strokeWidth={2.25} />}
          </button>
          <FeedbackButton />
          <WorkspaceAccountMenu triggerClassName="ch-nav-avatar" />
        </div>
      </nav>
    </div>
  );
}
