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
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
            Destination Management
          </h1>
        </div>
        <DestinationList />
      </div>
    </>
  );
}
