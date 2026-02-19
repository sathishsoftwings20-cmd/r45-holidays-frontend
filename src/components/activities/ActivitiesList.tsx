// src/components/activities/ActivitiesList.tsx
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getAllActivities, Activity } from "../../api/activities.api";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../ui/table";
import Badge from "../ui/badge/Badge";
import { PencilIcon, TaskIcon, EyeIcon } from "../../icons"; // added EyeIcon
import { useAuth } from "../../context/AuthContext";
import SearchInput from "../ui/search/SearchInput";
import PaginationWithText from "../ui/pagination/PaginationWithText";
import { usePagination } from "../ui/pagination/usePagination";
import { useSearch } from "../ui/search/useSearch";

export default function ActivitiesList() {
  const [activityList, setActivityList] = useState<Activity[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const navigate = useNavigate();
  const { user: currentUser } = useAuth();

  const role = currentUser?.role ? String(currentUser.role).toLowerCase() : "";
  const canEdit = ["superadmin", "admin", "staff"].includes(role);

  // Use search hook
  const {
    searchQuery,
    setSearchQuery,
    filteredData: searchedActivities,
  } = useSearch({
    data: activityList,
    searchFields: ["name", "status"],
    debounceDelay: 300,
  });

  // Use pagination hook
  const {
    currentPage,
    totalPages,
    currentItems: paginatedActivities,
    setCurrentPage,
  } = usePagination({
    data: searchedActivities,
    itemsPerPage: 10,
  });

  const loadActivities = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const data = await getAllActivities();
      const filtered = (data ?? [])
        .filter(
          (activity: Activity) => (activity.status ?? "draft") !== "deleted",
        )
        .map((activity) => ({
          ...activity,
          cityName:
            typeof activity.city === "object" && activity.city
              ? activity.city.name || ""
              : "",
        }));

      setActivityList(filtered);
    } catch (err: unknown) {
      console.error("Failed to load activities:", err);
      setError(
        err instanceof Error ? err.message : "Failed to load activities",
      );
      setActivityList([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadActivities();
  }, [loadActivities]);

  function statusBadgeColor(status?: string) {
    switch ((status || "").toLowerCase()) {
      case "published":
        return "success";
      case "draft":
        return "primary";
      case "deleted":
        return "warning";
      default:
        return "primary";
    }
  }

  const handleView = (id: string) => {
    navigate(`/admin-dashboard/activities/view/${id}`);
  };

  const handleEdit = (id: string) => {
    navigate(`/admin-dashboard/activities/edit/${id}`);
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
            <TaskIcon className="w-6 h-6 text-blue-600" />
          </div>

          <h2 className="text-2xl font-bold text-gray-900">
            Activity Management
          </h2>
        </div>

        <p className="text-gray-600">
          View and manage all activities. You can edit activities based on your
          permissions.
        </p>
      </div>

      <div className="grid lg:grid-cols-1 gap-6">
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white px-4 pb-3 pt-4 dark:border-gray-800 dark:bg-white/[0.03] sm:px-6 w-full">
          {/* Search Bar */}
          <div className="mb-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="w-full sm:w-80">
                <SearchInput
                  value={searchQuery}
                  onChange={setSearchQuery}
                  placeholder="Search activities by name, type, city..."
                  className="w-full"
                />
              </div>
              <div className="flex items-center gap-4">
                <div className="text-sm text-gray-600">
                  Total activities:{" "}
                  <span className="font-semibold">
                    {searchedActivities.length}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {loading && (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <span className="ml-3 text-gray-600">Loading activities...</span>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4">
              <div className="text-red-600 font-medium">Error</div>
              <div className="text-red-500 mt-1">{error}</div>
            </div>
          )}

          {!loading && !error && activityList.length === 0 && (
            <div className="text-center py-12 border-2 border-dashed border-gray-300 rounded-2xl bg-gray-50">
              <div className="text-gray-500 text-lg mb-2">
                No activities found
              </div>
              <div className="text-gray-400 text-sm">
                Create your first activity to get started
              </div>
            </div>
          )}

          {!loading &&
            !error &&
            activityList.length > 0 &&
            searchedActivities.length === 0 && (
              <div className="text-center py-12 border-2 border-dashed border-gray-300 rounded-2xl bg-gray-50">
                <div className="text-gray-500 text-lg mb-2">
                  No activities match your search
                </div>
                <div className="text-gray-400 text-sm">
                  Try different search terms
                </div>
              </div>
            )}

          {!loading && !error && paginatedActivities.length > 0 && (
            <>
              <div className="w-full overflow-x-auto px-2 sm:px-0 table-scroll">
                <Table className="min-w-[900px] sm:min-w-full">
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
                        City
                      </TableCell>
                      <TableCell
                        isHeader
                        className="py-3 px-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                      >
                        Price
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
                        Created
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
                    {paginatedActivities.map((activity) => (
                      <TableRow key={activity._id}>
                        <TableCell className="py-3 px-3 text-gray-800 text-theme-sm dark:text-gray-300 whitespace-nowrap font-medium">
                          {activity.name || "-"}
                        </TableCell>

                        <TableCell className="py-3 px-3 text-gray-600 text-theme-sm dark:text-gray-400 whitespace-nowrap">
                          {typeof activity.city === "object" &&
                          activity.city ? (
                            <div className="flex flex-col">
                              {activity.city.name || "—"}
                            </div>
                          ) : (
                            <span className="text-gray-400">—</span>
                          )}
                        </TableCell>

                        <TableCell className="py-3 px-3 text-gray-800 text-theme-sm dark:text-gray-300 whitespace-nowrap font-medium">
                          ₹{(activity.price ?? 0).toLocaleString("en-IN")}
                        </TableCell>

                        <TableCell className="py-3 px-3 text-gray-800 text-theme-sm dark:text-gray-300 whitespace-nowrap font-medium">
                          <Badge
                            size="sm"
                            color={statusBadgeColor(activity.status)}
                          >
                            {activity.status || "draft"}
                          </Badge>
                        </TableCell>

                        <TableCell className="py-3 px-3 text-gray-600 text-theme-sm dark:text-gray-400 whitespace-nowrap">
                          {activity.createdAt
                            ? new Date(activity.createdAt).toLocaleDateString()
                            : "-"}
                        </TableCell>

                        <TableCell className="py-3 px-3 text-theme-sm whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            {/* View button */}
                            <button
                              onClick={() => handleView(activity._id)}
                              className="icon-btn hover:text-blue-600"
                              aria-label="View activity details"
                              title="View activity details"
                            >
                              <EyeIcon className="w-4 h-4 fill-gray-500 hover:fill-blue-600" />
                            </button>
                            {/* Edit button */}
                            <button
                              onClick={() => handleEdit(activity._id)}
                              disabled={!canEdit}
                              className={`icon-btn ${
                                !canEdit
                                  ? "cursor-not-allowed opacity-50"
                                  : "hover:text-blue-600"
                              }`}
                              title={
                                !canEdit
                                  ? "You don't have permission to edit"
                                  : "Edit activity"
                              }
                            >
                              <PencilIcon className="w-4 h-4 fill-gray-500 hover:fill-blue-600" />
                            </button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              {searchedActivities.length > 0 && (
                <div className="mt-6 border-t border-gray-200 pt-4">
                  <PaginationWithText
                    currentPage={currentPage}
                    totalPages={totalPages}
                    totalItems={searchedActivities.length}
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
