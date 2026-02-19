/* eslint-disable @typescript-eslint/no-explicit-any */
// src/components/destination/DestinationView.tsx
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getDestinationsById, Destination } from "../../api/destination.api";
import { useToast } from "../../context/ToastContext";
import Badge from "../ui/badge/Badge";
import Button from "../ui/button/Button";
import { BoxCubeIcon } from "../../icons";
import { Eye } from "lucide-react";
export default function DestinationView() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [destination, setDestination] = useState<Destination | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;

    const fetchDestination = async () => {
      try {
        setLoading(true);
        const data = await getDestinationsById(id);
        setDestination(data);
      } catch (error) {
        console.error("Failed to fetch destination:", error);
        showToast({
          variant: "error",
          title: "Error",
          message: "Failed to load destination details.",
        });
        navigate("/admin-dashboard/destinations");
      } finally {
        setLoading(false);
      }
    };

    fetchDestination();
  }, [id, navigate, showToast]);

  // Helper to format date
  const formatDate = (dateString?: string) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  // Badge color mapping
  const badgeColor = (badge?: string) => {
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
  };

  // Status color mapping
  const statusColor = (status?: string) => {
    switch ((status || "").toLowerCase()) {
      case "published":
        return "success";
      case "draft":
        return "primary";
      case "deleted":
        return "error";
      default:
        return "primary";
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto py-12">
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
          <span className="ml-3 text-gray-600">
            Loading destination details...
          </span>
        </div>
      </div>
    );
  }

  if (!destination) {
    return (
      <div className="max-w-7xl mx-auto py-12">
        <div className="text-center text-gray-500">Destination not found</div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      {/* Gradient Header */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-6 mb-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 rounded-lg bg-blue-100">
            <Eye className="w-6 h-6 text-blue-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900">
            Destination Details
          </h2>
        </div>
        <p className="text-gray-600">
          View detailed information about this destination.
        </p>
      </div>

      <div className="grid lg:grid-cols-1 gap-6">
        <div className="w-full rounded-2xl border border-gray-200 bg-white px-6 py-6 dark:border-gray-800 dark:bg-white/[0.03]">
          {/* Cover Image Section */}
          <div className="flex flex-col items-center sm:flex-row sm:items-start gap-6 mb-8">
            <div className="flex-shrink-0">
              {destination.coverImage ? (
                <img
                  src={`${import.meta.env.VITE_API_URL}${destination.coverImage}`}
                  alt={destination.name}
                  className="h-32 w-32 rounded-xl object-cover border-2 border-gray-200"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src =
                      "/uploads/defaults/default-destination.png";
                  }}
                />
              ) : (
                <div className="h-32 w-32 rounded-xl bg-gray-200 flex items-center justify-center border-2 border-gray-300">
                  <BoxCubeIcon className="w-12 h-12 text-gray-500" />
                </div>
              )}
            </div>
            <div className="text-center sm:text-left">
              <h3 className="text-2xl font-bold text-gray-900">
                {destination.name}
              </h3>
              <p className="text-gray-600 mt-1">
                {destination.shortDescription || "No description provided."}
              </p>
              <div className="flex flex-wrap gap-2 mt-2 justify-center sm:justify-start">
                <Badge color={badgeColor(destination.badge)} size="sm">
                  {destination.badge || "In Season"}
                </Badge>
                <Badge color={statusColor(destination.status)} size="sm">
                  {destination.status || "draft"}
                </Badge>
              </div>
            </div>
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Destination ID */}
            <div className="border-b border-gray-100 pb-3">
              <p className="text-sm text-gray-500 mb-1">Destination ID</p>
              <p className="text-base font-medium text-gray-900">
                {destination.destinationId || "—"}
              </p>
            </div>

            {/* Name */}
            <div className="border-b border-gray-100 pb-3">
              <p className="text-sm text-gray-500 mb-1">Name</p>
              <p className="text-base font-medium text-gray-900">
                {destination.name}
              </p>
            </div>

            {/* Badge */}
            <div className="border-b border-gray-100 pb-3">
              <p className="text-sm text-gray-500 mb-1">Badge</p>
              <Badge color={badgeColor(destination.badge)}>
                {destination.badge || "In Season"}
              </Badge>
            </div>

            {/* Status */}
            <div className="border-b border-gray-100 pb-3">
              <p className="text-sm text-gray-500 mb-1">Status</p>
              <Badge color={statusColor(destination.status)}>
                {destination.status || "draft"}
              </Badge>
            </div>

            {/* Short Description */}
            <div className="md:col-span-2 border-b border-gray-100 pb-3">
              <p className="text-sm text-gray-500 mb-1">Short Description</p>
              <p className="text-base text-gray-900">
                {destination.shortDescription || "—"}
              </p>
            </div>

            {/* Published At */}
            <div className="border-b border-gray-100 pb-3">
              <p className="text-sm text-gray-500 mb-1">Published At</p>
              <p className="text-base text-gray-900">
                {formatDate((destination as any).publishedAt)}
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-8 flex justify-end gap-3 border-t pt-6">
            <Button
              type="button"
              onClick={() => navigate("/admin-dashboard/destinations")}
              variant="outline"
              className="px-6 py-2.5"
            >
              Back to Destinations
            </Button>
            <Button
              type="button"
              onClick={() =>
                navigate(
                  `/admin-dashboard/destinations/edit/${destination._id}`,
                )
              }
              className="px-6 py-2.5"
            >
              Edit Destination
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
