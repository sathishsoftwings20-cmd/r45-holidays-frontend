// src/pages/Dashboard/Users/UserListPage.tsx
import PageMeta from "../../../components/common/PageMeta";
import CitiesList from "../../../components/cities/CitiesList";

export default function UserListPage() {
  return (
    <>
      <PageMeta
        title="Cities Management"
        description="Cities management page"
      />
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
            Cities Management
          </h1>
        </div>
        <CitiesList />
      </div>
    </>
  );
}
