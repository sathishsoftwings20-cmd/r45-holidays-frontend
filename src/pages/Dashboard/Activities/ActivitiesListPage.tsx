import PageMeta from "../../../components/common/PageMeta";
import ActivitiesList from "../../../components/activities/ActivitiesList";

export default function Home() {
  return (
    <>
      <PageMeta
        title="Create Activity"
        description="Create new activity page"
      />
      <div className="w-full">
        <ActivitiesList />
      </div>
    </>
  );
}
