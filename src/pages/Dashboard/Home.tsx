import PageMeta from "../../components/common/PageMeta";
import Dashboard from "../../components/dashboard/Dashboard";

export default function Home() {
  return (
    <>
      <PageMeta
        title="Route 45 Holidays Dashboard "
        description="This is Route 45 Holidays Dashboard page"
      />
      <div className="space-y-6">
        <Dashboard />
      </div>
    </>
  );
}
