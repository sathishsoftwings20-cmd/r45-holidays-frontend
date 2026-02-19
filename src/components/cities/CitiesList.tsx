// src/components/cities/CitiesList.tsx
import { useCallback, useEffect, useState } from "react";
import { getAllCities, City } from "../../api/cities.api";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../ui/table";
import Badge from "../ui/badge/Badge";
import { PencilIcon, BoxIcon, EyeIcon } from "../../icons"; // added EyeIcon
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import SearchInput from "../ui/search/SearchInput";
import PaginationWithText from "../ui/pagination/PaginationWithText";
import { usePagination } from "../ui/pagination/usePagination";
import { useSearch } from "../ui/search/useSearch";

export default function CitiesList() {
  const [cityList, setCityList] = useState<City[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const navigate = useNavigate();
  const { user: currentUser } = useAuth();

  const role = currentUser?.role ? String(currentUser.role).toLowerCase() : "";
  const canEdit = ["superadmin", "admin", "staff"].includes(role);

  // Search hook
  const {
    searchQuery,
    setSearchQuery,
    filteredData: searchedCities,
  } = useSearch({
    data: cityList,
    searchFields: ["name", "badge", "status", "destination"],
    debounceDelay: 300,
  });

  // Pagination hook
  const {
    currentPage,
    totalPages,
    currentItems: paginatedCities,
    setCurrentPage,
  } = usePagination({
    data: searchedCities,
    itemsPerPage: 10,
  });

  const loadCities = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const data = await getAllCities();

      const filtered = (data ?? [])
        .filter((city: City) => city.status !== "deleted")
        .map((city) => ({
          ...city,
          destinationName:
            typeof city.destination === "object"
              ? city.destination?.name || ""
              : "",
        }));

      setCityList(filtered);
    } catch (err: unknown) {
      console.error("Failed to load cities:", err);
      setError(err instanceof Error ? err.message : "Failed to load cities");
      setCityList([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCities();
  }, [loadCities]);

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
      case "pricey":
        return "warning";
      case "affordable":
        return "primary";
      default:
        return "primary";
    }
  }

  const handleView = (id: string) => {
    navigate(`/admin-dashboard/cities/view/${id}`);
  };

  const handleEdit = (id: string) => {
    navigate(`/admin-dashboard/cities/edit/${id}`);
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
            <BoxIcon className="w-6 h-6 text-blue-600" />
          </div>

          <h2 className="text-2xl font-bold text-gray-900">City Management</h2>
        </div>

        <p className="text-gray-600">
          View and manage all cities. You can edit cities based on your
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
                  placeholder="Search cities by name, badge, status..."
                  className="w-full"
                />
              </div>
              <div className="flex items-center gap-4">
                <div className="text-sm text-gray-600">
                  Total cities:{" "}
                  <span className="font-semibold">{searchedCities.length}</span>
                </div>
              </div>
            </div>
          </div>

          {loading && (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <span className="ml-3 text-gray-600">Loading cities...</span>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4">
              <div className="text-red-600 font-medium">Error</div>
              <div className="text-red-500 mt-1">{error}</div>
            </div>
          )}

          {!loading && !error && cityList.length === 0 && (
            <div className="text-center py-12 border-2 border-dashed border-gray-300 rounded-2xl bg-gray-50">
              <div className="text-gray-500 text-lg mb-2">No cities found</div>
              <div className="text-gray-400 text-sm">
                Create your first city to get started
              </div>
            </div>
          )}

          {!loading &&
            !error &&
            cityList.length > 0 &&
            searchedCities.length === 0 && (
              <div className="text-center py-12 border-2 border-dashed border-gray-300 rounded-2xl bg-gray-50">
                <div className="text-gray-500 text-lg mb-2">
                  No cities match your search
                </div>
                <div className="text-gray-400 text-sm">
                  Try different search terms
                </div>
              </div>
            )}

          {!loading && !error && paginatedCities.length > 0 && (
            <>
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
                        Destination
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
                    {paginatedCities.map((city) => (
                      <TableRow key={city._id}>
                        <TableCell className="py-3 px-3 text-gray-800 text-theme-sm dark:text-gray-300 whitespace-nowrap font-medium">
                          {city.name || "-"}
                        </TableCell>
                        <TableCell className="py-3 px-3 text-gray-600 text-theme-sm dark:text-gray-400 whitespace-nowrap">
                          {typeof city.destination === "object"
                            ? (city.destination?.name ?? "—")
                            : "-"}
                        </TableCell>
                        <TableCell className="py-3 px-3 text-gray-600 text-theme-sm dark:text-gray-400 whitespace-nowrap">
                          <Badge size="sm" color={badgeColor(city.badge)}>
                            {city.badge || "Affordable"}
                          </Badge>
                        </TableCell>
                        <TableCell className="py-3 px-3 text-gray-600 text-theme-sm dark:text-gray-400 whitespace-nowrap">
                          <Badge
                            size="sm"
                            color={statusBadgeColor(city.status)}
                          >
                            {city.status || "draft"}
                          </Badge>
                        </TableCell>
                        <TableCell className="py-3 px-3 text-gray-600 text-theme-sm dark:text-gray-400 whitespace-nowrap">
                          {city.createdAt
                            ? new Date(city.createdAt).toLocaleDateString()
                            : "-"}
                        </TableCell>
                        <TableCell className="py-3 px-3 text-theme-sm whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            {/* View button */}
                            <button
                              onClick={() => handleView(city._id)}
                              className="icon-btn hover:text-blue-600"
                              aria-label="View city details"
                              title="View city details"
                            >
                              <EyeIcon className="w-4 h-4 fill-gray-500 hover:fill-blue-600" />
                            </button>
                            {/* Edit button */}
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

              {/* Pagination */}
              {searchedCities.length > 0 && (
                <div className="mt-6 border-t border-gray-200 pt-4">
                  <PaginationWithText
                    currentPage={currentPage}
                    totalPages={totalPages}
                    totalItems={searchedCities.length}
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
