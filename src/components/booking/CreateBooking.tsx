/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useToast } from "../../context/ToastContext";
import { useAuth } from "../../context/AuthContext";
import {
  createBooking,
  Traveler,
  uploadTravelerDocument,
  updatePaymentStatus,
  CreateBookingPayload,
} from "../../api/booking.api";
import { getAllItineraries, Itinerary } from "../../api/itinerary.api";
import { getAllUsers, User } from "../../api/user.api";
import { UserIcon, DocsIcon, TrashBinIcon, DownloadIcon } from "../../icons";
import Button from "../ui/button/Button";
import Input from "../ui/form/InputField";
import Select from "../ui/form/Select";
import Label from "../ui/form/Label";
import Badge from "../ui/badge/Badge";
import FileInput from "../ui/form/FileInput";
import DatePicker from "../ui/form/date-picker";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../ui/table";
// NEW IMPORTS for pagination
import PaginationWithText from "../ui/pagination/PaginationWithText";
import { usePagination } from "../ui/pagination/usePagination";

export default function CreateBooking() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { user: currentUser } = useAuth();
  const isAdmin = ["superadmin", "admin", "staff"].includes(
    currentUser?.role?.toLowerCase() || "",
  );

  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);
  const [itineraries, setItineraries] = useState<Itinerary[]>([]);
  const [selectedItinerary, setSelectedItinerary] = useState<Itinerary | null>(
    null,
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [filteredItineraries, setFilteredItineraries] = useState<Itinerary[]>(
    [],
  );

  // Pagination for itineraries
  const {
    currentPage,
    totalPages,
    currentItems: paginatedItineraries,
    setCurrentPage,
  } = usePagination<Itinerary>({
    data: filteredItineraries,
    itemsPerPage: 10,
  });

  // Reset page when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  // Traveler states
  const [travelers, setTravelers] = useState<Traveler[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Admin: user selector
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string>("");

  // Payment states
  const [paymentStatus, setPaymentStatus] = useState<
    "pending" | "success" | "failed"
  >("pending");
  const [transactionId, setTransactionId] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<string>("");

  // Document states
  const [travelerDocs, setTravelerDocs] = useState<
    Record<number, Record<string, { file?: File; url?: string }>>
  >({});
  const fileInputRefs = useRef<
    Record<number, Record<string, HTMLInputElement | null>>
  >({});

  // Helper to get status badge color
  const getStatusColor = (status?: string) => {
    switch ((status || "").toLowerCase()) {
      case "draft":
        return "primary";
      case "published":
      case "available":
        return "success";
      case "booked":
      case "confirmed":
        return "warning";
      case "cancelled":
      case "deleted":
        return "error";
      default:
        return "primary";
    }
  };

  // Load itineraries and users (for admin)
  useEffect(() => {
    loadItineraries();
    if (isAdmin) {
      loadUsers();
    }
  }, []);

  useEffect(() => {
    if (searchTerm.trim() === "") {
      setFilteredItineraries(itineraries);
    } else {
      const filtered = itineraries.filter((it) => {
        const searchLower = searchTerm.toLowerCase();
        const itineraryId = it.itineraryId?.toLowerCase() || "";
        const destinationName =
          typeof it.destination === "object"
            ? (it.destination as any)?.name?.toLowerCase() || ""
            : "";
        const cityNames = Array.isArray((it as any).cities)
          ? (it as any).cities
              .map((c: any) => c.name?.toLowerCase() || "")
              .join(" ")
          : "";

        return (
          itineraryId.includes(searchLower) ||
          destinationName.includes(searchLower) ||
          cityNames.includes(searchLower)
        );
      });
      setFilteredItineraries(filtered);
    }
  }, [searchTerm, itineraries]);

  useEffect(() => {
    if (selectedItinerary?.totalTravelers) {
      const initialTravelers: Traveler[] = Array.from(
        { length: selectedItinerary.totalTravelers },
        (_) => ({
          fullName: "",
          gender: undefined,
          dateOfBirth: "",
          passportNumber: "",
          issueDate: "",
          expiryDate: "",
          issueCountry: "",
          panNumber: "",
          foodPreference: "Veg",
          documents: {},
        }),
      );
      setTravelers(initialTravelers);

      const initialDocs: Record<
        number,
        Record<string, { file?: File; url?: string }>
      > = {};
      for (let i = 0; i < selectedItinerary.totalTravelers; i++) {
        initialDocs[i] = {};
      }
      setTravelerDocs(initialDocs);
    }
  }, [selectedItinerary?.totalTravelers]);

  const loadItineraries = async () => {
    try {
      setLoading(true);
      const data = await getAllItineraries();
      const availableItineraries = data.filter(
        (it) => it.status === "confirmed",
      );
      setItineraries(availableItineraries);
      setFilteredItineraries(availableItineraries);
    } catch (error) {
      showToast({
        variant: "error",
        title: "Error",
        message: "Failed to load itineraries.",
      });
    } finally {
      setLoading(false);
    }
  };

  const loadUsers = async () => {
    try {
      const data = await getAllUsers();
      setUsers(data.filter((u) => u.status === "active"));
    } catch (error) {
      console.error("Failed to load users", error);
    }
  };

  const handleSelectItinerary = (itinerary: Itinerary) => {
    if ((itinerary.status as string) === "booked") {
      showToast({
        variant: "warning",
        title: "Already Booked",
        message: "This itinerary is already booked. Please select another one.",
      });
      return;
    }
    setSelectedItinerary(itinerary);
    setStep(2);
  };

  const handleTravelerChange = (
    index: number,
    field: keyof Traveler,
    value: any,
  ) => {
    let processedValue = value;
    if (value instanceof Date) {
      processedValue = value.toISOString().split("T")[0];
    } else if (value === null) {
      processedValue = "";
    }

    const updatedTravelers = [...travelers];
    updatedTravelers[index] = {
      ...updatedTravelers[index],
      [field]: processedValue,
    };
    setTravelers(updatedTravelers);

    if (errors[`traveler-${index}-${field}`]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[`traveler-${index}-${field}`];
        return newErrors;
      });
    }
  };

  const handleDocumentSelect = (
    travelerIndex: number,
    documentType: "passportFront" | "passportBack" | "panCard",
    files: FileList | null,
  ) => {
    if (!files || files.length === 0) return;

    const file = files[0];
    const validTypes = [
      "image/jpeg",
      "image/jpg",
      "image/png",
      "application/pdf",
    ];
    if (!validTypes.includes(file.type)) {
      showToast({
        variant: "error",
        title: "Invalid File",
        message: "Please upload only JPG, PNG, or PDF files.",
      });
      return;
    }

    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      showToast({
        variant: "error",
        title: "File Too Large",
        message: "File size must be less than 5MB.",
      });
      return;
    }

    setTravelerDocs((prev) => ({
      ...prev,
      [travelerIndex]: {
        ...prev[travelerIndex],
        [documentType]: { file, url: URL.createObjectURL(file) },
      },
    }));
  };

  const removeSelectedDocument = (
    travelerIndex: number,
    documentType: string,
  ) => {
    setTravelerDocs((prev) => {
      const updated = { ...prev };
      if (updated[travelerIndex]?.[documentType]) {
        if (updated[travelerIndex][documentType].url?.startsWith("blob:")) {
          URL.revokeObjectURL(updated[travelerIndex][documentType].url!);
        }
        delete updated[travelerIndex][documentType];
      }
      return updated;
    });
  };

  const validateTravelers = (): boolean => {
    const newErrors: Record<string, string> = {};

    travelers.forEach((traveler, index) => {
      if (!traveler.fullName.trim()) {
        newErrors[`traveler-${index}-fullName`] = "Full name is required";
      }

      if (traveler.passportNumber && !traveler.issueDate) {
        newErrors[`traveler-${index}-issueDate`] =
          "Passport issue date is required";
      }

      if (traveler.passportNumber && !traveler.expiryDate) {
        newErrors[`traveler-${index}-expiryDate`] =
          "Passport expiry date is required";
      }

      if (
        traveler.dateOfBirth &&
        !/^\d{4}-\d{2}-\d{2}$/.test(traveler.dateOfBirth)
      ) {
        newErrors[`traveler-${index}-dateOfBirth`] =
          "Date must be in YYYY-MM-DD format";
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleCreateBooking = async () => {
    if (!selectedItinerary) {
      showToast({
        variant: "error",
        title: "Error",
        message: "No itinerary selected.",
      });
      return;
    }

    if (!validateTravelers()) {
      showToast({
        variant: "error",
        title: "Validation Error",
        message: "Please fix all traveler information errors.",
      });
      return;
    }

    try {
      setLoading(true);

      const travelersPayload = travelers.map((t) => ({
        ...t,
        documents: {},
      }));

      const bookingPayload: CreateBookingPayload = {
        itineraryId: selectedItinerary._id,
        travelers: travelersPayload,
      };

      if (isAdmin && selectedUserId) {
        bookingPayload.userId = selectedUserId;
      }

      const bookingData = await createBooking(bookingPayload);
      const bookingId = bookingData._id;

      const uploadPromises: Promise<any>[] = [];
      for (let i = 0; i < travelers.length; i++) {
        const docGroup = travelerDocs[i];
        if (!docGroup) continue;
        for (const [docType, fileObj] of Object.entries(docGroup)) {
          if (fileObj.file) {
            uploadPromises.push(
              uploadTravelerDocument(
                bookingId,
                i,
                docType as "passportFront" | "passportBack" | "panCard",
                fileObj.file,
              ).catch((err) => {
                console.error(
                  `Failed to upload ${docType} for traveler ${i}:`,
                  err,
                );
              }),
            );
          }
        }
      }
      await Promise.all(uploadPromises);

      const trimmedTransactionId = transactionId.trim();
      const shouldUpdatePayment =
        (paymentStatus === "success" && trimmedTransactionId) ||
        paymentStatus === "failed" ||
        (paymentStatus === "pending" && trimmedTransactionId);

      if (shouldUpdatePayment) {
        try {
          await updatePaymentStatus(
            bookingId,
            paymentStatus,
            trimmedTransactionId || undefined,
          );
          showToast({
            variant: "success",
            title: "Payment Updated",
            message: "Payment status has been updated successfully.",
          });
        } catch (paymentErr: any) {
          console.error("Payment update error details:", paymentErr);
          showToast({
            variant: "warning",
            title: "Payment Update Failed",
            message:
              paymentErr.message ||
              "Booking created but payment status could not be updated.",
          });
        }
      }

      showToast({
        variant: "success",
        title: "Booking Created",
        message: "Booking has been created successfully with documents.",
      });

      navigate("/admin-dashboard/bookings");
    } catch (error: any) {
      showToast({
        variant: "error",
        title: "Error",
        message: error.message || "Failed to create booking.",
      });
    } finally {
      setLoading(false);
    }
  };

  const getFileName = (file: File) => {
    if (file.name.length > 20) {
      return `${file.name.substring(0, 10)}...${file.name.substring(file.name.lastIndexOf("."))}`;
    }
    return file.name;
  };

  // ------- Rendering helpers -------
  const renderStepIndicator = () => (
    <div className="flex items-center justify-center mb-8">
      <div className="flex items-center space-x-4">
        <div
          className={`flex items-center ${step >= 1 ? "text-blue-600" : "text-gray-400"}`}
        >
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center ${
              step >= 1 ? "bg-blue-600 text-white" : "bg-gray-200"
            }`}
          >
            1
          </div>
          <span className="ml-2 font-medium">Select Itinerary</span>
        </div>
        <div
          className={`w-16 h-1 ${step >= 2 ? "bg-blue-600" : "bg-gray-200"}`}
        />
        <div
          className={`flex items-center ${step >= 2 ? "text-blue-600" : "text-gray-400"}`}
        >
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center ${
              step >= 2 ? "bg-blue-600 text-white" : "bg-gray-200"
            }`}
          >
            2
          </div>
          <span className="ml-2 font-medium">Traveler Details</span>
        </div>
        <div
          className={`w-16 h-1 ${step >= 3 ? "bg-blue-600" : "bg-gray-200"}`}
        />
        <div
          className={`flex items-center ${step >= 3 ? "text-blue-600" : "text-gray-400"}`}
        >
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center ${
              step >= 3 ? "bg-blue-600 text-white" : "bg-gray-200"
            }`}
          >
            3
          </div>
          <span className="ml-2 font-medium">Payment & Create</span>
        </div>
      </div>
    </div>
  );

  const renderItinerarySummary = () => {
    if (!selectedItinerary) return null;

    return (
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-100">
              <UserIcon className="w-6 h-6 text-blue-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900">
              Selected Itinerary
            </h2>
          </div>
          <Badge color="success">
            {selectedItinerary.status || "Available"}
          </Badge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <p className="text-sm text-gray-500">Itinerary ID</p>
            <p className="text-lg font-bold text-gray-900">
              {selectedItinerary.itineraryId || "N/A"}
            </p>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <p className="text-sm text-gray-500">Total Days</p>
            <p className="text-2xl font-bold text-gray-900">
              {selectedItinerary.totalDays}
            </p>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <p className="text-sm text-gray-500">Total Travelers</p>
            <p className="text-2xl font-bold text-gray-900">
              {selectedItinerary.totalTravelers || 1}
            </p>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <p className="text-sm text-gray-500">Total Cost (INR)</p>
            <p className="text-2xl font-bold text-gray-900">
              ₹
              {selectedItinerary.pricing?.totalCost?.toLocaleString("en-IN") ||
                "0"}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <p className="text-sm text-gray-500">Travel Type</p>
            <p className="font-medium text-gray-900">
              {selectedItinerary.travelType || "N/A"}
            </p>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <p className="text-sm text-gray-500">Departure City</p>
            <p className="font-medium text-gray-900">
              {selectedItinerary.departureCity || "N/A"}
            </p>
          </div>
        </div>

        {(selectedItinerary as any).cities &&
          (selectedItinerary as any).cities.length > 0 && (
            <div className="mt-4">
              <p className="text-sm text-gray-500 mb-2">Cities:</p>
              <div className="flex flex-wrap gap-2">
                {(selectedItinerary as any).cities.map(
                  (city: any, index: number) => (
                    <span
                      key={index}
                      className="bg-white px-3 py-1 rounded-full text-sm font-medium"
                    >
                      {city.name}
                    </span>
                  ),
                )}
              </div>
            </div>
          )}

        <div className="mt-4 pt-4 border-t border-gray-200">
          <button
            onClick={() => {
              setSelectedItinerary(null);
              setStep(1);
            }}
            className="text-blue-600 hover:text-blue-800 font-medium"
          >
            ← Select Different Itinerary
          </button>
        </div>
      </div>
    );
  };

  const renderStep1 = () => (
    <div className="bg-white rounded-2xl border border-gray-200 p-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-lg bg-blue-100">
          <UserIcon className="w-6 h-6 text-blue-600" />
        </div>
        <h3 className="text-xl font-bold text-gray-900">
          Select Itinerary for Booking
        </h3>
      </div>

      {/* Search Bar */}
      <div className="mb-6">
        <div className="relative">
          <UserIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
          <Input
            type="text"
            placeholder="Search by itinerary ID, destination, or city..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
          <span className="ml-3 text-gray-600">Loading itineraries...</span>
        </div>
      ) : filteredItineraries.length === 0 ? (
        <div className="text-center py-12 border-2 border-dashed border-gray-300 rounded-2xl bg-gray-50">
          <div className="text-gray-500 text-lg mb-2">
            {searchTerm
              ? "No matching itineraries found"
              : "No itineraries available"}
          </div>
          <div className="text-gray-400 text-sm">
            {searchTerm
              ? "Try a different search term"
              : "All itineraries are booked or unavailable"}
          </div>
        </div>
      ) : (
        <>
          <div className="w-full overflow-x-auto">
            <Table className="min-w-[1000px] sm:min-w-full">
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
                    Destination
                  </TableCell>
                  <TableCell
                    isHeader
                    className="py-3 px-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                  >
                    Days
                  </TableCell>
                  <TableCell
                    isHeader
                    className="py-3 px-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                  >
                    Cost (INR)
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
                    Action
                  </TableCell>
                </TableRow>
              </TableHeader>

              <TableBody className="divide-y divide-gray-100 dark:divide-gray-800">
                {paginatedItineraries.map((itinerary) => (
                  <TableRow key={itinerary._id}>
                    <TableCell className="py-3 px-3 text-gray-800 text-theme-sm dark:text-gray-300 whitespace-nowrap font-medium">
                      {itinerary.itineraryId || "N/A"}
                    </TableCell>
                    <TableCell className="py-3 px-3 text-gray-800 text-theme-sm dark:text-gray-300 whitespace-nowrap font-medium">
                      {typeof itinerary.destination === "object"
                        ? (itinerary.destination as any)?.name || "N/A"
                        : "N/A"}
                    </TableCell>
                    <TableCell className="py-3 px-3 text-gray-800 text-theme-sm dark:text-gray-300 whitespace-nowrap font-medium">
                      {itinerary.totalDays}
                    </TableCell>
                    <TableCell className="py-3 px-3 text-gray-800 text-theme-sm dark:text-gray-300 whitespace-nowrap font-medium">
                      ₹
                      {itinerary.pricing?.totalCost?.toLocaleString("en-IN") ||
                        "0"}
                    </TableCell>
                    <TableCell className="py-3 px-3 text-gray-800 text-theme-sm dark:text-gray-300 whitespace-nowrap font-medium">
                      <Badge color={getStatusColor(itinerary.status)}>
                        {itinerary.status || "draft"}
                      </Badge>
                    </TableCell>
                    <TableCell className="py-3 px-3 text-theme-sm whitespace-nowrap">
                      <Button
                        onClick={() => handleSelectItinerary(itinerary)}
                        size="sm"
                        disabled={(itinerary.status as string) === "booked"}
                      >
                        {(itinerary.status as string) === "booked"
                          ? "Booked"
                          : "Book Now"}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {filteredItineraries.length > 0 && (
            <div className="mt-6 border-t border-gray-200 pt-4">
              <PaginationWithText
                currentPage={currentPage}
                totalPages={totalPages}
                totalItems={filteredItineraries.length}
                itemsPerPage={10}
                onPageChange={setCurrentPage}
              />
            </div>
          )}
        </>
      )}

      <div className="flex justify-end gap-3 pt-6 border-t mt-6">
        <Button
          type="button"
          onClick={() => navigate(-1)}
          disabled={loading}
          variant="outline"
        >
          Cancel
        </Button>
        <Button
          type="button"
          onClick={() => navigate("/admin-dashboard/bookings")}
          variant="outline"
        >
          View All Bookings
        </Button>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="bg-white rounded-2xl border border-gray-200 p-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-lg bg-blue-100">
          <UserIcon className="w-6 h-6 text-blue-600" />
        </div>
        <h3 className="text-xl font-bold text-gray-900">
          Traveler Information & Documents
        </h3>
      </div>

      <p className="text-gray-600 mb-6">
        Please provide details for all travelers (
        {selectedItinerary?.totalTravelers || 1} traveler(s)).
      </p>

      <div className="space-y-8">
        {travelers.map((traveler, index) => (
          <div key={index} className="border border-gray-200 rounded-xl p-6">
            <h4 className="text-lg font-semibold text-gray-900 mb-4">
              Traveler {index + 1}
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Full Name */}
              <div>
                <Label>Full Name *</Label>
                <Input
                  value={traveler.fullName}
                  onChange={(e) =>
                    handleTravelerChange(index, "fullName", e.target.value)
                  }
                  placeholder="Enter full name"
                  error={!!errors[`traveler-${index}-fullName`]}
                />
                {errors[`traveler-${index}-fullName`] && (
                  <p className="text-sm text-red-600 mt-1">
                    {errors[`traveler-${index}-fullName`]}
                  </p>
                )}
              </div>

              {/* Gender */}
              <div>
                <Label>Gender</Label>
                <Select
                  value={traveler.gender || ""}
                  options={[
                    { value: "", label: "Select Gender" },
                    { value: "Male", label: "Male" },
                    { value: "Female", label: "Female" },
                    { value: "Other", label: "Other" },
                  ]}
                  onChange={(value) =>
                    handleTravelerChange(index, "gender", value)
                  }
                />
              </div>

              {/* Date of Birth */}
              <div>
                <Label>Date of Birth</Label>
                <DatePicker
                  id={`dob-${index}`}
                  value={
                    traveler.dateOfBirth ? new Date(traveler.dateOfBirth) : null
                  }
                  onChange={(date) =>
                    handleTravelerChange(index, "dateOfBirth", date)
                  }
                  maxDate={new Date()}
                  placeholder="Select date of birth"
                />
                {errors[`traveler-${index}-dateOfBirth`] && (
                  <p className="text-sm text-red-600 mt-1">
                    {errors[`traveler-${index}-dateOfBirth`]}
                  </p>
                )}
              </div>

              {/* Food Preference */}
              <div>
                <Label>Food Preference</Label>
                <Select
                  value={traveler.foodPreference || "Veg"}
                  options={[
                    { value: "Veg", label: "Vegetarian" },
                    { value: "Non-Veg", label: "Non-Vegetarian" },
                  ]}
                  onChange={(value) =>
                    handleTravelerChange(index, "foodPreference", value)
                  }
                />
              </div>

              {/* Passport Number */}
              <div>
                <Label>Passport Number</Label>
                <Input
                  value={traveler.passportNumber || ""}
                  onChange={(e) =>
                    handleTravelerChange(
                      index,
                      "passportNumber",
                      e.target.value,
                    )
                  }
                  placeholder="Enter passport number"
                />
              </div>

              {/* Issue Date */}
              <div>
                <Label>Passport Issue Date</Label>
                <DatePicker
                  id={`issue-${index}`}
                  value={
                    traveler.issueDate ? new Date(traveler.issueDate) : null
                  }
                  onChange={(date) =>
                    handleTravelerChange(index, "issueDate", date)
                  }
                  maxDate={new Date()}
                  placeholder="Select issue date"
                />
                {errors[`traveler-${index}-issueDate`] && (
                  <p className="text-sm text-red-600 mt-1">
                    {errors[`traveler-${index}-issueDate`]}
                  </p>
                )}
              </div>

              {/* Expiry Date */}
              <div>
                <Label>Passport Expiry Date</Label>
                <DatePicker
                  id={`expiry-${index}`}
                  value={
                    traveler.expiryDate ? new Date(traveler.expiryDate) : null
                  }
                  onChange={(date) =>
                    handleTravelerChange(index, "expiryDate", date)
                  }
                  minDate={new Date()}
                  placeholder="Select expiry date"
                />
                {errors[`traveler-${index}-expiryDate`] && (
                  <p className="text-sm text-red-600 mt-1">
                    {errors[`traveler-${index}-expiryDate`]}
                  </p>
                )}
              </div>

              {/* Issue Country */}
              <div>
                <Label>Passport Issue Country</Label>
                <Input
                  value={traveler.issueCountry || ""}
                  onChange={(e) =>
                    handleTravelerChange(index, "issueCountry", e.target.value)
                  }
                  placeholder="Enter country"
                />
              </div>

              {/* PAN Number */}
              <div>
                <Label>PAN Number</Label>
                <Input
                  value={traveler.panNumber || ""}
                  onChange={(e) =>
                    handleTravelerChange(index, "panNumber", e.target.value)
                  }
                  placeholder="Enter PAN number"
                />
              </div>
            </div>

            {/* Document Upload Section */}
            <div className="mt-6 pt-6 border-t border-gray-200">
              <div className="flex items-center gap-2 mb-4">
                <DocsIcon className="w-5 h-5 text-blue-600" />
                <h5 className="font-semibold text-gray-900">
                  Traveler Documents
                </h5>
                <span className="text-xs text-gray-500 ml-2">
                  (Optional, upload after booking creation)
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Passport Front */}
                <div className="border border-gray-300 rounded-lg p-4">
                  <Label className="mb-2">Passport Front</Label>
                  <div className="space-y-2">
                    <FileInput
                      accept=".jpg,.jpeg,.png,.pdf"
                      className="hidden"
                      ref={(el) => {
                        if (!fileInputRefs.current[index])
                          fileInputRefs.current[index] = {};
                        fileInputRefs.current[index].passportFront = el;
                      }}
                      onChange={(e) =>
                        handleDocumentSelect(
                          index,
                          "passportFront",
                          e.target.files,
                        )
                      }
                    />
                    {travelerDocs[index]?.passportFront?.url ? (
                      <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-lg p-3">
                        <div className="flex items-center gap-2">
                          <DocsIcon className="w-4 h-4 text-green-600" />
                          <span className="text-sm text-gray-700 truncate">
                            {travelerDocs[index].passportFront.file
                              ? getFileName(
                                  travelerDocs[index].passportFront.file!,
                                )
                              : "Passport Front"}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            removeSelectedDocument(index, "passportFront")
                          }
                          className="text-red-600 hover:text-red-800"
                        >
                          <TrashBinIcon className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          fileInputRefs.current[index]?.passportFront?.click()
                        }
                        className="w-full flex items-center justify-center gap-2 border-2 border-dashed border-gray-300 rounded-lg p-3 hover:border-blue-500 hover:bg-blue-50 transition-colors"
                      >
                        <DownloadIcon className="w-5 h-5 text-gray-400" />
                        <span className="text-sm text-gray-600">
                          Select File
                        </span>
                      </button>
                    )}
                    <p className="text-xs text-gray-500">
                      JPG, PNG, PDF (Max 5MB)
                    </p>
                  </div>
                </div>

                {/* Passport Back */}
                <div className="border border-gray-300 rounded-lg p-4">
                  <Label className="mb-2">Passport Back</Label>
                  <div className="space-y-2">
                    <FileInput
                      accept=".jpg,.jpeg,.png,.pdf"
                      className="hidden"
                      ref={(el) => {
                        if (!fileInputRefs.current[index])
                          fileInputRefs.current[index] = {};
                        fileInputRefs.current[index].passportBack = el;
                      }}
                      onChange={(e) =>
                        handleDocumentSelect(
                          index,
                          "passportBack",
                          e.target.files,
                        )
                      }
                    />
                    {travelerDocs[index]?.passportBack?.url ? (
                      <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-lg p-3">
                        <div className="flex items-center gap-2">
                          <DocsIcon className="w-4 h-4 text-green-600" />
                          <span className="text-sm text-gray-700 truncate">
                            {travelerDocs[index].passportBack.file
                              ? getFileName(
                                  travelerDocs[index].passportBack.file!,
                                )
                              : "Passport Back"}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            removeSelectedDocument(index, "passportBack")
                          }
                          className="text-red-600 hover:text-red-800"
                        >
                          <TrashBinIcon className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          fileInputRefs.current[index]?.passportBack?.click()
                        }
                        className="w-full flex items-center justify-center gap-2 border-2 border-dashed border-gray-300 rounded-lg p-3 hover:border-blue-500 hover:bg-blue-50 transition-colors"
                      >
                        <DownloadIcon className="w-5 h-5 text-gray-400" />
                        <span className="text-sm text-gray-600">
                          Select File
                        </span>
                      </button>
                    )}
                    <p className="text-xs text-gray-500">
                      JPG, PNG, PDF (Max 5MB)
                    </p>
                  </div>
                </div>

                {/* PAN Card */}
                <div className="border border-gray-300 rounded-lg p-4">
                  <Label className="mb-2">PAN Card</Label>
                  <div className="space-y-2">
                    <FileInput
                      accept=".jpg,.jpeg,.png,.pdf"
                      className="hidden"
                      ref={(el) => {
                        if (!fileInputRefs.current[index])
                          fileInputRefs.current[index] = {};
                        fileInputRefs.current[index].panCard = el;
                      }}
                      onChange={(e) =>
                        handleDocumentSelect(index, "panCard", e.target.files)
                      }
                    />
                    {travelerDocs[index]?.panCard?.url ? (
                      <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-lg p-3">
                        <div className="flex items-center gap-2">
                          <DocsIcon className="w-4 h-4 text-green-600" />
                          <span className="text-sm text-gray-700 truncate">
                            {travelerDocs[index].panCard.file
                              ? getFileName(travelerDocs[index].panCard.file!)
                              : "PAN Card"}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            removeSelectedDocument(index, "panCard")
                          }
                          className="text-red-600 hover:text-red-800"
                        >
                          <TrashBinIcon className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          fileInputRefs.current[index]?.panCard?.click()
                        }
                        className="w-full flex items-center justify-center gap-2 border-2 border-dashed border-gray-300 rounded-lg p-3 hover:border-blue-500 hover:bg-blue-50 transition-colors"
                      >
                        <DownloadIcon className="w-5 h-5 text-gray-400" />
                        <span className="text-sm text-gray-600">
                          Select File
                        </span>
                      </button>
                    )}
                    <p className="text-xs text-gray-500">
                      JPG, PNG, PDF (Max 5MB)
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex justify-between gap-3 pt-6 border-t">
        <Button
          type="button"
          onClick={() => setStep(1)}
          disabled={loading}
          variant="outline"
        >
          ← Back to Itinerary Selection
        </Button>
        <Button
          type="button"
          onClick={() => setStep(3)}
          disabled={loading}
          className="px-6 py-2.5"
        >
          Proceed to Payment
        </Button>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="bg-white rounded-2xl border border-gray-200 p-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-lg bg-blue-100">
          <UserIcon className="w-6 h-6 text-blue-600" />
        </div>
        <h3 className="text-xl font-bold text-gray-900">
          Payment & Create Booking
        </h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left Column: Summary */}
        <div>
          <div className="bg-gray-50 rounded-xl p-6">
            <h4 className="text-lg font-semibold text-gray-900 mb-4">
              Booking Summary
            </h4>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">Itinerary Cost</span>
                <span className="font-medium">
                  ₹
                  {selectedItinerary?.pricing?.totalCost?.toLocaleString(
                    "en-IN",
                  ) || "0"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Total Travelers</span>
                <span className="font-medium">
                  {selectedItinerary?.totalTravelers || 1}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Total Days</span>
                <span className="font-medium">
                  {selectedItinerary?.totalDays || 0}
                </span>
              </div>
              <div className="pt-3 border-t border-gray-200">
                <div className="flex justify-between">
                  <span className="text-lg font-bold text-gray-900">
                    Total Amount
                  </span>
                  <span className="text-lg font-bold text-blue-600">
                    ₹
                    {selectedItinerary?.pricing?.totalCost?.toLocaleString(
                      "en-IN",
                    ) || "0"}
                  </span>
                </div>
                <div className="flex justify-between text-sm text-gray-500 mt-1">
                  <span>≈ USD</span>
                  <span>
                    $
                    {selectedItinerary?.pricing?.totalCostUSD?.toFixed(2) ||
                      (
                        (selectedItinerary?.pricing?.totalCost || 0) * 0.012
                      ).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Payment Details */}
          <div className="mt-6 bg-gray-50 rounded-xl p-6">
            <h4 className="text-lg font-semibold text-gray-900 mb-4">
              Payment Details
            </h4>
            <div className="space-y-4">
              <div>
                <Label>Payment Status</Label>
                <Select
                  value={paymentStatus}
                  options={[
                    { value: "pending", label: "Pending" },
                    { value: "success", label: "Success" },
                    { value: "failed", label: "Failed" },
                  ]}
                  onChange={(value) =>
                    setPaymentStatus(value as "pending" | "success" | "failed")
                  }
                />
                <p className="text-xs text-gray-500 mt-1">
                  If you select "Success", a transaction ID is required.
                </p>
              </div>

              <div>
                <Label>Transaction ID</Label>
                <Input
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value)}
                  placeholder="Enter transaction ID (required for success)"
                />
              </div>

              <div>
                <Label>Payment Method (for reference)</Label>
                <Select
                  value={paymentMethod}
                  options={[
                    { value: "", label: "Select payment method" },
                    { value: "cash", label: "Cash" },
                  ]}
                  onChange={setPaymentMethod}
                />
                <p className="text-xs text-gray-500 mt-1">
                  For cash payments, keep status "Pending" and update later
                  after receipt.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Admin Options */}
        <div>
          {isAdmin && (
            <div className="bg-gray-50 rounded-xl p-6">
              <h4 className="text-lg font-semibold text-gray-900 mb-4">
                Admin Options
              </h4>
              <div>
                <Label>Book on behalf of user</Label>
                <Select
                  value={selectedUserId}
                  options={[
                    {
                      value: "",
                      label: "Select a user (leave empty for self)",
                    },
                    ...users.map((u) => ({
                      value: u._id,
                      label: `${u.fullName || u.email} (${u.email})`,
                    })),
                  ]}
                  onChange={setSelectedUserId}
                />
                <p className="text-sm text-gray-500 mt-2">
                  If you don't select a user, the booking will be created under
                  your own account.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="flex justify-between gap-3 pt-6 border-t mt-6">
        <Button
          type="button"
          onClick={() => setStep(2)}
          disabled={loading}
          variant="outline"
        >
          ← Back to Traveler Details
        </Button>
        <div className="flex gap-3">
          <Button
            type="button"
            onClick={() => navigate("/admin-dashboard/bookings")}
            variant="outline"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleCreateBooking}
            disabled={
              loading || (paymentStatus === "success" && !transactionId)
            }
            className="px-6 py-2.5"
          >
            {loading ? (
              <div className="flex items-center gap-2">
                <svg
                  className="animate-spin h-4 w-4 text-white"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                Creating Booking...
              </div>
            ) : (
              "Create Booking"
            )}
          </Button>
        </div>
      </div>
    </div>
  );

  if (loading && step === 1 && itineraries.length === 0) {
    return (
      <div className="max-w-7xl mx-auto py-12">
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
          <span className="ml-3 text-gray-600">Loading itineraries...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-6 mb-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 rounded-lg bg-blue-100">
            <UserIcon className="w-6 h-6 text-blue-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">
            Create New Booking
          </h1>
        </div>
        <p className="text-gray-600">
          {step === 1 && "Select an itinerary to book"}
          {step === 2 && "Enter traveler information and upload documents"}
          {step === 3 && "Set payment details and create booking"}
        </p>
      </div>

      {renderStepIndicator()}

      {step === 1 && renderStep1()}
      {step === 2 && (
        <>
          {renderItinerarySummary()}
          {renderStep2()}
        </>
      )}
      {step === 3 && (
        <>
          {renderItinerarySummary()}
          {renderStep3()}
        </>
      )}
    </div>
  );
}
