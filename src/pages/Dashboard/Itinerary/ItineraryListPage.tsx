import PageMeta from "../../../components/common/PageMeta";
import ItineraryList from "../../../components/itinerary/ItineraryList";

export default function Home() {
  return (
    <>
      <PageMeta title=" Itinerary List" description="Itinerary List" />
      <div className="w-full">
        <ItineraryList />
      </div>
    </>
  );
}
