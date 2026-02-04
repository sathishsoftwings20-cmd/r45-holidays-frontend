// src/pages/Dashboard/Users/UserListPage.tsx
import PageMeta from "../../../components/common/PageMeta";
import UserList from "../../../components/user/UserList";

export default function UserListPage() {
  return (
    <>
      <PageMeta title="User Management" description="User List page" />
      <div className="space-y-6">
        <UserList />
      </div>
    </>
  );
}
