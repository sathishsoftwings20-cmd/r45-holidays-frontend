import PageMeta from "../../../components/common/PageMeta";
import UserRegister from "../../../components/user/UserRegister";

export default function Home() {
  return (
    <>
      <PageMeta
        title="Users - R45 Holidays Admin"
        description="Add a new user account with role and profile image."
      />
      <div className="space-y-6">
        <UserRegister />
      </div>
    </>
  );
}
