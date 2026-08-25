import { FlightDiscoveryForm } from "../features/flightDiscovery/FlightDiscoveryForm";
import { HotelDiscoveryForm } from "../features/hotelDiscovery/HotelDiscoveryForm";
import { MultiCityPlanningForm } from "../features/multiCityPlanning/MultiCityPlanningForm";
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
          BUILD-11 introduces a deterministic Multi-City Journey Planner while preserving
          existing trip planning and Decision Workspace flows.
        </p>
      </section>
      <MultiCityPlanningForm />
      <TripPlanningForm />
      <HotelDiscoveryForm />
      <FlightDiscoveryForm />
      <PlanningPreviewForm />
    </main>
  );
}
