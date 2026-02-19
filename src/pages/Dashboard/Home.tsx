import PageMeta from "../../components/common/PageMeta";
import Dashboard from "../../components/dashboard/Dashboard";

export default function Home() {
  return (
    <>
      <PageMeta
        title="Dashboard - R45 Holidays Admin "
        description="Overview of your travel business – view stats, recent activity, and quick actions"
      />
      <div className="space-y-6">
        <Dashboard />
      </div>
    </>
  );
}
