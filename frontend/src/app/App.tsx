import { PlanningPreviewForm } from "../features/planningPreview/PlanningPreviewForm";

export function App() {
  return (
    <main className="app-shell">
      <section className="hero-card" aria-labelledby="roametry-title">
        <p className="brand">Roametry</p>
        <h1 id="roametry-title">
          Plan around your journey, not just your destination.
        </h1>
        <p className="subtext">
          BUILD-03 preview validates your planning intent through the live Roametry
          architecture slice.
        </p>
      </section>
      <PlanningPreviewForm />
    </main>
  );
}

