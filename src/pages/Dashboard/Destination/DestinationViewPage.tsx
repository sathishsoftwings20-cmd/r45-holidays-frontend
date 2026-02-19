import PageMeta from "../../../components/common/PageMeta";
import DestinationView from "../../../components/destination/DestinationView";

export default function UserListPage() {
  return (
    <>
      <PageMeta
        title="Destination Details - R45 Holidays Admin"
        description="View complete information about a destination."
      />
      <div className="space-y-6">
        <DestinationView />
      </div>
    </>
  );
}
