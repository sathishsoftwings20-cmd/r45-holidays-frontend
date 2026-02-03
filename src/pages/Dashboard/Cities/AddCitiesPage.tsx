import PageMeta from "../../../components/common/PageMeta";
import AddCities from "../../../components/cities/AddCities";

export default function Home() {
  return (
    <>
      <PageMeta title="Create City" description="Create new city page" />
      <div className="w-full">
        <AddCities />
      </div>
    </>
  );
}
