// src/pages/Dashboard/Users/UserListPage.tsx
import PageMeta from "../../../components/common/PageMeta";
import DestinationList from "../../../components/destination/DestinationList";

export default function UserListPage() {
  return (
    <>
      <PageMeta
        title="Destinations - R45 Holidays Admin"
        description="Manage all destinations – view, edit, and organize travel destinations."
      />
      <div className="space-y-6">
        <DestinationList />
      </div>
    </>
  );
}
