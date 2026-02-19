// src/components/activities/ActivityView.tsx
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getActivityById, Activity } from "../../api/activities.api";
import { getCurrencyConfig } from "../../api/currency.api";
import { useToast } from "../../context/ToastContext";
import Badge from "../ui/badge/Badge";
import Button from "../ui/button/Button";
import { TaskIcon } from "../../icons";
import { Eye } from "lucide-react";
export default function ActivityView() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [activity, setActivity] = useState<Activity | null>(null);
  const [loading, setLoading] = useState(true);
  const [currencyConfig, setCurrencyConfig] = useState<{
    rate: number;
    percentage: number;
  }>({
    rate: 0.012,
    percentage: 0,
  });

  useEffect(() => {
    // Load currency config for USD preview
    (async () => {
      try {
        const config = await getCurrencyConfig();
        setCurrencyConfig({
          rate: config.lastRate || 0.012,
          percentage: config.conversionPercentage || 0,
        });
      } catch (err) {
        console.error("Failed to load currency config", err);
      }
    })();
  }, []);

  useEffect(() => {
    if (!id) return;

    const fetchActivity = async () => {
      try {
        setLoading(true);
        const data = await getActivityById(id);
        setActivity(data);
      } catch (error) {
        console.error("Failed to fetch activity:", error);
        showToast({
          variant: "error",
          title: "Error",
          message: "Failed to load activity details.",
        });
        navigate("/admin-dashboard/activities");
      } finally {
        setLoading(false);
      }
    };

    fetchActivity();
  }, [id, navigate, showToast]);

  // Compute USD preview using live rate + admin percentage
  const computeUSDPreview = (inr: number) => {
    const usd = inr * currencyConfig.rate;
    const final = usd * (1 + currencyConfig.percentage / 100);
    return final.toFixed(2);
  };

  // Badge color mapping
  const badgeColor = (badge?: string) => {
    switch (badge) {
      case "Half Day":
        return "primary";
      case "Full Day":
        return "success";
      case "Overnight":
        return "warning";
      case "Qurate Day":
        return "info";
      default:
        return "primary";
    }
  };

  // Status color mapping
  const statusColor = (status?: string) => {
    switch (status) {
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
            Loading activity details...
          </span>
        </div>
      </div>
    );
  }

  if (!activity) {
    return (
      <div className="max-w-7xl mx-auto py-12">
        <div className="text-center text-gray-500">Activity not found</div>
      </div>
    );
  }

  const cityName =
    typeof activity.city === "object" && activity.city
      ? activity.city.name || "—"
      : "—";

  return (
    <div className="max-w-7xl mx-auto">
      {/* Gradient Header */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-6 mb-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 rounded-lg bg-blue-100">
            <Eye className="w-6 h-6 text-blue-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900">Activity Details</h2>
        </div>
        <p className="text-gray-600">
          View detailed information about this activity.
        </p>
      </div>

      <div className="grid lg:grid-cols-1 gap-6">
        <div className="w-full rounded-2xl border border-gray-200 bg-white px-6 py-6 dark:border-gray-800 dark:bg-white/[0.03]">
          {/* Cover Image Section */}
          <div className="flex flex-col items-center sm:flex-row sm:items-start gap-6 mb-8">
            <div className="flex-shrink-0">
              {activity.coverImage ? (
                <img
                  src={`${import.meta.env.VITE_API_URL}${activity.coverImage}`}
                  alt={activity.name}
                  className="h-32 w-32 rounded-xl object-cover border-2 border-gray-200"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src =
                      "/uploads/defaults/default-activity.png";
                  }}
                />
              ) : (
                <div className="h-32 w-32 rounded-xl bg-gray-200 flex items-center justify-center border-2 border-gray-300">
                  <TaskIcon className="w-12 h-12 text-gray-500" />
                </div>
              )}
            </div>
            <div className="text-center sm:text-left">
              <h3 className="text-2xl font-bold text-gray-900">
                {activity.name}
              </h3>
              <p className="text-gray-600 mt-1">
                {activity.description || "No description provided."}
              </p>
              <div className="flex flex-wrap gap-2 mt-2 justify-center sm:justify-start">
                <Badge color={badgeColor(activity.badge)} size="sm">
                  {activity.badge || "Qurate Day"}
                </Badge>
                <Badge color={statusColor(activity.status)} size="sm">
                  {activity.status || "draft"}
                </Badge>
                {activity.isFlight && (
                  <Badge color="info" size="sm">
                    {activity.flightType === "departure"
                      ? "Departure Flight"
                      : "Return Flight"}
                  </Badge>
                )}
              </div>
            </div>
          </div>

          {/* Basic Details Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="border-b border-gray-100 pb-3">
              <p className="text-sm text-gray-500 mb-1">Activity ID</p>
              <p className="text-base font-medium text-gray-900">
                {activity.activityId || "—"}
              </p>
            </div>
            <div className="border-b border-gray-100 pb-3">
              <p className="text-sm text-gray-500 mb-1">City</p>
              <p className="text-base font-medium text-gray-900">{cityName}</p>
            </div>
            <div className="border-b border-gray-100 pb-3">
              <p className="text-sm text-gray-500 mb-1">Start Time</p>
              <p className="text-base text-gray-900">
                {activity.startTime || "—"}
              </p>
            </div>
            <div className="border-b border-gray-100 pb-3">
              <p className="text-sm text-gray-500 mb-1">Duration</p>
              <p className="text-base text-gray-900">
                {activity.duration || "—"}
              </p>
            </div>
            <div className="border-b border-gray-100 pb-3">
              <p className="text-sm text-gray-500 mb-1">Price (INR)</p>
              <p className="text-base font-medium text-gray-900">
                ₹{activity.price.toLocaleString("en-IN")}
              </p>
              <p className="text-xs text-gray-600">
                ≈ ${computeUSDPreview(activity.price)} USD
              </p>
            </div>
          </div>

          {/* Inclusions */}
          {activity.inclusion && activity.inclusion.length > 0 && (
            <div className="mt-8">
              <h4 className="text-lg font-semibold text-gray-900 mb-4">
                Inclusions
              </h4>
              <ul className="list-disc list-inside space-y-1 text-gray-700">
                {activity.inclusion.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Exclusions */}
          {activity.exclusion && activity.exclusion.length > 0 && (
            <div className="mt-8">
              <h4 className="text-lg font-semibold text-gray-900 mb-4">
                Exclusions
              </h4>
              <ul className="list-disc list-inside space-y-1 text-gray-700">
                {activity.exclusion.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Transfers Section */}
          {activity.transfer && activity.transfer.length > 0 && (
            <div className="mt-8">
              <h4 className="text-lg font-semibold text-gray-900 mb-4">
                Transfers
              </h4>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                        Type
                      </th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                        Vehicle
                      </th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                        INR
                      </th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                        USD (approx)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {activity.transfer.map((t, idx) => (
                      <tr key={idx}>
                        <td className="px-4 py-2 text-sm text-gray-900">
                          {t.type}
                        </td>
                        <td className="px-4 py-2 text-sm text-gray-900">
                          {t.vehicleType}
                        </td>
                        <td className="px-4 py-2 text-sm text-gray-900">
                          ₹{t.price.toLocaleString("en-IN")}
                        </td>
                        <td className="px-4 py-2 text-sm text-gray-900">
                          ${computeUSDPreview(t.price)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Gallery Section */}
          {activity.gallery && activity.gallery.length > 0 && (
            <div className="mt-8">
              <h4 className="text-lg font-semibold text-gray-900 mb-4">
                Gallery
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {activity.gallery.map((img, idx) => (
                  <div key={idx} className="relative group">
                    <img
                      src={`${import.meta.env.VITE_API_URL}${img.url}`}
                      alt={`Gallery ${idx + 1}`}
                      className="w-full h-24 object-cover rounded-lg border"
                    />
                    {img.caption && (
                      <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-50 text-white text-xs p-1 rounded-b-lg truncate">
                        {img.caption}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="mt-8 flex justify-end gap-3 border-t pt-6">
            <Button
              type="button"
              onClick={() => navigate("/admin-dashboard/activities")}
              variant="outline"
              className="px-6 py-2.5"
            >
              Back to Activities
            </Button>
            <Button
              type="button"
              onClick={() =>
                navigate(`/admin-dashboard/activities/edit/${activity._id}`)
              }
              className="px-6 py-2.5"
            >
              Edit Activity
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
