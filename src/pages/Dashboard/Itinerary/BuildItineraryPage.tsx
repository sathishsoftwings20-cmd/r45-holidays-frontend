import PageMeta from "../../../components/common/PageMeta";
import BuildItinerary from "../../../components/itinerary/ItineraryBuilder";

export default function ActivitiesListPage() {
  return (
    <>
      <PageMeta
        title="Itineraries - R45 Holidays Admin"
        description="Create a new custom itinerary step by step."
      />
      <div className="space-y-6">
        <div className="flex justify-between items-center"></div>
        <BuildItinerary />
      </div>
    </>
  );
}
