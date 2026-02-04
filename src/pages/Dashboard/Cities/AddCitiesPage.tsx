import PageMeta from "../../../components/common/PageMeta";
import AddCities from "../../../components/cities/AddCities";

export default function Home() {
  return (
    <>
      <PageMeta title="Create City" description="Create new city" />
      <div className="space-y-6">
        <AddCities />
      </div>
    </>
  );
}
