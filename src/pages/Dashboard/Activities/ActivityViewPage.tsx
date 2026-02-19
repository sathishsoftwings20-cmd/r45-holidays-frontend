import PageMeta from "../../../components/common/PageMeta";
import ActivityView from "../../../components/activities/ActivityView";

export default function Home() {
  return (
    <>
      <PageMeta
        title="Activity Details - R45 Holidays Admin"
        description="View complete activity information, including inclusions and transfers."
      />
      <div className="space-y-6">
        <ActivityView />
      </div>
    </>
  );
}
