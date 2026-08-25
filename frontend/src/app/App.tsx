import { FlightDiscoveryForm } from "../features/flightDiscovery/FlightDiscoveryForm";
import { PlanningPreviewForm } from "../features/planningPreview/PlanningPreviewForm";

export function App() {
  return (
    <main className="app-shell">
      <section className="hero-card" aria-labelledby="roametry-title">
        <p className="brand">Roametry</p>
        <h1 id="roametry-title">
          Discover flight options with clear source transparency.
        </h1>
        <p className="subtext">
          BUILD-04 introduces real flight discovery using a normalized provider
          boundary and deterministic demo data.
        </p>
      </section>
      <FlightDiscoveryForm />
      <PlanningPreviewForm />
    </main>
  );
}

