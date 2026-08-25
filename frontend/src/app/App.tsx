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
          BUILD-09 upgrades the Decision Workspace with search, grouping, filters,
          and baseline comparison so decisions are easier to manage and refine.
        </p>
      </section>
      <TripPlanningForm />
      <HotelDiscoveryForm />
      <FlightDiscoveryForm />
      <PlanningPreviewForm />
    </main>
  );
}
