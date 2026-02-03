/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { getAllItineraries, Itinerary } from "../../api/itinerary.api";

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
 * ItineraryList - same UI / UX as ActivitiesList
 * - Edit allowed for SuperAdmin / Admin / Staff (draft only)
 * - View allowed for everyone
 */
export default function ItineraryList() {
  const [list, setList] = useState<Itinerary[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  useToast();

  // normalize role
  const role = currentUser?.role ? String(currentUser.role).toLowerCase() : "";
  const canEdit = ["superadmin", "admin", "staff"].includes(role);

  const loadList = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const data = await getAllItineraries();
      // filter out deleted if backend returns them (defensive)
      const filtered = (data ?? []).filter(
        (i: Itinerary) => (i.status ?? "draft") !== "deleted",
      );
      setList(filtered);
    } catch (err: unknown) {
      console.error("Failed to load itineraries:", err);
      setError(
        err instanceof Error ? err.message : "Failed to load itineraries",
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
      case "booked":
      case "confirmed":
        return "warning";
      default:
        return "primary";
    }
  }

  const handleEdit = (id: string) => {
    navigate(`/admin-dashboard/itinerary/edit/${id}`);
  };

  if (loading)
    return <div className="p-4 text-center">Loading itineraries...</div>;
  if (error)
    return <div className="p-4 text-red-500 text-center">Error: {error}</div>;
  if (!list.length)
    return (
      <div className="p-4 text-center text-gray-500">No itineraries found</div>
    );

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white px-4 pb-3 pt-4 dark:border-gray-800 dark:bg-white/[0.03] sm:px-6 w-full">
      <div className="flex flex-col gap-2 mb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
            Itinerary List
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
                {" "}
                Itinerary ID
              </TableCell>
              <TableCell
                isHeader
                className="py-3 px-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
              >
                {" "}
                Destination
              </TableCell>
              <TableCell
                isHeader
                className="py-3 px-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
              >
                {" "}
                Cities
              </TableCell>
              <TableCell
                isHeader
                className="py-3 px-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
              >
                {" "}
                Total Days
              </TableCell>
              <TableCell
                isHeader
                className="py-3 px-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
              >
                {" "}
                Total Cost
              </TableCell>
              <TableCell
                isHeader
                className="py-3 px-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
              >
                {" "}
                Status
              </TableCell>
              <TableCell
                isHeader
                className="py-3 px-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
              >
                {" "}
                Actions
              </TableCell>
            </TableRow>
          </TableHeader>

          <TableBody className="divide-y divide-gray-100 dark:divide-gray-800">
            {list.map((it) => {
              const destinationName =
                typeof it.destination === "object"
                  ? ((it.destination as any)?.name ?? "—")
                  : "—";

              const cityNames = Array.isArray(it.cities)
                ? it.cities
                    .map((c: any) =>
                      typeof c === "object" ? c.name : undefined,
                    )
                    .filter(Boolean)
                    .join(", ")
                : undefined;

              return (
                <TableRow key={it._id}>
                  <TableCell className="py-3 px-3 text-gray-800 text-theme-sm dark:text-gray-300 whitespace-nowrap font-medium">
                    {it.itineraryId || "—"}
                  </TableCell>

                  <TableCell className="py-3 px-3 text-gray-800 text-theme-sm dark:text-gray-300 whitespace-nowrap">
                    {destinationName}
                  </TableCell>

                  <TableCell className="py-3 px-3 text-gray-600 text-theme-sm dark:text-gray-400 whitespace-nowrap">
                    {cityNames ? (
                      <div className="max-w-xs truncate">{cityNames}</div>
                    ) : (
                      <div>{it.cities?.length ?? 0} cities</div>
                    )}
                  </TableCell>

                  <TableCell className="py-3 px-3 text-gray-800 text-theme-sm dark:text-gray-300 whitespace-nowrap">
                    {it.totalDays ?? "—"}
                  </TableCell>

                  <TableCell className="py-3 px-3 text-gray-800 text-theme-sm dark:text-gray-300 whitespace-nowrap font-medium">
                    ₹{(it.totalCost ?? 0).toLocaleString("en-IN")}
                  </TableCell>

                  <TableCell className="py-3 px-3 text-gray-800 text-theme-sm dark:text-gray-300 whitespace-nowrap">
                    <Badge size="sm" color={statusBadgeColor(it.status)}>
                      {it.status || "draft"}
                    </Badge>
                  </TableCell>

                  <TableCell className="py-3 px-3 text-theme-sm whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      {canEdit && it.status === "draft" && (
                        <button
                          onClick={() => handleEdit(it._id!)}
                          className="icon-btn hover:text-green-600"
                          title="Edit itinerary"
                        >
                          <PencilIcon className="w-4 h-4 fill-gray-500" />
                        </button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
