// src/components/cities/CityView.tsx
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getCityById, City } from "../../api/cities.api";
import { getCurrencyConfig } from "../../api/currency.api";
import { useToast } from "../../context/ToastContext";
import Badge from "../ui/badge/Badge";
import Button from "../ui/button/Button";
import { BoxIcon } from "../../icons";
import { Eye } from "lucide-react";
export default function CityView() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [city, setCity] = useState<City | null>(null);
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

    const fetchCity = async () => {
      try {
        setLoading(true);
        const data = await getCityById(id);
        setCity(data);
      } catch (error) {
        console.error("Failed to fetch city:", error);
        showToast({
          variant: "error",
          title: "Error",
          message: "Failed to load city details.",
        });
        navigate("/admin-dashboard/cities");
      } finally {
        setLoading(false);
      }
    };

    fetchCity();
  }, [id, navigate, showToast]);

  // Compute USD preview using live rate + admin percentage
  const computeUSDPreview = (inr: number) => {
    const usd = inr * currencyConfig.rate;
    const final = usd * (1 + currencyConfig.percentage / 100);
    return final.toFixed(2);
  };

  // Badge color mapping
  const badgeColor = (badge?: string) => {
    switch ((badge || "").toLowerCase()) {
      case "pricey":
        return "warning";
      case "affordable":
        return "primary";
      default:
        return "primary";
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
          <span className="ml-3 text-gray-600">Loading city details...</span>
        </div>
      </div>
    );
  }

  if (!city) {
    return (
      <div className="max-w-7xl mx-auto py-12">
        <div className="text-center text-gray-500">City not found</div>
      </div>
    );
  }

  const destinationName =
    typeof city.destination === "object" ? city.destination?.name || "—" : "—";

  return (
    <div className="max-w-7xl mx-auto">
      {/* Gradient Header */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-6 mb-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 rounded-lg bg-blue-100">
            <Eye className="w-6 h-6 text-blue-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900">City Details</h2>
        </div>
        <p className="text-gray-600">
          View detailed information about this city, including packages and
          transfers.
        </p>
      </div>

      <div className="grid lg:grid-cols-1 gap-6">
        <div className="w-full rounded-2xl border border-gray-200 bg-white px-6 py-6 dark:border-gray-800 dark:bg-white/[0.03]">
          {/* Cover Image Section */}
          <div className="flex flex-col items-center sm:flex-row sm:items-start gap-6 mb-8">
            <div className="flex-shrink-0">
              {city.coverImage ? (
                <img
                  src={`${import.meta.env.VITE_API_URL}${city.coverImage}`}
                  alt={city.name}
                  className="h-32 w-32 rounded-xl object-cover border-2 border-gray-200"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src =
                      "/uploads/defaults/default-cities.png";
                  }}
                />
              ) : (
                <div className="h-32 w-32 rounded-xl bg-gray-200 flex items-center justify-center border-2 border-gray-300">
                  <BoxIcon className="w-12 h-12 text-gray-500" />
                </div>
              )}
            </div>
            <div className="text-center sm:text-left">
              <h3 className="text-2xl font-bold text-gray-900">{city.name}</h3>
              <p className="text-gray-600 mt-1">
                {city.shortDescription || "No description provided."}
              </p>
              <div className="flex flex-wrap gap-2 mt-2 justify-center sm:justify-start">
                <Badge color={badgeColor(city.badge)} size="sm">
                  {city.badge || "Affordable"}
                </Badge>
                <Badge color={statusColor(city.status)} size="sm">
                  {city.status || "draft"}
                </Badge>
              </div>
            </div>
          </div>

          {/* Basic Details Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="border-b border-gray-100 pb-3">
              <p className="text-sm text-gray-500 mb-1">City ID</p>
              <p className="text-base font-medium text-gray-900">
                {city.cityId || "—"}
              </p>
            </div>
            <div className="border-b border-gray-100 pb-3">
              <p className="text-sm text-gray-500 mb-1">Destination</p>
              <p className="text-base font-medium text-gray-900">
                {destinationName}
              </p>
            </div>
            <div className="border-b border-gray-100 pb-3">
              <p className="text-sm text-gray-500 mb-1">
                Minimum Required Days
              </p>
              <p className="text-base font-medium text-gray-900">
                {city.minimumRequiredDays || 1}
              </p>
            </div>
          </div>

          {/* Packages Section */}
          <div className="mt-8">
            <h4 className="text-lg font-semibold text-gray-900 mb-4">
              Packages
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* 7-8 Days */}
              <div className="rounded-xl border bg-gray-50 p-4">
                <div className="font-semibold text-gray-800">
                  {city.package_7_8_Days?.label || "7-8 Days"}
                </div>
                <div className="text-sm text-gray-600 mt-1">
                  {city.package_7_8_Days?.minDays} -{" "}
                  {city.package_7_8_Days?.maxDays} days
                </div>
                <div className="mt-2">
                  <span className="font-medium">INR:</span> ₹
                  {(city.package_7_8_Days?.price || 0).toLocaleString("en-IN")}
                </div>
                <div className="text-xs text-gray-600">
                  ≈ ${computeUSDPreview(city.package_7_8_Days?.price || 0)} USD
                </div>
              </div>

              {/* 9-10 Days */}
              <div className="rounded-xl border bg-gray-50 p-4">
                <div className="font-semibold text-gray-800">
                  {city.package_9_10_Days?.label || "9-10 Days"}
                </div>
                <div className="text-sm text-gray-600 mt-1">
                  {city.package_9_10_Days?.minDays} -{" "}
                  {city.package_9_10_Days?.maxDays} days
                </div>
                <div className="mt-2">
                  <span className="font-medium">INR:</span> ₹
                  {(city.package_9_10_Days?.price || 0).toLocaleString("en-IN")}
                </div>
                <div className="text-xs text-gray-600">
                  ≈ ${computeUSDPreview(city.package_9_10_Days?.price || 0)} USD
                </div>
              </div>

              {/* 11-12 Days */}
              <div className="rounded-xl border bg-gray-50 p-4">
                <div className="font-semibold text-gray-800">
                  {city.package_11_12_Days?.label || "11-12 Days"}
                </div>
                <div className="text-sm text-gray-600 mt-1">
                  {city.package_11_12_Days?.minDays} -{" "}
                  {city.package_11_12_Days?.maxDays} days
                </div>
                <div className="mt-2">
                  <span className="font-medium">INR:</span> ₹
                  {(city.package_11_12_Days?.price || 0).toLocaleString(
                    "en-IN",
                  )}
                </div>
                <div className="text-xs text-gray-600">
                  ≈ ${computeUSDPreview(city.package_11_12_Days?.price || 0)}{" "}
                  USD
                </div>
              </div>

              {/* 13-14 Days */}
              <div className="rounded-xl border bg-gray-50 p-4">
                <div className="font-semibold text-gray-800">
                  {city.package_13_14_Days?.label || "13-14 Days"}
                </div>
                <div className="text-sm text-gray-600 mt-1">
                  {city.package_13_14_Days?.minDays} -{" "}
                  {city.package_13_14_Days?.maxDays} days
                </div>
                <div className="mt-2">
                  <span className="font-medium">INR:</span> ₹
                  {(city.package_13_14_Days?.price || 0).toLocaleString(
                    "en-IN",
                  )}
                </div>
                <div className="text-xs text-gray-600">
                  ≈ ${computeUSDPreview(city.package_13_14_Days?.price || 0)}{" "}
                  USD
                </div>
              </div>
            </div>
          </div>

          {/* Transfers Section */}
          {city.transfer && city.transfer.length > 0 && (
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
                    {city.transfer.map((t, idx) => (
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
          {city.gallery && city.gallery.length > 0 && (
            <div className="mt-8">
              <h4 className="text-lg font-semibold text-gray-900 mb-4">
                Gallery
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {city.gallery.map((img, idx) => (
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
              onClick={() => navigate("/admin-dashboard/cities")}
              variant="outline"
              className="px-6 py-2.5"
            >
              Back to Cities
            </Button>
            <Button
              type="button"
              onClick={() =>
                navigate(`/admin-dashboard/cities/edit/${city._id}`)
              }
              className="px-6 py-2.5"
            >
              Edit City
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
