import PageMeta from "../../../components/common/PageMeta";
import ItineraryList from "../../../components/itinerary/ItineraryList";

export default function Home() {
  return (
    <>
      <PageMeta
        title="Itineraries - R45 Holidays Admin"
        description="Manage all itineraries – view, edit, and track travel plans."
      />
      <div className="w-full">
        <ItineraryList />
      </div>
    </>
  );
}
