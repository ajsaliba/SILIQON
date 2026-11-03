import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <div className="grid min-h-[60vh] place-items-center px-6 text-center">
      <div className="animate-rise">
        <div className="text-[72px] font-semibold text-ink-900">404</div>
        <p className="mt-3 text-lg text-ink-600">This address isn't mapped to any pin.</p>
        <Link to="/" className="btn-primary mt-6">Back to SILIQON</Link>
      </div>
    </div>
  );
}
