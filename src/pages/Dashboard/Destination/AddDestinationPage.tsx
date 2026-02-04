import PageMeta from "../../../components/common/PageMeta";
import AddDestination from "../../../components/destination/AddDestination";

export default function Home() {
  return (
    <>
      <PageMeta
        title="Create Destination"
        description="Create new destination"
      />
      <div className="space-y-6">
        <AddDestination />
      </div>
    </>
  );
}
