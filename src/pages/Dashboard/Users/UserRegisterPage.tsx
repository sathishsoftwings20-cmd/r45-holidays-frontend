import PageMeta from "../../../components/common/PageMeta";
import UserRegister from "../../../components/user/UserRegister";

export default function Home() {
  return (
    <>
      <PageMeta title="Create User" description="Create new user page" />
      <div className="space-y-6">
        <UserRegister />
      </div>
    </>
  );
}
