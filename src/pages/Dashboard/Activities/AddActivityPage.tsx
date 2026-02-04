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
        <AddActivity />
      </div>
    </>
  );
}
