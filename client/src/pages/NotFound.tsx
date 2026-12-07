import { Link } from "react-router-dom";
import PageContainer from "../components/layout/PageContainer";
import { buttonClasses } from "../components/ui/Button";

export default function NotFound() {
  return (
    <PageContainer>
      <section className="flex flex-col items-start gap-4">
        <h1 className="text-2xl font-semibold">Page not found</h1>
        <p className="text-muted">This page could not be found.</p>
        <Link to="/" className={buttonClasses("primary")}>
          Go to Home
        </Link>
      </section>
    </PageContainer>
  );
}
