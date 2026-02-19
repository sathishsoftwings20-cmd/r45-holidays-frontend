// src/components/destination/DestinationList.tsx (updated)
import { useCallback, useEffect, useState } from "react";
import { getAllDestinations, Destination } from "../../api/destination.api";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../ui/table";
import Badge from "../ui/badge/Badge";
import { PencilIcon, BoxCubeIcon, EyeIcon } from "../../icons"; // ✅ added EyeIcon
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import SearchInput from "../ui/search/SearchInput";
import PaginationWithText from "../ui/pagination/PaginationWithText";
import { usePagination } from "../ui/pagination/usePagination";
import { useSearch } from "../ui/search/useSearch";

export default function DestinationList() {
  const [destinationList, setDestinationList] = useState<Destination[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const navigate = useNavigate();
  const { user: currentUser } = useAuth();

  // Normalize role to avoid case mismatches ("SuperAdmin" vs "superadmin")
  const role = currentUser?.role ? String(currentUser.role).toLowerCase() : "";
  const canEdit = ["superadmin", "admin", "staff"].includes(role);

  // Use search hook
  const {
    searchQuery,
    setSearchQuery,
    filteredData: searchedDestinations,
  } = useSearch({
    data: destinationList,
    searchFields: ["name", "badge", "country", "region"],
    debounceDelay: 300,
  });

  // Use pagination hook
  const {
    currentPage,
    totalPages,
    currentItems: paginatedDestinations,
    setCurrentPage,
  } = usePagination({
    data: searchedDestinations,
    itemsPerPage: 10,
  });

  const loadDestinations = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const data = await getAllDestinations();
      // Filter out deleted destinations
      const filteredData = (data ?? []).filter(
        (dest) => (dest.status || "published").toLowerCase() !== "deleted",
      );
      setDestinationList(filteredData);
    } catch (err: unknown) {
      console.error("Failed to load destinations:", err);
      const errorMessage =
        err instanceof Error ? err.message : "Failed to load destinations";
      setError(errorMessage);
      setDestinationList([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDestinations();
  }, [loadDestinations]);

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

  const handleView = (id: string) => {
    navigate(`/admin-dashboard/destinations/view/${id}`);
  };

  const handleEdit = (id: string) => {
    navigate(`/admin-dashboard/destinations/edit/${id}`);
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
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white px-4 pb-3 pt-4 dark:border-gray-800 dark:bg-white/[0.03] sm:px-6 w-full">
          {/* Search Bar */}
          <div className="mb-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="w-full sm:w-80">
                <SearchInput
                  value={searchQuery}
                  onChange={setSearchQuery}
                  placeholder="Search destinations by name, badge, country..."
                  className="w-full"
                />
              </div>
              <div className="flex items-center gap-4">
                <div className="text-sm text-gray-600">
                  Total destinations:{" "}
                  <span className="font-semibold">
                    {searchedDestinations.length}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {loading && (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <span className="ml-3 text-gray-600">
                Loading destinations...
              </span>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4">
              <div className="text-red-600 font-medium">Error</div>
              <div className="text-red-500 mt-1">{error}</div>
            </div>
          )}

          {!loading && !error && destinationList.length === 0 && (
            <div className="text-center py-12 border-2 border-dashed border-gray-300 rounded-2xl bg-gray-50">
              <div className="text-gray-500 text-lg mb-2">
                No destinations found
              </div>
              <div className="text-gray-400 text-sm">
                Create your first destination to get started
              </div>
            </div>
          )}

          {!loading &&
            !error &&
            destinationList.length > 0 &&
            searchedDestinations.length === 0 && (
              <div className="text-center py-12 border-2 border-dashed border-gray-300 rounded-2xl bg-gray-50">
                <div className="text-gray-500 text-lg mb-2">
                  No destinations match your search
                </div>
                <div className="text-gray-400 text-sm">
                  Try different search terms
                </div>
              </div>
            )}

          {!loading && !error && paginatedDestinations.length > 0 && (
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
                    {paginatedDestinations.map((destination) => (
                      <TableRow key={destination._id}>
                        <TableCell className="py-3 px-3 text-gray-800 text-theme-sm dark:text-gray-300 whitespace-nowrap font-medium">
                          {destination.name || "-"}
                        </TableCell>

                        <TableCell className="py-3 px-3 text-gray-600 text-theme-sm dark:text-gray-400 whitespace-nowrap">
                          <Badge
                            size="sm"
                            color={badgeColor(destination.badge)}
                          >
                            {destination.badge || "In Season"}
                          </Badge>
                        </TableCell>
                        <TableCell className="py-3 px-3 text-gray-600 text-theme-sm dark:text-gray-400 whitespace-nowrap">
                          <Badge
                            size="sm"
                            color={statusBadgeColor(destination.status)}
                          >
                            {destination.status || "Published"}
                          </Badge>
                        </TableCell>
                        <TableCell className="py-3 px-3 text-gray-600 text-theme-sm dark:text-gray-400 whitespace-nowrap">
                          {destination.createdAt
                            ? new Date(
                                destination.createdAt,
                              ).toLocaleDateString()
                            : "-"}
                        </TableCell>
                        <TableCell className="py-3 px-3 text-theme-sm whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            {/* View button – always visible */}
                            <button
                              onClick={() => handleView(destination._id)}
                              className="icon-btn hover:text-blue-600"
                              aria-label="View destination details"
                              title="View destination details"
                            >
                              <EyeIcon className="w-4 h-4 sm:w-5 sm:h-5 fill-gray-500 dark:fill-gray-400 hover:fill-blue-600" />
                            </button>

                            {/* Edit button (conditional permission) */}
                            <button
                              onClick={() => handleEdit(destination._id)}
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

              {/* Pagination */}
              {searchedDestinations.length > 0 && (
                <div className="mt-6 border-t border-gray-200 pt-4">
                  <PaginationWithText
                    currentPage={currentPage}
                    totalPages={totalPages}
                    totalItems={searchedDestinations.length}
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
