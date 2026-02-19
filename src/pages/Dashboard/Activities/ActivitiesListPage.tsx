import PageMeta from "../../../components/common/PageMeta";
import ActivitiesList from "../../../components/activities/ActivitiesList";

export default function Home() {
  return (
    <>
      <PageMeta
        title="Activities - R45 Holidays Admin"
        description="Manage all activities – view, edit, and organize activities by city."
      />
      <div className="space-y-6">
        <ActivitiesList />
      </div>
    </>
  );
}
