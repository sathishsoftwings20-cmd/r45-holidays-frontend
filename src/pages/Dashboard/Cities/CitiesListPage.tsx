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
        <CitiesList />
      </div>
    </>
  );
}
