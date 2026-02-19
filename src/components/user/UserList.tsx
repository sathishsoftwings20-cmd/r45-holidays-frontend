// src/components/user/UserList.tsx
import { useCallback, useEffect, useState } from "react";
import { getAllUsers, User } from "../../api/user.api";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../ui/table";
import Badge from "../ui/badge/Badge";
import { GroupIcon, PencilIcon, EyeIcon } from "../../icons"; // added EyeIcon
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import SearchInput from "../ui/search/SearchInput";
import PaginationWithText from "../ui/pagination/PaginationWithText";
import { usePagination } from "../ui/pagination/usePagination";
import { useSearch } from "../ui/search/useSearch";

export default function UserList() {
  const [userList, setUserList] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();

  // Use search hook
  const {
    searchQuery,
    setSearchQuery,
    filteredData: searchedUsers,
  } = useSearch({
    data: userList,
    searchFields: ["fullName", "email", "role"],
  });

  // Use pagination hook
  const {
    currentPage,
    totalPages,
    currentItems: paginatedUsers,
    setCurrentPage,
  } = usePagination({
    data: searchedUsers,
    itemsPerPage: 10,
  });

  const loadUser = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getAllUsers();

      const usersArray = Array.isArray(data)
        ? data
        : ((data as { users?: User[] }).users ?? []);

      const filteredUsers = usersArray.filter(
        (user: User) => user.status !== "deleted",
      );

      setUserList(filteredUsers);
    } catch (err: unknown) {
      console.error("Error fetching users:", err);
      setError(err instanceof Error ? err.message : "Failed to load users");
      setUserList([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  function roleColor(role?: string) {
    switch (role) {
      case "SuperAdmin":
        return "success";
      case "Admin":
        return "warning";
      case "Staff":
        return "primary";
      default:
        return "primary";
    }
  }

  function statusColor(status?: string) {
    switch (status) {
      case "active":
        return "success";
      case "inactive":
        return "warning";
      case "deleted":
        return "error";
      default:
        return "primary";
    }
  }

  const canEditUser = (targetUser: User): boolean => {
    if (currentUser?.role === "SuperAdmin") return true;
    if (currentUser?.role === "Admin") {
      return targetUser.role !== "SuperAdmin";
    }
    return currentUser?._id === targetUser._id;
  };

  const handleView = (id: string) => {
    navigate(`/admin-dashboard/users/view/${id}`);
  };

  const handleEdit = (id: string) => {
    navigate(`/admin-dashboard/users/edit/${id}`);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  return (
    <div className="max-w-7xl mx-auto">
      {/* Gradient Header */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-6 mb-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 rounded-lg bg-blue-100">
            <GroupIcon className="w-6 h-6 text-blue-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900">User Management</h2>
        </div>
        <p className="text-gray-600">
          View and manage all users in the system. Manage permissions and user
          status.
        </p>
      </div>

      <div className="grid lg:grid-cols-1 gap-6">
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white px-4 pb-3 pt-4 dark:border-gray-800 dark:bg-white/[0.03] sm:px-6 w-full">
          {/* Search Bar */}
          <div className="mb-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="w-full sm:w-64">
                <SearchInput
                  value={searchQuery}
                  onChange={setSearchQuery}
                  placeholder="Search users by name, email, or role..."
                />
              </div>
              <div className="text-sm text-gray-600">
                Total users:{" "}
                <span className="font-semibold">{searchedUsers.length}</span>
              </div>
            </div>
          </div>

          {loading && <div className="p-4 text-center">Loading users...</div>}
          {error && (
            <div className="p-4 text-red-500 text-center">Error: {error}</div>
          )}
          {!loading && !error && userList.length === 0 && (
            <div className="p-4 text-center text-gray-500">No users found</div>
          )}

          {!loading &&
            !error &&
            userList.length > 0 &&
            searchedUsers.length === 0 && (
              <div className="p-4 text-center text-gray-500">
                No users match your search criteria
              </div>
            )}

          {!loading && !error && paginatedUsers.length > 0 && (
            <>
              <div className="w-full overflow-x-auto px-2 sm:px-0 table-scroll">
                <Table className="min-w-[700px] sm:min-w-full">
                  <TableHeader className="border-gray-100 dark:border-gray-800 border-y">
                    <TableRow>
                      <TableCell
                        isHeader
                        className="py-3 px-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                      >
                        Name
                      </TableCell>
                      <TableCell
                        isHeader
                        className="py-3 px-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                      >
                        Email
                      </TableCell>
                      <TableCell
                        isHeader
                        className="py-3 px-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                      >
                        Phone
                      </TableCell>
                      <TableCell
                        isHeader
                        className="py-3 px-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                      >
                        Role
                      </TableCell>
                      <TableCell
                        isHeader
                        className="py-3 px-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                      >
                        Status
                      </TableCell>
                      <TableCell
                        isHeader
                        className="py-3 px-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                      >
                        Actions
                      </TableCell>
                    </TableRow>
                  </TableHeader>

                  <TableBody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {paginatedUsers.map((user) => {
                      const canEdit = canEditUser(user);

                      return (
                        <TableRow key={user._id}>
                          <TableCell className="py-3 px-3 text-gray-800 text-theme-sm dark:text-gray-300 whitespace-nowrap font-medium">
                            {user.fullName || "-"}
                          </TableCell>
                          <TableCell className="py-3 px-3 text-gray-600 text-theme-sm dark:text-gray-400 whitespace-nowrap">
                            {user.email || "-"}
                          </TableCell>
                          <TableCell className="py-3 px-3 text-gray-600 text-theme-sm dark:text-gray-400 whitespace-nowrap">
                            {user.phone || "-"}
                          </TableCell>
                          <TableCell className="py-3 px-3 text-gray-600 text-theme-sm dark:text-gray-400 whitespace-nowrap">
                            <Badge size="sm" color={roleColor(user.role)}>
                              {user.role || "Staff"}
                            </Badge>
                          </TableCell>
                          <TableCell className="py-3 px-3 text-gray-600 text-theme-sm dark:text-gray-400 whitespace-nowrap">
                            <Badge size="sm" color={statusColor(user.status)}>
                              {user.status || "inactive"}
                            </Badge>
                          </TableCell>
                          <TableCell className="py-3 px-3 text-theme-sm whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              {/* View button */}
                              <button
                                onClick={() => handleView(user._id)}
                                className="icon-btn hover:text-blue-600"
                                aria-label="View user details"
                                title="View user details"
                              >
                                <EyeIcon className="w-4 h-4 sm:w-5 sm:h-5 fill-gray-500 dark:fill-gray-400 hover:fill-blue-600" />
                              </button>

                              {/* Edit button */}
                              <button
                                onClick={() => handleEdit(user._id)}
                                className={`icon-btn ${
                                  !canEdit
                                    ? "cursor-not-allowed opacity-50"
                                    : "hover:text-blue-600"
                                }`}
                                aria-label="Edit user"
                                disabled={!canEdit}
                                title={
                                  !canEdit
                                    ? "You don't have permission to edit this user"
                                    : "Edit user"
                                }
                              >
                                <PencilIcon className="w-4 h-4 sm:w-5 sm:h-5 fill-gray-500 dark:fill-gray-400 hover:fill-blue-600" />
                              </button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              {searchedUsers.length > 0 && (
                <div className="mt-6 border-t border-gray-200 pt-4">
                  <PaginationWithText
                    currentPage={currentPage}
                    totalPages={totalPages}
                    totalItems={searchedUsers.length}
                    itemsPerPage={10}
                    onPageChange={handlePageChange}
                  />
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
