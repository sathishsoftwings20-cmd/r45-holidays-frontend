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
import { PencilIcon } from "../../icons";

import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";

/**
 * ActivitiesList component
 * - Same UI as CitiesList / DestinationList
 * - Edit: SuperAdmin | Admin | Staff
 * - Delete removed (status-based)
 */
export default function ActivitiesList() {
  const [list, setList] = useState<Activity[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  useToast();

  const role = currentUser?.role ? String(currentUser.role).toLowerCase() : "";
  const canEdit = ["superadmin", "admin", "staff"].includes(role);

  const loadList = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const data = await getAllActivities();
      // exclude deleted activities
      const filtered = (data ?? []).filter(
        (a: Activity) => (a.status ?? "draft") !== "deleted",
      );
      setList(filtered);
    } catch (err: unknown) {
      console.error("Failed to load activities:", err);
      setError(
        err instanceof Error ? err.message : "Failed to load activities",
      );
      setList([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadList();
  }, [loadList]);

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

  const handleEdit = (id: string) => {
    navigate(`/admin-dashboard/activities/edit/${id}`);
  };

  if (loading)
    return <div className="p-4 text-center">Loading activities...</div>;

  if (error)
    return <div className="p-4 text-red-500 text-center">Error: {error}</div>;

  if (!list.length)
    return (
      <div className="p-4 text-center text-gray-500">No activities found</div>
    );

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white px-4 pb-3 pt-4 dark:border-gray-800 dark:bg-white/[0.03] sm:px-6 w-full">
      <div className="flex flex-col gap-2 mb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
            Activities List
          </h3>
        </div>
      </div>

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
                City / Destination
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
                Actions
              </TableCell>
            </TableRow>
          </TableHeader>

          <TableBody className="divide-y divide-gray-100 dark:divide-gray-800">
            {list.map((activity) => (
              <TableRow key={activity._id}>
                <TableCell className="py-3 px-3 text-gray-800 text-theme-sm dark:text-gray-300 whitespace-nowrap font-medium">
                  {activity.name || "-"}
                </TableCell>

                <TableCell className="py-3 px-3 text-gray-600 text-theme-sm dark:text-gray-400 whitespace-nowrap">
                  {typeof activity.city === "object" && activity.city ? (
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
                  <Badge size="sm" color={statusBadgeColor(activity.status)}>
                    {activity.status || "draft"}
                  </Badge>
                </TableCell>

                <TableCell className="py-3 px-3 text-theme-sm whitespace-nowrap">
                  <div className="inline-flex items-center gap-2">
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
    </div>
  );
}
