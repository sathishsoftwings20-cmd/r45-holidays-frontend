/* eslint-disable @typescript-eslint/no-explicit-any */
// src/components/itinerary/ItineraryView.tsx
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getItineraryById, Itinerary } from "../../api/itinerary.api";
import { getCurrencyConfig } from "../../api/currency.api";
import { useToast } from "../../context/ToastContext";
import Badge from "../ui/badge/Badge";
import Button from "../ui/button/Button";
import { TaskIcon } from "../../icons"; // Added CalenderIcon
import { Eye } from "lucide-react";
export default function ItineraryView() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [itinerary, setItinerary] = useState<Itinerary | null>(null);
  const [loading, setLoading] = useState(true);
  const [currencyConfig, setCurrencyConfig] = useState<{
    rate: number;
    percentage: number;
  }>({
    rate: 0.012,
    percentage: 0,
  });

  useEffect(() => {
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

    const fetchItinerary = async () => {
      try {
        setLoading(true);
        const data = await getItineraryById(id);
        setItinerary(data);
      } catch (error) {
        console.error("Failed to fetch itinerary:", error);
        showToast({
          variant: "error",
          title: "Error",
          message: "Failed to load itinerary details.",
        });
        navigate("/admin-dashboard/itineraries");
      } finally {
        setLoading(false);
      }
    };

    fetchItinerary();
  }, [id, navigate, showToast]);

  const formatDate = (dateString?: string) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const computeUSDPreview = (inr: number) => {
    const usd = inr * currencyConfig.rate;
    const final = usd * (1 + currencyConfig.percentage / 100);
    return final.toFixed(2);
  };

  const statusColor = (status?: string) => {
    switch (status) {
      case "confirmed":
        return "success";
      case "booked":
        return "primary";
      case "draft":
        return "warning";
      case "deleted":
        return "error";
      default:
        return "primary";
    }
  };

  // Helper to safely get destination name
  const getDestinationName = (dest: Itinerary["destination"]): string => {
    if (typeof dest === "object" && dest !== null) {
      return dest.name;
    }
    return String(dest);
  };

  // Helper to safely get user display name
  const getUserName = (user: Itinerary["user"]): string => {
    if (typeof user === "object" && user !== null) {
      return (user as any).name || (user as any).email || (user as any)._id;
    }
    return String(user);
  };

  // Helper to safely get city name from allocation
  const getCityName = (city: any): string => {
    if (typeof city === "object" && city !== null) {
      return city.name;
    }
    return String(city);
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto py-12">
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
          <span className="ml-3 text-gray-600">
            Loading itinerary details...
          </span>
        </div>
      </div>
    );
  }

  if (!itinerary) {
    return (
      <div className="max-w-7xl mx-auto py-12">
        <div className="text-center text-gray-500">Itinerary not found</div>
      </div>
    );
  }

  const destinationName = getDestinationName(itinerary.destination);
  const userName = getUserName(itinerary.user);

  return (
    <div className="max-w-7xl mx-auto">
      {/* Gradient Header */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-6 mb-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 rounded-lg bg-blue-100">
            <Eye className="w-6 h-6 text-blue-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900">
            Itinerary Details
          </h2>
        </div>
        <p className="text-gray-600">
          View detailed information about this itinerary.
        </p>
      </div>

      <div className="grid lg:grid-cols-1 gap-6">
        <div className="w-full rounded-2xl border border-gray-200 bg-white px-6 py-6 dark:border-gray-800 dark:bg-white/[0.03]">
          {/* Header with ID and status */}
          <div className="flex flex-wrap items-center justify-between mb-6">
            <div>
              <h3 className="text-2xl font-bold text-gray-900">
                {itinerary.itineraryId}
              </h3>
              <p className="text-gray-600">
                Created on {formatDate(itinerary.createdAt)}
              </p>
            </div>
            <Badge color={statusColor(itinerary.status)}>
              {itinerary.status}
            </Badge>
          </div>

          {/* Main details grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="border-b border-gray-100 pb-3">
              <p className="text-sm text-gray-500 mb-1">User</p>
              <p className="text-base font-medium text-gray-900">{userName}</p>
            </div>

            <div className="border-b border-gray-100 pb-3">
              <p className="text-sm text-gray-500 mb-1">Destination</p>
              <p className="text-base font-medium text-gray-900">
                {destinationName}
              </p>
            </div>

            <div className="border-b border-gray-100 pb-3">
              <p className="text-sm text-gray-500 mb-1">Travel Type</p>
              <p className="text-base font-medium text-gray-900">
                {itinerary.travelType}
              </p>
            </div>

            <div className="border-b border-gray-100 pb-3">
              <p className="text-sm text-gray-500 mb-1">Total Travelers</p>
              <p className="text-base font-medium text-gray-900">
                {itinerary.totalTravelers}
              </p>
            </div>

            <div className="border-b border-gray-100 pb-3">
              <p className="text-sm text-gray-500 mb-1">Rooms</p>
              <div className="space-y-1">
                {itinerary.rooms.map((room, idx) => (
                  <div key={idx} className="text-sm">
                    Room {idx + 1}: {room.adults} Adult(s)
                    {room.children > 0 && `, ${room.children} Child(ren)`}
                    {room.childAges.length > 0 &&
                      ` (ages ${room.childAges.join(", ")})`}
                  </div>
                ))}
              </div>
            </div>

            <div className="border-b border-gray-100 pb-3">
              <p className="text-sm text-gray-500 mb-1">Departure</p>
              <p className="text-base font-medium text-gray-900">
                {itinerary.departureCity} on{" "}
                {formatDate(itinerary.departureDate)}
              </p>
            </div>

            <div className="border-b border-gray-100 pb-3">
              <p className="text-sm text-gray-500 mb-1">Package</p>
              <p className="text-base font-medium text-gray-900">
                {itinerary.selectedPackage} ({itinerary.totalDays} days)
              </p>
            </div>
          </div>

          {/* City Allocations */}
          <div className="mt-8">
            <h4 className="text-lg font-semibold text-gray-900 mb-4">
              City Allocations
            </h4>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      Order
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      City
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      Allocated Days
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {itinerary.cityAllocations.map((alloc) => (
                    <tr key={alloc.city}>
                      <td className="px-4 py-2 text-sm text-gray-900">
                        {alloc.order}
                      </td>
                      <td className="px-4 py-2 text-sm text-gray-900">
                        {getCityName(alloc.city)}
                      </td>
                      <td className="px-4 py-2 text-sm text-gray-900">
                        {alloc.allocatedDays}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Daily Itinerary */}
          <div className="mt-8">
            <h4 className="text-lg font-semibold text-gray-900 mb-4">
              Daily Plan
            </h4>
            <div className="space-y-6">
              {itinerary.days.map((day) => (
                <div
                  key={day.dayNumber}
                  className="border rounded-xl p-4 bg-gray-50"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <TaskIcon className="w-5 h-5 text-blue-600" />
                    <h5 className="font-bold text-lg">Day {day.dayNumber}</h5>
                    <span className="ml-2 text-sm text-gray-600">
                      {getCityName(day.city)}
                    </span>
                    <span className="ml-auto text-xs bg-blue-100 px-2 py-1 rounded">
                      Capacity used: {Math.round(day.capacityUsed * 100)}%
                    </span>
                  </div>

                  {day.activities.length === 0 ? (
                    <p className="text-gray-500 text-sm italic">
                      No activities scheduled
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {day.activities
                        .sort((a, b) => a.order - b.order)
                        .map((act) => (
                          <div
                            key={act.activity}
                            className={`flex items-center justify-between p-2 rounded-lg ${
                              act.isFlight
                                ? "bg-blue-100 border border-blue-200"
                                : "bg-white border"
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              {act.isFlight ? (
                                <span className="text-xs bg-blue-600 text-white px-2 py-0.5 rounded">
                                  Flight
                                </span>
                              ) : (
                                <span className="text-xs bg-green-600 text-white px-2 py-0.5 rounded">
                                  Activity
                                </span>
                              )}
                              <span className="font-medium">{act.name}</span>
                              <span className="text-xs text-gray-500">
                                {act.startTime} • {act.durationWeight * 100}%
                              </span>
                            </div>
                            <div className="text-sm">
                              <span className="text-gray-700">
                                ₹{act.price.toLocaleString()}
                              </span>
                              {act.transferCharge > 0 && (
                                <span className="text-xs text-gray-500 ml-2">
                                  +₹{act.transferCharge.toLocaleString()}{" "}
                                  transfer
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Pricing Breakdown */}
          <div className="mt-8">
            <h4 className="text-lg font-semibold text-gray-900 mb-4">
              Price Breakdown
            </h4>
            <div className="bg-gray-50 p-6 rounded-xl max-w-md">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>City Package Cost</span>
                  <span className="font-medium">
                    ₹
                    {itinerary.pricing.breakdown.cityPackageCost.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>City Transfer Charges</span>
                  <span className="font-medium">
                    ₹
                    {itinerary.pricing.breakdown.cityTransferCharges.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Activity Cost</span>
                  <span className="font-medium">
                    ₹{itinerary.pricing.breakdown.activityCost.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Activity Transfer Charges</span>
                  <span className="font-medium">
                    ₹
                    {itinerary.pricing.breakdown.activityTransferCharges.toLocaleString()}
                  </span>
                </div>
                <div className="border-t pt-2 mt-2 font-semibold flex justify-between">
                  <span>Per Person</span>
                  <span>
                    ₹{itinerary.pricing.perPersonCost.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-base font-bold text-blue-600">
                  <span>Total</span>
                  <span>₹{itinerary.pricing.totalCost.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm text-gray-500 mt-1">
                  <span>≈ USD</span>
                  <span>${computeUSDPreview(itinerary.pricing.totalCost)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-8 flex justify-end gap-3 border-t pt-6">
            <Button
              type="button"
              onClick={() => navigate("/admin-dashboard/itineraries")}
              variant="outline"
              className="px-6 py-2.5"
            >
              Back to Itineraries
            </Button>
            <Button
              type="button"
              onClick={() =>
                navigate(`/admin-dashboard/itineraries/edit/${itinerary._id}`)
              }
              className="px-6 py-2.5"
              disabled={itinerary.status === "booked"}
              title={
                itinerary.status === "booked"
                  ? "Cannot edit a booked itinerary"
                  : "Edit itinerary"
              }
            >
              Edit Itinerary
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
