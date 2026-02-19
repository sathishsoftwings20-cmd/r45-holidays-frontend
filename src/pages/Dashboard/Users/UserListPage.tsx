import PageMeta from "../../../components/common/PageMeta";
import UserList from "../../../components/user/UserList";

export default function UserListPage() {
  return (
    <>
      <PageMeta
        title="Users - R45 Holidays Admin"
        description="Manage all users – view, edit, and control user permissions."
      />
      <div className="space-y-6">
        <UserList />
      </div>
    </>
  );
}
