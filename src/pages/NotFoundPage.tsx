import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
      <p className="text-lg font-semibold text-text">Page not found</p>
      <Link to="/tickets" className="text-sm font-semibold text-primary-ink hover:underline">
        Back to Tickets
      </Link>
    </div>
  );
}
