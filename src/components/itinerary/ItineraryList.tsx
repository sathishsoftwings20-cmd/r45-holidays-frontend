/* eslint-disable @typescript-eslint/no-explicit-any */
// src/components/itinerary/ItineraryList.tsx
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";

// API & types
import {
  getAllItineraries,
  deleteItinerary,
  Itinerary,
  ItineraryStatus,
} from "../../api/itinerary.api";
import { getAllUsers } from "../../api/user.api";
import { getAllCities } from "../../api/cities.api";

// UI components
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../ui/table";
import Badge from "../ui/badge/Badge";
import SearchInput from "../ui/search/SearchInput";
import PaginationWithText from "../ui/pagination/PaginationWithText";
import { usePagination } from "../ui/pagination/usePagination";
import { useSearch } from "../ui/search/useSearch";

// Icons
import { PencilIcon, TrashBinIcon, TaskIcon, EyeIcon } from "../../icons";

export default function ItineraryList() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { user: currentUser } = useAuth();

  // Permission: only admins/staff can edit/delete
  const role = currentUser?.role ? String(currentUser.role).toLowerCase() : "";
  const canEdit = ["superadmin", "admin", "staff"].includes(role);

  // State
  const [itineraries, setItineraries] = useState<Itinerary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Lookup maps for display names
  const [usersMap, setUsersMap] = useState<
    Record<string, { name: string; phone?: string }>
  >({});
  const [destinationsMap, setDestinationsMap] = useState<
    Record<string, string>
  >({});

  // ---------- Load itineraries and auxiliary data ----------
  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const itineraryData = await getAllItineraries();
      setItineraries(itineraryData || []);

      const [users, cities] = await Promise.allSettled([
        getAllUsers(),
        getAllCities(),
      ]);

      if (users.status === "fulfilled") {
        const uMap: Record<string, { name: string; phone?: string }> = {};
        users.value.forEach((u: any) => {
          uMap[u._id] = {
            name: u.fullName,
            phone: u.phone,
          };
        });
        setUsersMap(uMap);
      }

      if (cities.status === "fulfilled") {
        const dMap: Record<string, string> = {};
        cities.value.forEach((c: any) => {
          if (typeof c.destination === "object" && c.destination?._id) {
            dMap[c.destination._id] = c.destination.name;
          }
        });
        setDestinationsMap(dMap);
      }
    } catch (err: any) {
      console.error("❌ Failed to load itineraries:", err);

      let userMessage = "Could not load itineraries";
      const status = err?.response?.status;
      const serverMsg =
        err?.response?.data?.message || err?.response?.data?.error;

      if (status === 401) {
        userMessage = "Session expired. Please log in again.";
        navigate("/signin");
      } else if (status === 403) {
        userMessage = "You don't have permission to view itineraries.";
      } else if (status === 404) {
        userMessage = "Itinerary endpoint not found.";
      } else if (serverMsg) {
        userMessage = serverMsg;
      }

      setError(userMessage);
      showToast({ variant: "error", title: "Error", message: userMessage });
    } finally {
      setLoading(false);
    }
  }, [showToast, navigate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ---------- SAFE HELPER FUNCTIONS (fixed) ----------
  // Memoize helper functions with useCallback
  const getUserName = useCallback(
    (
      user: string | { _id: string; fullName?: string; email?: string } | null,
    ): string => {
      if (!user) return "N/A";
      if (typeof user === "object") {
        return user.fullName || user.email || user._id || "N/A";
      }
      return usersMap[user]?.name || user;
    },
    [usersMap],
  );

  const getUserPhone = useCallback(
    (user: string | { _id: string; phone?: string } | null): string => {
      if (!user) return "";
      if (typeof user === "object") {
        return user.phone || "";
      }
      return usersMap[user]?.phone || "";
    },
    [usersMap],
  );

  const getDestinationName = useCallback(
    (dest: string | { _id: string; name: string } | null): string => {
      if (!dest) return "N/A";
      if (typeof dest === "object") {
        return dest.name || "N/A";
      }
      return destinationsMap[dest] || dest;
    },
    [destinationsMap],
  );

  // Then in enrichedItineraries, include them in the dependency array
  const enrichedItineraries = useMemo(() => {
    return itineraries.map((it) => ({
      ...it,
      _searchableUserName: getUserName(it.user).toLowerCase(),
      _searchableUserPhone: getUserPhone(it.user).toLowerCase(),
      _searchableDestinationName: getDestinationName(
        it.destination,
      ).toLowerCase(),
    }));
  }, [itineraries, getUserName, getUserPhone, getDestinationName]);

  // ---------- Status badge color ----------
  function statusBadgeColor(
    status: ItineraryStatus,
  ): "success" | "primary" | "warning" | "error" {
    switch (status) {
      case "confirmed":
        return "success";
      case "booked":
        return "primary";
      case "draft":
        return "warning";
      default:
        return "primary";
    }
  }

  // ---------- Search & Pagination ----------
  const {
    searchQuery,
    setSearchQuery,
    filteredData: searchedItineraries,
  } = useSearch({
    data: enrichedItineraries,
    searchFields: [
      "itineraryId",
      "departureCity",
      "selectedPackage",
      "status",
      "_searchableUserName",
      "_searchableUserPhone",
      "_searchableDestinationName",
    ],
    debounceDelay: 300,
  });

  const {
    currentPage,
    totalPages,
    currentItems: paginatedItineraries,
    setCurrentPage,
  } = usePagination({
    data: searchedItineraries,
    itemsPerPage: 10,
  });

  // ---------- Actions ----------
  const handleView = (id: string) => {
    navigate(`/admin-dashboard/itineraries/view/${id}`);
  };

  const handleEdit = (id: string) => {
    navigate(`/admin-dashboard/itineraries/edit/${id}`);
  };

  const handleDelete = async (id: string, itineraryId: string) => {
    if (
      !window.confirm(
        `Are you sure you want to delete itinerary ${itineraryId}?`,
      )
    ) {
      return;
    }
    try {
      setLoading(true);
      await deleteItinerary(id);
      showToast({
        variant: "success",
        title: "Deleted",
        message: `Itinerary ${itineraryId} deleted successfully.`,
      });
      await loadData(); // refresh list
    } catch (err: any) {
      showToast({
        variant: "error",
        title: "Delete failed",
        message: err.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleNew = () => {
    navigate("/admin-dashboard/itineraries/new");
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  // ---------- Format currency ----------
  const formatINR = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  // ---------- Render ----------
  return (
    <div className="max-w-7xl mx-auto">
      {/* Gradient Header */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-6 mb-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 rounded-lg bg-blue-100">
            <TaskIcon className="w-6 h-6 text-blue-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900">
            Itinerary Management
          </h2>
        </div>
        <p className="text-gray-600">
          View and manage all itineraries. You can edit, confirm, or review
          details.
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
                  placeholder="Search by ID, user, phone, destination, status..."
                  className="w-full"
                />
              </div>
              <div className="flex items-center gap-4">
                <div className="text-sm text-gray-600">
                  Total itineraries:{" "}
                  <span className="font-semibold">
                    {searchedItineraries.length}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Loading state */}
          {loading && (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <span className="ml-3 text-gray-600">Loading itineraries...</span>
            </div>
          )}

          {/* Error state */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4">
              <div className="text-red-600 font-medium">Error</div>
              <div className="text-red-500 mt-1">{error}</div>
            </div>
          )}

          {/* No data */}
          {!loading && !error && itineraries.length === 0 && (
            <div className="text-center py-12 border-2 border-dashed border-gray-300 rounded-2xl bg-gray-50">
              <div className="text-gray-500 text-lg mb-2">
                No itineraries found
              </div>
              <div className="text-gray-400 text-sm">
                Create your first itinerary to get started
              </div>
              {canEdit && (
                <button
                  onClick={handleNew}
                  className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  + New Itinerary
                </button>
              )}
            </div>
          )}

          {/* No search results */}
          {!loading &&
            !error &&
            itineraries.length > 0 &&
            searchedItineraries.length === 0 && (
              <div className="text-center py-12 border-2 border-dashed border-gray-300 rounded-2xl bg-gray-50">
                <div className="text-gray-500 text-lg mb-2">
                  No itineraries match your search
                </div>
                <div className="text-gray-400 text-sm">
                  Try different search terms
                </div>
              </div>
            )}

          {/* Table */}
          {!loading && !error && paginatedItineraries.length > 0 && (
            <>
              <div className="w-full overflow-x-auto px-2 sm:px-0 table-scroll">
                <Table className="min-w-[1200px] lg:min-w-full">
                  <TableHeader className="border-gray-100 dark:border-gray-800 border-y">
                    <TableRow>
                      <TableCell
                        isHeader
                        className="py-3 px-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                      >
                        Itinerary ID
                      </TableCell>
                      <TableCell
                        isHeader
                        className="py-3 px-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                      >
                        User
                      </TableCell>
                      <TableCell
                        isHeader
                        className="py-3 px-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                      >
                        Destination
                      </TableCell>
                      <TableCell
                        isHeader
                        className="py-3 px-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                      >
                        Departure
                      </TableCell>
                      <TableCell
                        isHeader
                        className="py-3 px-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                      >
                        Total Cost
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
                    {paginatedItineraries.map((itinerary) => {
                      const canModify =
                        canEdit && itinerary.status !== "booked";

                      return (
                        <TableRow key={itinerary._id}>
                          {/* Itinerary ID */}
                          <TableCell className="py-3 px-3 text-gray-600 text-theme-sm dark:text-gray-400 whitespace-nowrap">
                            {itinerary.itineraryId}
                          </TableCell>

                          {/* User Name */}
                          <TableCell className="py-3 px-3 text-gray-600 text-theme-sm dark:text-gray-400 whitespace-nowrap">
                            {getUserName(itinerary.user)}
                          </TableCell>

                          {/* Destination */}
                          <TableCell className="py-3 px-3 text-gray-600 text-theme-sm dark:text-gray-400 whitespace-nowrap">
                            {getDestinationName(itinerary.destination)}
                          </TableCell>

                          {/* Departure */}
                          <TableCell className="py-3 px-3 text-gray-600 text-theme-sm dark:text-gray-400 whitespace-nowrap">
                            {itinerary.departureCity}
                            <br />
                            <span className="text-xs text-gray-400">
                              {new Date(
                                itinerary.departureDate,
                              ).toLocaleDateString()}
                            </span>
                          </TableCell>

                          {/* Total Cost */}
                          <TableCell className="py-3 px-3 text-gray-600 text-theme-sm dark:text-gray-400 whitespace-nowrap font-semibold">
                            {formatINR(itinerary.pricing.totalCost)}
                          </TableCell>

                          {/* Status */}
                          <TableCell className="py-3 px-3 text-gray-600 text-theme-sm dark:text-gray-400 whitespace-nowrap">
                            <Badge
                              size="sm"
                              color={statusBadgeColor(itinerary.status)}
                            >
                              {itinerary.status}
                            </Badge>
                          </TableCell>

                          {/* Created Date */}
                          <TableCell className="py-3 px-3 text-gray-600 text-theme-sm dark:text-gray-400 whitespace-nowrap">
                            {new Date(itinerary.createdAt).toLocaleDateString()}
                          </TableCell>

                          {/* Actions */}
                          <TableCell className="py-3 px-3 text-theme-sm whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              {/* View button */}
                              <button
                                onClick={() => handleView(itinerary._id)}
                                className="icon-btn hover:text-blue-600"
                                title="View itinerary details"
                              >
                                <EyeIcon className="w-4 h-4 fill-gray-500 hover:fill-blue-600" />
                              </button>

                              {canModify && (
                                <button
                                  onClick={() => handleEdit(itinerary._id)}
                                  className="icon-btn hover:text-blue-600"
                                  title="Edit itinerary"
                                >
                                  <PencilIcon className="w-4 h-4 fill-gray-500 hover:fill-blue-600" />
                                </button>
                              )}
                              {canModify && (
                                <button
                                  onClick={() =>
                                    handleDelete(
                                      itinerary._id,
                                      itinerary.itineraryId,
                                    )
                                  }
                                  className="icon-btn hover:text-red-600"
                                  title="Delete itinerary"
                                >
                                  <TrashBinIcon className="w-4 h-4 fill-gray-500 hover:fill-red-600" />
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

              {/* Pagination */}
              {searchedItineraries.length > 0 && (
                <div className="mt-6 border-t border-gray-200 pt-4">
                  <PaginationWithText
                    currentPage={currentPage}
                    totalPages={totalPages}
                    totalItems={searchedItineraries.length}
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
