import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <section className="flex flex-col items-start gap-4">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="text-muted">The address you entered is incorrect or the page has been removed.</p>
      <Link
        to="/"
        className="inline-flex h-11 items-center rounded-button bg-action px-4 text-white"
      >
       Go To Home
      </Link>
    </section>
  );
}
