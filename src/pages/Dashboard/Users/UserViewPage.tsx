import PageMeta from "../../../components/common/PageMeta";
import UserView from "../../../components/user/UserView";

export default function Home() {
  return (
    <>
      <PageMeta
        title="User Details - R45 Holidays Admin"
        description="View detailed user information and activity."
      />
      <div className="space-y-6">
        <UserView />
      </div>
    </>
  );
}
