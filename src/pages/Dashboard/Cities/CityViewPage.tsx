// src/pages/Dashboard/Users/UserListPage.tsx
import PageMeta from "../../../components/common/PageMeta";
import CityView from "../../../components/cities/CityView";

export default function UserListPage() {
  return (
    <>
      <PageMeta
        title="City Details - R45 Holidays Admin"
        description="View detailed information about a city, including packages and transfers."
      />
      <div className="space-y-6">
        <CityView />
      </div>
    </>
  );
}
