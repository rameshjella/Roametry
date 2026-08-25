import { FlightDiscoveryForm } from "../features/flightDiscovery/FlightDiscoveryForm";
import { HotelDiscoveryForm } from "../features/hotelDiscovery/HotelDiscoveryForm";
import { PlanningPreviewForm } from "../features/planningPreview/PlanningPreviewForm";
import { TripPlanningForm } from "../features/tripPlanning/TripPlanningForm";

export function App() {
  return (
    <main className="app-shell">
      <section className="hero-card" aria-labelledby="roametry-title">
        <p className="brand">Roametry</p>
        <h1 id="roametry-title">
          Plan, compare, and understand complete trip options with transparent costs.
        </h1>
        <p className="subtext">
          BUILD-08 adds a local-first Decision Workspace so you can save, restore,
          compare, and refine travel decisions over time.
        </p>
      </section>
      <TripPlanningForm />
      <HotelDiscoveryForm />
      <FlightDiscoveryForm />
      <PlanningPreviewForm />
    </main>
  );
}
