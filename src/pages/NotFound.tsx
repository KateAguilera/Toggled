import { useLocation, Link } from "react-router-dom";
import { ToggledWordmark } from "@/components/ToggledWordmark";

const NotFound = () => {
  const location = useLocation();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background px-4">
      <ToggledWordmark size="lg" />
      <div className="text-center">
        <h1 className="mb-2 text-4xl font-bold text-foreground">404</h1>
        <p className="mb-4 text-lg text-muted-foreground">Page not found</p>
        <Link to="/" className="text-sm font-medium text-accent underline-offset-4 hover:underline">
          Return home
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
