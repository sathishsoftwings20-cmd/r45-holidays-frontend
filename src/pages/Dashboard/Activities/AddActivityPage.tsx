import PageMeta from "../../../components/common/PageMeta";
import AddActivity from "../../../components/activities/AddActivity";

export default function ActivitiesListPage() {
  return (
    <>
      <PageMeta
        title="Activities - R45 Holidays Admin"
        description="Add a new activity with pricing, inclusions, exclusions, and gallery."
      />
      <div className="space-y-6">
        <AddActivity />
      </div>
    </>
  );
}
