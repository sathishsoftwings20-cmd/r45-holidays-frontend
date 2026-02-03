/* eslint-disable @typescript-eslint/no-explicit-any */
// src/components/user/CitiesList.tsx
import { useCallback, useEffect, useState } from "react";
import { getAllCities } from "../../api/cities.api";

import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../ui/table";
import Badge from "../ui/badge/Badge";
import { PencilIcon } from "../../icons";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";

/**
 * CitiesList component
 * - Shows cities table
 * - Edit: SuperAdmin | Admin | Staff
 * - Delete removed (use status to manage draft/deleted)
 */
export default function CitiesList() {
  const [list, setList] = useState<any[]>([]);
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

      const data = await getAllCities();

      // ✅ exclude deleted cities
      const filtered = (data ?? []).filter(
        (city: any) => city.status !== "deleted",
      );

      setList(filtered);
    } catch (err: unknown) {
      console.error("Failed to load cities:", err);
      setError(err instanceof Error ? err.message : "Failed to load cities");
      setList([]);
    } finally {
      setLoading(false);
    }
  }, []);

  console.log("CitiesList: list =", list);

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
      case "pricey":
        return "warning";
      case "affordable":
        return "primary";
      default:
        return "primary";
    }
  }

  const handleEdit = (id: string) => {
    navigate(`/admin-dashboard/cities/edit/${id}`);
  };

  if (loading) return <div className="p-4 text-center">Loading cities...</div>;
  if (error)
    return <div className="p-4 text-red-500 text-center">Error: {error}</div>;
  if (!list.length)
    return <div className="p-4 text-center text-gray-500">No cities found</div>;

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white px-4 pb-3 pt-4 dark:border-gray-800 dark:bg-white/[0.03] sm:px-6 w-full">
      <div className="flex flex-col gap-2 mb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
            Citiess List
          </h3>
        </div>
      </div>

      <div className="w-full overflow-x-auto px-2 sm:px-0 table-scroll">
        <Table className="min-w-[700px] sm:min-w-full">
          <TableHeader className="border-gray-100 dark:border-gray-800 border-y">
            <TableRow>
              <TableCell
                isHeader
                className="py-3 px-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
              >
                City Name
              </TableCell>
              <TableCell
                isHeader
                className="py-3 px-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
              >
                Destination Name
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
            {list.map((city) => (
              <TableRow key={city._id}>
                {/* City Name */}
                <TableCell className="py-3 px-3 text-gray-800 text-theme-sm dark:text-gray-300 whitespace-nowrap font-medium">
                  {city.name || "-"}
                </TableCell>

                {/* Destination Name */}
                <TableCell className="py-3 px-3 text-gray-600 text-theme-sm dark:text-gray-400 whitespace-nowrap">
                  {typeof city.destination === "object"
                    ? (city.destination?.name ?? "—")
                    : "-"}
                </TableCell>
                {/* Badge */}
                <TableCell className="py-3 px-3 text-gray-600 text-theme-sm dark:text-gray-400 whitespace-nowrap">
                  <Badge size="sm" color={statusBadgeColor(city.badge)}>
                    {city.badge || "Affordable"}
                  </Badge>
                </TableCell>

                {/* Status */}
                <TableCell className="py-3 px-3 text-gray-600 text-theme-sm dark:text-gray-400 whitespace-nowrap">
                  <Badge size="sm" color={statusBadgeColor(city.status)}>
                    {city.status || "draft"}
                  </Badge>
                </TableCell>

                {/* Actions */}
                <TableCell className="py-3 px-3 text-theme-sm whitespace-nowrap">
                  <div className="inline-flex items-center gap-2">
                    <button
                      onClick={() => handleEdit(city._id)}
                      disabled={!canEdit}
                      className={`icon-btn ${
                        !canEdit
                          ? "cursor-not-allowed opacity-50"
                          : "hover:text-blue-600"
                      }`}
                      title={
                        !canEdit
                          ? "You don't have permission to edit"
                          : "Edit city"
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
