import PageMeta from "../../../components/common/PageMeta";
import BuildItinerary from "../../../components/itinerary/BuildItinerary";

export default function ActivitiesListPage() {
  return (
    <>
      <PageMeta
        title="Itinerary Management"
        description="Itinerary management page"
      />
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
            Activities Management
          </h1>
        </div>
        <BuildItinerary />
      </div>
    </>
  );
}
