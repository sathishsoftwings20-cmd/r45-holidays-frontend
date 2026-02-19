/* eslint-disable @typescript-eslint/no-explicit-any */
// src/components/booking/BookingView.tsx
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getBookingById, Booking } from "../../api/booking.api";
import { useToast } from "../../context/ToastContext";
import { useAuth } from "../../context/AuthContext";
import Badge from "../ui/badge/Badge";
import Button from "../ui/button/Button";
import { UserIcon, DocsIcon } from "../../icons";
import { Eye } from "lucide-react";
export default function BookingView() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { user: currentUser } = useAuth();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);

  // Permission checks
  const role = currentUser?.role?.toLowerCase() || "";
  const canEdit = ["superadmin", "admin", "staff"].includes(role);

  useEffect(() => {
    if (!id) return;

    const fetchBooking = async () => {
      try {
        setLoading(true);
        const data = await getBookingById(id);
        setBooking(data);
      } catch (error) {
        console.error("Failed to fetch booking:", error);
        showToast({
          variant: "error",
          title: "Error",
          message: "Failed to load booking details.",
        });
        navigate("/admin-dashboard/bookings");
      } finally {
        setLoading(false);
      }
    };

    fetchBooking();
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

  // Helper to safely get user name
  const getUserName = (user: Booking["user"]): string => {
    if (typeof user === "object" && user !== null) {
      return (user as any).name || (user as any).email || (user as any)._id;
    }
    return String(user);
  };

  // Helper to safely get itinerary ID
  const getItineraryId = (itinerary: Booking["itinerary"]): string => {
    if (typeof itinerary === "object" && itinerary !== null) {
      return (itinerary as any).itineraryId || (itinerary as any)._id;
    }
    return String(itinerary);
  };

  // Status badge colors
  const bookingStatusColor = (status?: string) => {
    switch (status) {
      case "confirmed":
        return "success";
      case "draft":
        return "primary";
      case "cancelled":
        return "warning";
      case "failed":
        return "error";
      default:
        return "primary";
    }
  };

  const paymentStatusColor = (status?: string) => {
    switch (status) {
      case "success":
        return "success";
      case "pending":
        return "warning";
      case "failed":
        return "error";
      case "refunded":
        return "info";
      default:
        return "primary";
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto py-12">
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
          <span className="ml-3 text-gray-600">Loading booking details...</span>
        </div>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="max-w-7xl mx-auto py-12">
        <div className="text-center text-gray-500">Booking not found</div>
      </div>
    );
  }

  const userName = getUserName(booking.user);
  const itineraryId = getItineraryId(booking.itinerary);

  return (
    <div className="max-w-7xl mx-auto">
      {/* Gradient Header */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-6 mb-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 rounded-lg bg-blue-100">
            <Eye className="w-6 h-6 text-blue-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900">Booking Details</h2>
        </div>
        <p className="text-gray-600">
          View detailed information about this booking.
        </p>
      </div>

      <div className="grid lg:grid-cols-1 gap-6">
        <div className="w-full rounded-2xl border border-gray-200 bg-white px-6 py-6 dark:border-gray-800 dark:bg-white/[0.03]">
          {/* Header with ID and statuses */}
          <div className="flex flex-wrap items-center justify-between mb-6">
            <div>
              <h3 className="text-2xl font-bold text-gray-900">
                {booking.bookingId}
              </h3>
              <p className="text-gray-600">
                Created on {formatDate(booking.createdAt)}
              </p>
            </div>
            <div className="flex gap-2">
              <Badge color={bookingStatusColor(booking.bookingStatus)}>
                Booking: {booking.bookingStatus}
              </Badge>
              <Badge color={paymentStatusColor(booking.paymentStatus)}>
                Payment: {booking.paymentStatus}
              </Badge>
            </div>
          </div>

          {/* Main details grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="border-b border-gray-100 pb-3">
              <p className="text-sm text-gray-500 mb-1">User</p>
              <p className="text-base font-medium text-gray-900">{userName}</p>
            </div>

            <div className="border-b border-gray-100 pb-3">
              <p className="text-sm text-gray-500 mb-1">Itinerary ID</p>
              <p className="text-base font-medium text-gray-900">
                {itineraryId}
              </p>
            </div>

            <div className="border-b border-gray-100 pb-3">
              <p className="text-sm text-gray-500 mb-1">Total Travelers</p>
              <p className="text-base font-medium text-gray-900">
                {booking.totalTravelers}
              </p>
            </div>

            <div className="border-b border-gray-100 pb-3">
              <p className="text-sm text-gray-500 mb-1">Transaction ID</p>
              <p className="text-base font-medium text-gray-900">
                {booking.transactionId || "—"}
              </p>
            </div>
          </div>

          {/* Pricing Section */}
          <div className="mt-8">
            <h4 className="text-lg font-semibold text-gray-900 mb-4">
              Pricing
            </h4>
            <div className="bg-gray-50 p-6 rounded-xl max-w-md">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Total Cost (INR)</span>
                  <span className="font-medium">
                    ₹{booking.totalCost.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Total Cost (USD)</span>
                  <span className="font-medium">
                    ${booking.totalCostUSD.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-xs text-gray-500">
                  <span>Exchange Rate</span>
                  <span>1 INR = {booking.exchangeRate} USD</span>
                </div>
                <div className="flex justify-between text-xs text-gray-500">
                  <span>Admin Margin</span>
                  <span>{booking.conversionPercentage}%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Travelers Section */}
          <div className="mt-8">
            <h4 className="text-lg font-semibold text-gray-900 mb-4">
              Travelers ({booking.travelers.length})
            </h4>
            <div className="space-y-4">
              {booking.travelers.map((traveler, index) => (
                <div key={index} className="border rounded-xl p-4 bg-gray-50">
                  <div className="flex items-center gap-2 mb-3">
                    <UserIcon className="w-5 h-5 text-blue-600" />
                    <h5 className="font-bold">Traveler {index + 1}</h5>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <p className="text-gray-500">Full Name</p>
                      <p className="font-medium">{traveler.fullName}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Gender</p>
                      <p>{traveler.gender || "—"}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Date of Birth</p>
                      <p>
                        {traveler.dateOfBirth
                          ? formatDate(traveler.dateOfBirth)
                          : "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-500">Food Preference</p>
                      <p>{traveler.foodPreference || "—"}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Passport Number</p>
                      <p>{traveler.passportNumber || "—"}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Passport Issue Date</p>
                      <p>
                        {traveler.issueDate
                          ? formatDate(traveler.issueDate)
                          : "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-500">Passport Expiry</p>
                      <p>
                        {traveler.expiryDate
                          ? formatDate(traveler.expiryDate)
                          : "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-500">Issue Country</p>
                      <p>{traveler.issueCountry || "—"}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">PAN Number</p>
                      <p>{traveler.panNumber || "—"}</p>
                    </div>
                  </div>

                  {/* Documents */}
                  {traveler.documents && (
                    <div className="mt-3 pt-3 border-t">
                      <div className="flex items-center gap-2 mb-2">
                        <DocsIcon className="w-4 h-4 text-blue-600" />
                        <span className="font-medium">Documents</span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                        {traveler.documents.passportFront && (
                          <a
                            href={traveler.documents.passportFront}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline text-sm"
                          >
                            Passport Front
                          </a>
                        )}
                        {traveler.documents.passportBack && (
                          <a
                            href={traveler.documents.passportBack}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline text-sm"
                          >
                            Passport Back
                          </a>
                        )}
                        {traveler.documents.panCard && (
                          <a
                            href={traveler.documents.panCard}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline text-sm"
                          >
                            PAN Card
                          </a>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-8 flex justify-end gap-3 border-t pt-6">
            <Button
              type="button"
              onClick={() => navigate("/admin-dashboard/bookings")}
              variant="outline"
              className="px-6 py-2.5"
            >
              Back to Bookings
            </Button>
            <Button
              type="button"
              onClick={() =>
                navigate(`/admin-dashboard/bookings/edit/${booking._id}`)
              }
              className="px-6 py-2.5"
              disabled={
                !canEdit ||
                booking.bookingStatus === "confirmed" ||
                booking.bookingStatus === "cancelled"
              }
              title={
                !canEdit
                  ? "You don't have permission to edit"
                  : booking.bookingStatus === "confirmed" ||
                      booking.bookingStatus === "cancelled"
                    ? "Cannot edit a confirmed or cancelled booking"
                    : "Edit booking"
              }
            >
              Edit Booking
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
