import PageContainer from "../components/layout/PageContainer";
import ServerStatus from "../features/health/ServerStatus";

export default function Home() {
  return (
    <PageContainer>
      <section className="flex flex-col items-start gap-4">
        <h1 className="text-4xl font-bold">Study together. Stay on track.</h1>
        <p className="max-w-xl text-muted">
          Join a room, start one shared timer, and ask doubts without breaking anyone&apos;s focus.
        </p>
        <ServerStatus />
      </section>
    </PageContainer>
  );
}
