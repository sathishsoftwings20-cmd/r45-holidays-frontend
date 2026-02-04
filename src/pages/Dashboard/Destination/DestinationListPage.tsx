// src/pages/Dashboard/Users/UserListPage.tsx
import PageMeta from "../../../components/common/PageMeta";
import DestinationList from "../../../components/destination/DestinationList";

export default function UserListPage() {
  return (
    <>
      <PageMeta
        title="Destination Management"
        description="Destination management page"
      />
      <div className="space-y-6">
        <DestinationList />
      </div>
    </>
  );
}
