import PageMeta from "../../../components/common/PageMeta";
import AddCities from "../../../components/cities/AddCities";

export default function Home() {
  return (
    <>
      <PageMeta
        title="Cities - R45 Holidays Admin"
        description="Add a new city with packages, transfers, and gallery images."
      />
      <div className="space-y-6">
        <AddCities />
      </div>
    </>
  );
}
