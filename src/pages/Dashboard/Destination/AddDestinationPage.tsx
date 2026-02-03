import PageMeta from "../../../components/common/PageMeta";
import AddDestination from "../../../components/destination/AddDestination";

export default function Home() {
  return (
    <>
      <PageMeta
        title="Create Destination"
        description="Create new destination page"
      />
      <div className="w-full">
        <AddDestination />
      </div>
    </>
  );
}
