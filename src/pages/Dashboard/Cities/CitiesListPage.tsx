// src/pages/Dashboard/Users/UserListPage.tsx
import PageMeta from "../../../components/common/PageMeta";
import CitiesList from "../../../components/cities/CitiesList";

export default function UserListPage() {
  return (
    <>
      <PageMeta
        title="Cities - R45 Holidays Admin"
        description="Manage all cities – view, edit, and organize cities under destinations."
      />
      <div className="space-y-6">
        <CitiesList />
      </div>
    </>
  );
}
