/* eslint-disable @typescript-eslint/no-explicit-any */
// src/components/booking/BookingList.tsx
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getAllBookings, Booking } from "../../api/booking.api";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../ui/table";
import Badge from "../ui/badge/Badge";
import { PencilIcon, TaskIcon, EyeIcon } from "../../icons";
import { useAuth } from "../../context/AuthContext";
import SearchInput from "../ui/search/SearchInput";
import PaginationWithText from "../ui/pagination/PaginationWithText";
import { usePagination } from "../ui/pagination/usePagination";
import { useSearch } from "../ui/search/useSearch";

// Define an extended type for Booking with computed fields
interface BookingWithComputedFields extends Booking {
  customerName?: string;
  itineraryName?: string;
}

export default function BookingList() {
  const [bookingList, setBookingList] = useState<BookingWithComputedFields[]>(
    [],
  );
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
    filteredData: searchedBookings,
  } = useSearch<BookingWithComputedFields>({
    data: bookingList,
    searchFields: ["bookingId", "bookingStatus", "paymentStatus"],
    debounceDelay: 300,
  });

  // Use pagination hook
  const {
    currentPage,
    totalPages,
    currentItems: paginatedBookings,
    setCurrentPage,
  } = usePagination<BookingWithComputedFields>({
    data: searchedBookings,
    itemsPerPage: 10,
  });

  const loadBookings = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const data = await getAllBookings();

      // Transform data for better display and search
      const transformed = (data ?? []).map(
        (booking): BookingWithComputedFields => ({
          ...booking,
          itineraryName:
            typeof booking.itinerary === "object" && booking.itinerary
              ? (booking.itinerary as any).itineraryId ||
                (booking.itinerary as any).name ||
                ""
              : "",
        }),
      );

      setBookingList(transformed);
    } catch (err: unknown) {
      console.error("Failed to load bookings:", err);
      setError(err instanceof Error ? err.message : "Failed to load bookings");
      setBookingList([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  function bookingStatusBadgeColor(status?: string) {
    switch ((status || "").toLowerCase()) {
      case "confirmed":
      case "completed":
        return "success";
      case "pending":
      case "draft":
        return "primary";
      case "cancelled":
        return "warning";
      case "failed":
        return "error";
      default:
        return "primary";
    }
  }

  function paymentStatusBadgeColor(status?: string) {
    switch ((status || "").toLowerCase()) {
      case "paid":
      case "completed":
        return "success";
      case "pending":
        return "warning";
      case "failed":
      case "cancelled":
        return "error";
      case "refunded":
        return "info";
      default:
        return "primary";
    }
  }

  const handleView = (id: string) => {
    navigate(`/admin-dashboard/bookings/view/${id}`);
  };

  const handleEdit = (id: string) => {
    navigate(`/admin-dashboard/bookings/edit/${id}`);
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
            Booking Management
          </h2>
        </div>

        <p className="text-gray-600">
          View and manage all bookings. You can edit bookings based on your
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
                  placeholder="Search bookings by ID, status..."
                  className="w-full"
                />
              </div>
              <div className="flex items-center gap-4">
                <div className="text-sm text-gray-600">
                  Total bookings:{" "}
                  <span className="font-semibold">
                    {searchedBookings.length}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {loading && (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <span className="ml-3 text-gray-600">Loading bookings...</span>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4">
              <div className="text-red-600 font-medium">Error</div>
              <div className="text-red-500 mt-1">{error}</div>
            </div>
          )}

          {!loading && !error && bookingList.length === 0 && (
            <div className="text-center py-12 border-2 border-dashed border-gray-300 rounded-2xl bg-gray-50">
              <div className="text-gray-500 text-lg mb-2">
                No bookings found
              </div>
              <div className="text-gray-400 text-sm">
                Create your first booking to get started
              </div>
            </div>
          )}

          {!loading &&
            !error &&
            bookingList.length > 0 &&
            searchedBookings.length === 0 && (
              <div className="text-center py-12 border-2 border-dashed border-gray-300 rounded-2xl bg-gray-50">
                <div className="text-gray-500 text-lg mb-2">
                  No bookings match your search
                </div>
                <div className="text-gray-400 text-sm">
                  Try different search terms
                </div>
              </div>
            )}

          {!loading && !error && paginatedBookings.length > 0 && (
            <>
              <div className="w-full overflow-x-auto px-2 sm:px-0 table-scroll">
                <Table className="min-w-[1000px] sm:min-w-full">
                  <TableHeader className="border-gray-100 dark:border-gray-800 border-y">
                    <TableRow>
                      <TableCell
                        isHeader
                        className="py-3 px-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                      >
                        Booking ID
                      </TableCell>

                      <TableCell
                        isHeader
                        className="py-3 px-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                      >
                        Total Travelers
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
                        Total USD Cost
                      </TableCell>
                      <TableCell
                        isHeader
                        className="py-3 px-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                      >
                        Booking Status
                      </TableCell>
                      <TableCell
                        isHeader
                        className="py-3 px-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                      >
                        Payment Status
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
                    {paginatedBookings.map((booking) => (
                      <TableRow key={booking._id}>
                        <TableCell className="py-3 px-3 text-gray-800 text-theme-sm dark:text-gray-300 whitespace-nowrap font-medium">
                          {booking.bookingId || "-"}
                        </TableCell>

                        <TableCell className="py-3 px-3 text-gray-800 text-theme-sm dark:text-gray-300 whitespace-nowrap font-medium">
                          {booking.totalTravelers?.toLocaleString("en-IN") ||
                            "0"}
                        </TableCell>

                        <TableCell className="py-3 px-3 text-gray-800 text-theme-sm dark:text-gray-300 whitespace-nowrap font-medium">
                          ₹{(booking.totalCost ?? 0).toLocaleString("en-IN")}
                        </TableCell>
                        <TableCell className="py-3 px-3 text-gray-800 text-theme-sm dark:text-gray-300 whitespace-nowrap font-medium">
                          ${(booking.totalCostUSD ?? 0).toFixed(2)}
                        </TableCell>
                        <TableCell className="py-3 px-3 text-gray-800 text-theme-sm dark:text-gray-300 whitespace-nowrap font-medium">
                          <Badge
                            size="sm"
                            color={bookingStatusBadgeColor(
                              booking.bookingStatus,
                            )}
                          >
                            {booking.bookingStatus || "pending"}
                          </Badge>
                        </TableCell>

                        <TableCell className="py-3 px-3 text-gray-800 text-theme-sm dark:text-gray-300 whitespace-nowrap font-medium">
                          <Badge
                            size="sm"
                            color={paymentStatusBadgeColor(
                              booking.paymentStatus,
                            )}
                          >
                            {booking.paymentStatus || "pending"}
                          </Badge>
                        </TableCell>

                        <TableCell className="py-3 px-3 text-gray-600 text-theme-sm dark:text-gray-400 whitespace-nowrap">
                          {booking.createdAt
                            ? new Date(booking.createdAt).toLocaleDateString()
                            : "-"}
                        </TableCell>

                        <TableCell className="py-3 px-3 text-theme-sm whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            {/* View button */}
                            <button
                              onClick={() => handleView(booking._id)}
                              className="icon-btn hover:text-blue-600"
                              title="View booking details"
                            >
                              <EyeIcon className="w-4 h-4 fill-gray-500 hover:fill-blue-600" />
                            </button>
                            {/* Edit button */}
                            <button
                              onClick={() => handleEdit(booking._id)}
                              disabled={!canEdit}
                              className={`icon-btn ${
                                !canEdit
                                  ? "cursor-not-allowed opacity-50"
                                  : "hover:text-blue-600"
                              }`}
                              title={
                                !canEdit
                                  ? "You don't have permission to edit"
                                  : "Edit booking"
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
              {searchedBookings.length > 0 && (
                <div className="mt-6 border-t border-gray-200 pt-4">
                  <PaginationWithText
                    currentPage={currentPage}
                    totalPages={totalPages}
                    totalItems={searchedBookings.length}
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
