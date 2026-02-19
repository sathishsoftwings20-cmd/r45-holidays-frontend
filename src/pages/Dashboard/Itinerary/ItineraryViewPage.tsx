import PageMeta from "../../../components/common/PageMeta";
import ItineraryView from "../../../components/itinerary/ItineraryView";

export default function Home() {
  return (
    <>
      <PageMeta
        title="Itinerary Details - R45 Holidays Admin"
        description="View detailed itinerary plan, city allocations, and pricing."
      />
      <div className="w-full">
        <ItineraryView />
      </div>
    </>
  );
}
