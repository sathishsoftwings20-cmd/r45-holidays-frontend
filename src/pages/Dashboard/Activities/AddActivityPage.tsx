import PageMeta from "../../../components/common/PageMeta";
import AddActivity from "../../../components/activities/AddActivity";

export default function ActivitiesListPage() {
  return (
    <>
      <PageMeta
        title="Activities Management"
        description="Activities management page"
      />
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
            Activities Management
          </h1>
        </div>
        <AddActivity />
      </div>
    </>
  );
}
