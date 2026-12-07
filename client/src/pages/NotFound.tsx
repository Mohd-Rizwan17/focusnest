import { Link } from "react-router-dom";
import PageContainer from "../components/layout/PageContainer";
import { buttonClasses } from "../components/ui/Button";

export default function NotFound() {
  return (
    <PageContainer>
      <section className="flex flex-col items-start gap-4">
        <h1 className="text-2xl font-semibold">Page nahi mila</h1>
        <p className="text-muted">Ye address sahi nahi hai ya page hat chuka hai.</p>
        <Link to="/" className={buttonClasses("primary")}>
          Home par jao
        </Link>
      </section>
    </PageContainer>
  );
}
