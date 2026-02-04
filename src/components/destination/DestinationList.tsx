// src/components/user/DestinationList.tsx
import { useCallback, useEffect, useState } from "react";
import { getAllDestinations, User } from "../../api/destination.api";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../ui/table";
import Badge from "../ui/badge/Badge";
import { PencilIcon, BoxCubeIcon } from "../../icons";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";

/**
 * DestinationList component
 * - Shows destinations table
 * - Edit: SuperAdmin | Admin | Staff
 * - Delete removed (use status to manage draft/deleted)
 */
export default function DestinationList() {
  const [list, setList] = useState<User[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  useToast();

  // Normalize role to avoid case mismatches ("SuperAdmin" vs "superadmin")
  const role = currentUser?.role ? String(currentUser.role).toLowerCase() : "";

  const canEdit = ["superadmin", "admin", "staff"].includes(role);

  const loadList = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const data = await getAllDestinations();
      // Filter out deleted destinations here
      const filteredData = (data ?? []).filter(
        (dest) => (dest.status || "published").toLowerCase() !== "deleted",
      );
      setList(filteredData);
    } catch (err: unknown) {
      console.error("Failed to load destinations:", err);
      setError(
        err instanceof Error ? err.message : "Failed to load destinations",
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
  function badgeColor(badge?: string) {
    switch ((badge || "").toLowerCase()) {
      case "in season":
        return "success";
      case "honeymoon":
        return "warning";
      case "family":
        return "primary";
      case "trending":
        return "info";
      default:
        return "success";
    }
  }

  const handleEdit = (id: string) => {
    navigate(`/admin-dashboard/destinations/edit/${id}`);
  };

  return (
    <div className="max-w-7xl mx-auto">
      {/* Gradient Header - Same style as other components */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-6 mb-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 rounded-lg bg-blue-100">
            <BoxCubeIcon className="w-6 h-6 text-blue-600" />
          </div>

          <h2 className="text-2xl font-bold text-gray-900">
            Destination Management
          </h2>
        </div>

        <p className="text-gray-600">
          View and manage all destinations. You can edit destinations based on
          your permissions.
        </p>
      </div>

      <div className="grid lg:grid-cols-1 gap-6">
        {loading && (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span className="ml-3 text-gray-600">Loading destinations...</span>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4">
            <div className="text-red-600 font-medium">Error</div>
            <div className="text-red-500 mt-1">{error}</div>
          </div>
        )}

        {!loading && !error && list.length === 0 && (
          <div className="text-center py-12 border-2 border-dashed border-gray-300 rounded-2xl bg-gray-50">
            <div className="text-gray-500 text-lg mb-2">
              No destinations found
            </div>
            <div className="text-gray-400 text-sm">
              Create your first destination to get started
            </div>
          </div>
        )}

        {!loading && !error && list.length > 0 && (
          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white px-4 pb-3 pt-4 dark:border-gray-800 dark:bg-white/[0.03] sm:px-6 w-full">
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
                      Badge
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
                  {list.map((dest) => (
                    <TableRow key={dest._id}>
                      <TableCell className="py-3 px-3 text-gray-800 text-theme-sm dark:text-gray-300 whitespace-nowrap font-medium">
                        {dest.name || "-"}
                      </TableCell>
                      <TableCell className="py-3 px-3 text-gray-600 text-theme-sm dark:text-gray-400 whitespace-nowrap">
                        <Badge size="sm" color={badgeColor(dest.badge)}>
                          {dest.badge || "In Season"}
                        </Badge>
                      </TableCell>

                      <TableCell className="py-3 px-3 text-gray-600 text-theme-sm dark:text-gray-400 whitespace-nowrap">
                        <Badge size="sm" color={statusBadgeColor(dest.status)}>
                          {dest.status || "Published"}
                        </Badge>
                      </TableCell>

                      <TableCell className="py-3 px-3 text-theme-sm whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {/* Edit (visible to allowed roles) */}
                          <button
                            onClick={() => handleEdit(dest._id)}
                            disabled={!canEdit}
                            className={`icon-btn ${
                              !canEdit
                                ? "cursor-not-allowed opacity-50"
                                : "hover:text-blue-600"
                            }`}
                            title={
                              !canEdit
                                ? "You don't have permission to edit"
                                : "Edit destination"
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
        )}
      </div>
    </div>
  );
}
