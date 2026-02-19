import PageMeta from "../../../components/common/PageMeta";
import AddDestination from "../../../components/destination/AddDestination";

export default function Home() {
  return (
    <>
      <PageMeta
        title="Destination - R45 Holidays Admin"
        description="Add a new destination with details, badge, and cover image."
      />
      <div className="space-y-6">
        <AddDestination />
      </div>
    </>
  );
}
