/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useToast } from "../../context/ToastContext";
import { useAuth } from "../../context/AuthContext";

// Reusable UI components
import Label from "../ui/form/Label";
import Input from "../ui/form/InputField";
import Button from "../ui/button/Button";
import Select from "../ui/form/Select";
import DatePicker from "../ui/form/date-picker";

// Icons
import {
  CalenderIcon,
  TaskIcon,
  PencilIcon,
  ErrorIcon,
  InfoIcon,
  BoltIcon,
  TrashBinIcon,
  PlusIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  LockIcon,
} from "../../icons";

// API modules
import { getAllCities, City } from "../../api/cities.api";
import { getAllActivities, Activity } from "../../api/activities.api";
import {
  initializeItinerary,
  getItineraryById,
  updateItineraryActivities,
  recalculateItineraryPrice,
  bookItinerary,
  Itinerary,
  TravelType,
  PackageOption,
  ItineraryDay,
  UpdateActivitiesPayload,
  DayActivity,
  RoomConfig,
} from "../../api/itinerary.api";
import { getAllUsers } from "../../api/user.api";
import { RefreshCcwIcon } from "lucide-react";

/* ---------------------- Types ---------------------- */
type Step = 1 | 2 | 3 | 4;

interface FormData {
  travelType: TravelType;
  roomsData: RoomConfig[];
  destinationId: string;
  selectedPackage: PackageOption;
  departureCity: string;
  departureDate: string;
  cityIds: string[];
  userId: string;
}

const defaultForm: FormData = {
  travelType: "Solo",
  roomsData: [{ adults: 1, children: 0, childAges: [] }],
  destinationId: "",
  selectedPackage: "7-8",
  departureCity: "",
  departureDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    .toISOString()
    .split("T")[0],
  cityIds: [],
  userId: "",
};

/* ---------------------- Helper Functions ---------------------- */
const getActivityWeight = (badge?: string): number => {
  switch (badge) {
    case "Quarter Day":
      return 0.25;
    case "Half Day":
      return 0.5;
    case "Full Day":
    case "Overnight":
      return 1.0;
    default:
      return 0.25;
  }
};

const safeId = (val: any): string =>
  typeof val === "string" ? val : (val?._id ?? "");

const getActivityId = (act: any): string => {
  if (!act) return "";

  // 1. If act has an `activity` field, that's the reference to the Activity document
  if (act.activity) {
    const nested = act.activity;
    return typeof nested === "string" ? nested : (nested._id?.toString() ?? "");
  }

  // 2. If act is a string, assume it's the ID
  if (typeof act === "string") return act;

  // 3. Fallback to the subdocument's _id (should be rare)
  if (act._id) return act._id.toString();

  return "";
};

const calculateDayCapacity = (activities: DayActivity[]): number => {
  const flightUsed = activities
    .filter((a) => a.isFlight)
    .reduce((sum, f) => sum + (f.durationWeight || 0.25), 0);
  const nonFlightUsed = activities
    .filter((a) => !a.isFlight)
    .reduce((sum, a) => sum + a.durationWeight, 0);
  return flightUsed + nonFlightUsed;
};

/* ---------- Normalizers ---------- */
const normalizeDayActivity = (a: any): DayActivity => {
  const activityId = getActivityId(a);
  return {
    activity: activityId,
    name: a?.name ?? a?.activity?.name ?? "",
    durationWeight: Number(a?.durationWeight ?? 0) || 0,
    startTime: a?.startTime ?? "09:00",
    price: Number(a?.price ?? 0) || 0,
    transferCharge: Number(a?.transferCharge ?? 0) || 0,
    city: safeId(a?.city ?? a?.city?._id ?? a?.city),
    isFlight: Boolean(a?.isFlight),
    flightType: a?.flightType ?? null,
    order: Number(a?.order ?? 0) || 0,
  };
};

const normalizeItinerary = (it: Itinerary): Itinerary => {
  if (!it || !it.days) return it;
  return {
    ...it,
    days: it.days.map((d) => ({
      ...d,
      activities: d.activities.map((a: any) => normalizeDayActivity(a)),
      capacityUsed: calculateDayCapacity(
        d.activities.map((a: any) => normalizeDayActivity(a)),
      ),
    })),
  } as Itinerary;
};

/* ---------------------- Component ---------------------- */
export default function ItineraryBuilder() {
  const { id: itineraryId } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { user: currentUser } = useAuth();

  useEffect(() => {
    if (!currentUser) {
      showToast({
        variant: "error",
        title: "Unauthorized",
        message: "Please log in to access this page.",
      });
      navigate("/signin");
    }
  }, [currentUser, navigate, showToast]);

  const isAdmin = ["SuperAdmin", "Admin", "Staff"].includes(
    String(currentUser?.role),
  );

  // ---------- State ----------
  const [step, setStep] = useState<Step>(1);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState<FormData>(defaultForm);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [cities, setCities] = useState<City[]>([]);
  const [_users, setUsers] = useState<any[]>([]);
  const [activitiesMap, setActivitiesMap] = useState<
    Record<string, Activity[]>
  >({});
  const [loadingCities, setLoadingCities] = useState(false);

  const [itinerary, setItinerary] = useState<Itinerary | null>(null);
  const [expandedCities, setExpandedCities] = useState<string[]>([]);
  const [showDaySelector, setShowDaySelector] = useState<
    Record<string, boolean>
  >({});
  const [refreshing, setRefreshing] = useState(false);

  // ---------- Load master data ----------
  useEffect(() => {
    (async () => {
      setLoadingCities(true);
      try {
        const [citiesData, usersData] = await Promise.all([
          getAllCities(),
          getAllUsers(),
        ]);
        setCities(citiesData.filter((c) => c.status === "published"));
        setUsers(
          usersData.filter(
            (u: any) =>
              u.role?.toLowerCase() === "user" && u.status === "active",
          ),
        );
      } catch (err: any) {
        if (err?.response?.status === 401) {
          showToast({
            variant: "error",
            title: "Session Expired",
            message: "Please log in again.",
          });
          navigate("/signin");
        } else {
          showToast({
            variant: "error",
            title: "Error",
            message: "Failed to load data",
          });
        }
      } finally {
        setLoadingCities(false);
      }
    })();
  }, [showToast, navigate]);

  // ---------- Load existing itinerary if editing ----------
  useEffect(() => {
    if (!itineraryId) return;
    setLoading(true);
    (async () => {
      try {
        const existing = await getItineraryById(itineraryId);
        const normalized = normalizeItinerary(existing);
        setItinerary(normalized);
        setForm({
          userId: safeId(existing.user),
          destinationId: safeId(existing.destination),
          travelType: existing.travelType,
          roomsData: existing.rooms,
          departureCity: existing.departureCity,
          departureDate: existing.departureDate.split("T")[0],
          selectedPackage: existing.selectedPackage,
          cityIds: existing.cityAllocations.map((c) => safeId(c.city)),
        });
        setStep(3); // Go directly to daily plan
      } catch (err: any) {
        if (err?.response?.status === 401) {
          navigate("/signin");
        } else {
          showToast({
            variant: "error",
            title: "Error",
            message: "Failed to load itinerary",
          });
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [itineraryId, showToast, navigate]);

  // ---------- Refresh all city activities (centralised) ----------
  const refreshAllCitiesActivities = async () => {
    if (!form.cityIds.length) return;
    const promises = form.cityIds.map(async (cityId) => {
      try {
        const acts = await getAllActivities(cityId);
        const filtered = acts.filter(
          (a) => safeId(a.city) === cityId && a.status === "published",
        );
        return { cityId, activities: filtered };
      } catch (err) {
        console.warn(`Failed to refresh activities for city ${cityId}`, err);
        return { cityId, activities: [] };
      }
    });
    const results = await Promise.all(promises);
    const newMap = results.reduce(
      (acc, { cityId, activities }) => {
        acc[cityId] = activities;
        return acc;
      },
      {} as Record<string, Activity[]>,
    );
    setActivitiesMap(newMap);
  };

  // ---------- Load activities when cities are selected ----------
  useEffect(() => {
    if (form.cityIds.length > 0) {
      refreshAllCitiesActivities();
    }
  }, [form.cityIds]);

  // ---------- Derived ----------
  const totalTravelers = useMemo(
    () =>
      form.roomsData.reduce(
        (sum, room) => sum + room.adults + room.children,
        0,
      ),
    [form.roomsData],
  );
  const destinations = useMemo(() => {
    const map = new Map<string, { id: string; name: string }>();
    cities.forEach((c) => {
      const destId = safeId(c.destination);
      const destName =
        typeof c.destination === "object"
          ? (c.destination?.name ?? "Unknown")
          : c.destination;
      if (destId) map.set(destId, { id: destId, name: destName });
    });
    return Array.from(map.values());
  }, [cities]);

  const citiesForDestination = useMemo(() => {
    if (!form.destinationId) return cities;
    return cities.filter((c) => safeId(c.destination) === form.destinationId);
  }, [cities, form.destinationId]);

  const packageDaysMap = { "7-8": 8, "9-10": 10, "11-12": 12, "13-14": 14 };
  const totalDays = packageDaysMap[form.selectedPackage];

  const totalMinimumDays = useMemo(() => {
    const selectedCities = cities.filter((c) => form.cityIds.includes(c._id));
    return selectedCities.reduce(
      (sum, c) => sum + (c.minimumRequiredDays || 1),
      0,
    );
  }, [form.cityIds, cities]);

  const tooManyCities = totalMinimumDays > totalDays;

  // Memoized set of scheduled activity IDs (non‑flight only)
  const scheduledActivityIds = useMemo(() => {
    if (!itinerary) return new Set<string>();
    return new Set(
      itinerary.days
        .flatMap((d) => d.activities)
        .filter((a) => !a.isFlight)
        .map((a) => getActivityId(a))
        .filter(Boolean),
    );
  }, [itinerary]);

  // Determine if itinerary is editable (draft or building)
  const isEditable = useMemo(() => {
    if (!itinerary) return true; // new itinerary, editable
    return itinerary.status === "draft" || itinerary.status === "confirmed";
  }, [itinerary]);

  // ---------- Form handlers ----------
  const updateForm = (patch: Partial<FormData>) => {
    setForm((prev) => ({ ...prev, ...patch }));
    Object.keys(patch).forEach((key) => {
      if (errors[key]) setErrors((e) => ({ ...e, [key]: "" }));
    });
  };

  const handleTravelTypeChange = (type: TravelType) => {
    if (type === "Solo") {
      updateForm({
        travelType: type,
        roomsData: [{ adults: 1, children: 0, childAges: [] }],
      });
    } else {
      updateForm({ travelType: type });
    }
  };

  // ---------- Step validations ----------
  const validateStep1 = (): boolean => {
    const errs: Record<string, string> = {};
    if (!form.travelType) errs.travelType = "Travel type is required";
    if (totalTravelers < 1)
      errs.totalTravelers = "At least 1 traveler required";
    if (!form.destinationId) errs.destinationId = "Destination is required";
    if (!form.selectedPackage) errs.selectedPackage = "Package is required";
    if (!form.departureCity.trim())
      errs.departureCity = "Departure city is required";
    if (!form.departureDate) errs.departureDate = "Departure date is required";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const validateStep2 = (): boolean => {
    if (form.cityIds.length === 0) {
      setErrors({ cityIds: "Select at least one city" });
      return false;
    }
    if (totalMinimumDays > totalDays) {
      showToast({
        variant: "error",
        title: "Days conflict",
        message: `Selected cities require at least ${totalMinimumDays} days, but package allows only ${totalDays} days.`,
      });
      return false;
    }
    return true;
  };

  // ---------- Initialize itinerary ----------
  const handleInitialize = async () => {
    if (!validateStep2()) return;
    setLoading(true);
    try {
      const payload = {
        destination: form.destinationId,
        travelType: form.travelType,
        rooms: form.roomsData,
        totalTravelers,
        departureCity: form.departureCity,
        departureDate: new Date(form.departureDate).toISOString(),
        selectedPackage: form.selectedPackage,
        cityIds: form.cityIds,
      };
      if (isAdmin && form.userId) (payload as any).userId = form.userId;

      const newItineraryRaw = await initializeItinerary(payload);
      const newItinerary = normalizeItinerary(newItineraryRaw);
      setItinerary(newItinerary);
      await refreshAllCitiesActivities();
      setStep(3);
      showToast({
        variant: "success",
        title: "Success",
        message: "Itinerary generated successfully.",
      });
    } catch (err: any) {
      if (err?.response?.status === 401) {
        navigate("/signin");
      } else {
        showToast({
          variant: "error",
          title: "Error",
          message: err?.response?.data?.message || err.message,
        });
      }
    } finally {
      setLoading(false);
    }
  };

  // ---------- Refresh itinerary from server ----------
  const refreshItinerary = async () => {
    if (!itinerary) return;
    setRefreshing(true);
    try {
      const fresh = await getItineraryById(itinerary._id);
      setItinerary(normalizeItinerary(fresh));
      await refreshAllCitiesActivities();
      showToast({
        variant: "success",
        title: "Refreshed",
        message: "Itinerary data reloaded.",
      });
    } catch (err: any) {
      showToast({
        variant: "error",
        title: "Refresh failed",
        message: err?.response?.data?.message || err.message,
      });
    } finally {
      setRefreshing(false);
    }
  };

  // ---------- Update activities (with optimistic revert on error) ----------
  const handleUpdateActivities = async (
    dayNumber: number,
    activities: UpdateActivitiesPayload["activities"],
    optimisticItinerary?: Itinerary,
  ) => {
    if (!itinerary) return;
    try {
      const updatedRaw = await updateItineraryActivities(itinerary._id, {
        dayNumber,
        activities,
      });
      const updated = normalizeItinerary(updatedRaw);
      setItinerary(updated);
      await refreshAllCitiesActivities();
    } catch (err: any) {
      if (optimisticItinerary) {
        setItinerary(optimisticItinerary);
      }
      await refreshAllCitiesActivities();
      showToast({
        variant: "error",
        title: "Update failed",
        message: err?.response?.data?.message || err.message,
      });
    }
  };

  // OPTIMISTIC ADD
  const addActivityToDay = (activity: Activity, dayIndex: number) => {
    if (!itinerary) return;
    const day = itinerary.days.find((d) => d.dayNumber === dayIndex + 1);
    if (!day) return;

    const activityIdStr = activity._id.toString();

    if (scheduledActivityIds.has(activityIdStr)) {
      showToast({
        variant: "error",
        title: "Duplicate",
        message: "This activity is already scheduled on another day.",
      });
      return;
    }

    if (safeId(day.city) !== safeId(activity.city)) {
      showToast({
        variant: "error",
        title: "City mismatch",
        message: `This activity belongs to a different city.`,
      });
      return;
    }

    const flightCapacity = day.activities
      .filter((a) => a.isFlight)
      .reduce((sum, f) => sum + (f.durationWeight || 0.25), 0);
    const nonFlightCapacity = day.activities
      .filter((a) => !a.isFlight)
      .reduce((sum, a) => sum + a.durationWeight, 0);
    const used = flightCapacity + nonFlightCapacity;
    const weight = getActivityWeight(activity.badge);
    if (used + weight > 1.0) {
      showToast({
        variant: "error",
        title: "Capacity full",
        message: `This day does not have enough capacity (remaining: ${(1 - used).toFixed(2)}).`,
      });
      return;
    }

    const previousItinerary = itinerary;

    const newNonFlightActivities = day.activities
      .filter((a) => !a.isFlight)
      .map((a) => ({
        activityId: getActivityId(a),
        order: a.order,
      }));

    newNonFlightActivities.push({
      activityId: activityIdStr,
      order: newNonFlightActivities.length + 1,
    });

    setItinerary((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        days: prev.days.map((d) =>
          d.dayNumber === day.dayNumber
            ? {
                ...d,
                activities: [
                  ...d.activities.filter((a) => a.isFlight),
                  ...newNonFlightActivities.map((item, idx) => ({
                    activity: item.activityId,
                    name: activity.name,
                    durationWeight: weight,
                    startTime: activity.startTime || "09:00",
                    price: activity.price || 0,
                    transferCharge: (activity as any).transferCharge || 0,
                    city: safeId(activity.city),
                    isFlight: false,
                    flightType: null,
                    order:
                      d.activities.filter((a) => a.isFlight).length + idx + 1,
                  })),
                ],
                capacityUsed: flightCapacity + (nonFlightCapacity + weight),
              }
            : d,
        ),
      };
    });

    setShowDaySelector((p) => ({ ...p, [activityIdStr]: false }));
    handleUpdateActivities(
      day.dayNumber,
      newNonFlightActivities,
      previousItinerary,
    );
  };

  // Remove activity
  const removeActivity = async (dayNumber: number, activity: any) => {
    if (activity.isFlight) {
      showToast({
        variant: "error",
        title: "Cannot remove flight",
        message: "",
      });
      return;
    }
    if (!itinerary) return;

    const day = itinerary.days.find((d) => d.dayNumber === dayNumber);
    if (!day) return;

    const activityId = getActivityId(activity);
    const previousItinerary = itinerary;

    // Build payload for server
    const filteredNonFlights = day.activities
      .filter((a) => !a.isFlight && getActivityId(a) !== activityId)
      .map((a, idx) => ({ activityId: getActivityId(a), order: idx + 1 }));

    // Optimistic update
    setItinerary((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        days: prev.days.map((d) => {
          if (d.dayNumber !== dayNumber) return d;
          const keptFlights = d.activities.filter((a) => a.isFlight);
          const keptNonFlights = d.activities.filter(
            (a) => !a.isFlight && getActivityId(a) !== activityId,
          );
          return {
            ...d,
            activities: [...keptFlights, ...keptNonFlights],
            capacityUsed: calculateDayCapacity([
              ...keptFlights,
              ...keptNonFlights,
            ]),
          };
        }),
      };
    });

    setShowDaySelector((p) => {
      const copy = { ...p };
      delete copy[activityId];
      return copy;
    });

    await handleUpdateActivities(
      dayNumber,
      filteredNonFlights,
      previousItinerary,
    );
  };

  // Move activity
  const moveActivity = async (
    activity: any,
    fromDayNumber: number,
    toDayNumber: number,
  ) => {
    if (!itinerary || fromDayNumber === toDayNumber) return;
    if (activity.isFlight) {
      showToast({
        variant: "error",
        title: "Cannot move flight",
        message: "Flight activities are fixed.",
      });
      return;
    }

    const fromDay = itinerary.days.find((d) => d.dayNumber === fromDayNumber);
    const toDay = itinerary.days.find((d) => d.dayNumber === toDayNumber);
    if (!fromDay || !toDay) return;

    const activityId = getActivityId(activity);

    // City validation
    if (safeId(toDay.city) !== safeId(fromDay.city)) {
      showToast({
        variant: "error",
        title: "City mismatch",
        message: "Cannot move activity to a different city.",
      });
      return;
    }

    // Capacity check for target day
    const flightCapacityTo = toDay.activities
      .filter((a) => a.isFlight)
      .reduce((sum, f) => sum + (f.durationWeight || 0.25), 0);
    const nonFlightUsedTo = toDay.activities
      .filter((a) => !a.isFlight)
      .reduce((sum, a) => sum + a.durationWeight, 0);
    const usedTo = flightCapacityTo + nonFlightUsedTo;
    if (usedTo + activity.durationWeight > 1.0) {
      showToast({
        variant: "error",
        title: "Capacity full",
        message: "Target day does not have enough capacity.",
      });
      return;
    }

    // Build payloads
    const fromActivities = fromDay.activities
      .filter((a) => !a.isFlight && getActivityId(a) !== activityId)
      .map((a, idx) => ({ activityId: getActivityId(a), order: idx + 1 }));

    const toActivities = toDay.activities
      .filter((a) => !a.isFlight)
      .map((a, idx) => ({ activityId: getActivityId(a), order: idx + 1 }));
    toActivities.push({ activityId, order: toActivities.length + 1 });

    try {
      // Update source day
      await updateItineraryActivities(itinerary._id, {
        dayNumber: fromDayNumber,
        activities: fromActivities,
      });
      // Update target day
      await updateItineraryActivities(itinerary._id, {
        dayNumber: toDayNumber,
        activities: toActivities,
      });
      // Refresh everything
      await refreshItinerary();
      await refreshAllCitiesActivities();
      showToast({ variant: "success", title: "Activity moved", message: "" });
    } catch (error: any) {
      await refreshItinerary();
      await refreshAllCitiesActivities();
      showToast({
        variant: "error",
        title: "Move failed",
        message: error?.response?.data?.message || error.message,
      });
    }
  };

  // ---------- Recalculate price ----------
  const handleRecalculate = async () => {
    if (!itinerary) return;
    setLoading(true);
    try {
      const pricing = await recalculateItineraryPrice(itinerary._id);
      setItinerary((prev) => (prev ? { ...prev, pricing } : null));
      showToast({
        variant: "success",
        title: "Price updated",
        message: "",
      });
    } catch (err: any) {
      if (err?.response?.status === 401) {
        navigate("/signin");
      } else {
        showToast({
          variant: "error",
          title: "Error",
          message: "Failed to recalculate",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  // ---------- Book itinerary ----------
  const handleBook = async () => {
    if (!itinerary) return;
    setLoading(true);
    try {
      await bookItinerary(itinerary._id);
      showToast({
        variant: "success",
        title: "Booked",
        message: "Itinerary confirmed successfully",
      });
      navigate("/admin-dashboard/itineraries");
    } catch (err: any) {
      if (err?.response?.status === 401) {
        navigate("/signin");
      } else {
        showToast({
          variant: "error",
          title: "Error",
          message: err?.response?.data?.message || "Booking failed",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  // ---------- UI Helpers ----------
  const getCityName = (cityId: string) =>
    cities.find((c) => c._id === cityId)?.name ?? cityId;

  const dayRemainingCapacity = (day: ItineraryDay) => {
    const used = calculateDayCapacity(day.activities);
    return Math.max(0, 1 - used);
  };

  // ---------- Render ----------
  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-6 mb-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 rounded-lg bg-blue-100">
            {itineraryId ? (
              <PencilIcon className="w-6 h-6 text-blue-600" />
            ) : (
              <CalenderIcon className="w-6 h-6 text-blue-600" />
            )}
          </div>
          <h2 className="text-2xl font-bold text-gray-900">
            {itineraryId ? "Edit Itinerary" : "Build New Itinerary"}
          </h2>
        </div>
        <p className="text-gray-600">
          {itineraryId
            ? "Modify itinerary details and activities."
            : "Create a personalized itinerary for a user."}
        </p>
      </div>

      {/* Stepper - 4 steps */}
      <div className="flex items-center justify-between mb-8 px-4 overflow-x-auto">
        {[1, 2, 3, 4].map((s) => (
          <div key={s} className="flex items-center">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center font-semibold shrink-0 ${
                step >= s
                  ? "bg-blue-600 text-white"
                  : "bg-gray-200 text-gray-600"
              }`}
            >
              {s}
            </div>
            <span className="ml-2 text-sm hidden sm:block whitespace-nowrap">
              {s === 1 && "Traveler Details"}
              {s === 2 && "Choose Cities"}
              {s === 3 && "Daily Plan"}
              {s === 4 && "Review & Book"}
            </span>
            {s < 4 && (
              <div className="w-12 h-0.5 bg-gray-300 mx-2 hidden sm:block" />
            )}
          </div>
        ))}
      </div>

      {/* Step 1: Traveler Details */}
      {step === 1 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-6">
          <h3 className="text-lg font-semibold">Step 1: Traveler Details</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Travel Type */}
            <div>
              <Label>Travel Type *</Label>
              <Select
                options={[
                  { value: "Solo", label: "Solo" },
                  { value: "Friends", label: "Friends" },
                  { value: "Family", label: "Family" },
                  { value: "Couples", label: "Couples" },
                ]}
                value={form.travelType}
                onChange={(v) => handleTravelTypeChange(v as TravelType)}
              />
              {errors.travelType && (
                <p className="text-sm text-red-600 mt-1">{errors.travelType}</p>
              )}
            </div>

            {/* Destination */}
            <div>
              <Label>Destination *</Label>
              <Select
                options={[
                  { value: "", label: "Select destination" },
                  ...destinations.map((d) => ({ value: d.id, label: d.name })),
                ]}
                value={form.destinationId}
                onChange={(v) => updateForm({ destinationId: v })}
              />
              {errors.destinationId && (
                <p className="text-sm text-red-600 mt-1">
                  {errors.destinationId}
                </p>
              )}
            </div>

            {/* Package */}
            <div>
              <Label>Package Duration *</Label>
              <Select
                options={[
                  { value: "7-8", label: "7–8 Days" },
                  { value: "9-10", label: "9–10 Days" },
                  { value: "11-12", label: "11–12 Days" },
                  { value: "13-14", label: "13–14 Days" },
                ]}
                value={form.selectedPackage}
                onChange={(v) =>
                  updateForm({ selectedPackage: v as PackageOption })
                }
              />
              {errors.selectedPackage && (
                <p className="text-sm text-red-600 mt-1">
                  {errors.selectedPackage}
                </p>
              )}
            </div>

            {/* Departure City */}
            <div>
              <Label>Departure City *</Label>
              <Input
                value={form.departureCity}
                onChange={(e) => updateForm({ departureCity: e.target.value })}
                placeholder="e.g. Mumbai"
              />
              {errors.departureCity && (
                <p className="text-sm text-red-600 mt-1">
                  {errors.departureCity}
                </p>
              )}
            </div>

            {/* Departure Date */}
            <div>
              <Label>Departure Date *</Label>
              <DatePicker
                id="departure-date"
                value={form.departureDate ? new Date(form.departureDate) : null}
                onChange={(date) =>
                  date &&
                  updateForm({
                    departureDate: date.toISOString().split("T")[0],
                  })
                }
                minDate={new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)}
                placeholder="Select date"
              />
              {errors.departureDate && (
                <p className="text-sm text-red-600 mt-1">
                  {errors.departureDate}
                </p>
              )}
            </div>
          </div>

          {/* Dynamic Rooms */}
          {form.travelType !== "Solo" && (
            <div className="bg-gray-50 p-4 rounded-xl space-y-4">
              <div className="flex justify-between items-center">
                <Label>Rooms</Label>
                <Button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      roomsData: [
                        ...prev.roomsData,
                        { adults: 1, children: 0, childAges: [] },
                      ],
                    }))
                  }
                  size="sm"
                  variant="outline"
                >
                  <PlusIcon className="w-4 h-4 mr-1" /> Add Room
                </Button>
              </div>

              {form.roomsData.map((room, roomIndex) => (
                <div
                  key={roomIndex}
                  className="border p-4 rounded-lg bg-white space-y-4"
                >
                  <div className="flex justify-between items-center">
                    <h4 className="font-medium">Room {roomIndex + 1}</h4>
                    {form.roomsData.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            roomsData: prev.roomsData.filter(
                              (_, i) => i !== roomIndex,
                            ),
                          }))
                        }
                        className="text-red-600 hover:text-red-800"
                      >
                        <TrashBinIcon className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Adults</Label>
                      <Input
                        type="number"
                        min={1}
                        value={room.adults}
                        onChange={(e) => {
                          const newRooms = [...form.roomsData];
                          newRooms[roomIndex].adults =
                            Number(e.target.value) || 1;
                          setForm({ ...form, roomsData: newRooms });
                        }}
                      />
                    </div>
                    <div>
                      <Label>Children</Label>
                      <Input
                        type="number"
                        min={0}
                        value={room.children}
                        onChange={(e) => {
                          const children = Number(e.target.value) || 0;
                          const newRooms = [...form.roomsData];
                          newRooms[roomIndex].children = children;
                          // Adjust childAges array length
                          const currentAges =
                            newRooms[roomIndex].childAges || [];
                          if (children > currentAges.length) {
                            // Add extra ages (default 0)
                            newRooms[roomIndex].childAges = [
                              ...currentAges,
                              ...Array(children - currentAges.length).fill(0),
                            ];
                          } else if (children < currentAges.length) {
                            // Trim excess ages
                            newRooms[roomIndex].childAges = currentAges.slice(
                              0,
                              children,
                            );
                          }
                          setForm({ ...form, roomsData: newRooms });
                        }}
                      />
                    </div>
                  </div>

                  {/* Individual age inputs for each child */}
                  {room.children > 0 && (
                    <div>
                      <Label>Children Ages</Label>
                      <div className="flex flex-wrap gap-3 mt-2">
                        {Array.from({ length: room.children }).map(
                          (_, childIdx) => (
                            <div key={childIdx} className="w-20">
                              <Input
                                type="number"
                                min={0}
                                max={17}
                                value={room.childAges?.[childIdx] ?? 0}
                                onChange={(e) => {
                                  const newRooms = [...form.roomsData];
                                  if (!newRooms[roomIndex].childAges) {
                                    newRooms[roomIndex].childAges = [];
                                  }
                                  newRooms[roomIndex].childAges[childIdx] =
                                    Number(e.target.value) || 0;
                                  setForm({ ...form, roomsData: newRooms });
                                }}
                                placeholder={`Child ${childIdx + 1}`}
                              />
                            </div>
                          ),
                        )}
                      </div>
                      <p className="text-xs text-gray-500 mt-2">
                        Enter age for each child (0‑17)
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Bottom Section */}
          <div className="flex justify-between items-center pt-4">
            <p className="text-sm font-medium">
              Total Travelers:
              <span className="text-blue-600 ml-1">{totalTravelers}</span>
            </p>
            <div className="flex gap-3">
              <Button
                type="button"
                onClick={() => navigate(-1)}
                variant="outline"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => {
                  if (validateStep1()) setStep(2);
                }}
              >
                Next: Choose Cities
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Step 2: Select Cities */}
      {step === 2 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-6">
          <div>
            <h3 className="text-lg font-semibold mb-2">
              Step 2: Select Cities in Visit Order
            </h3>
            <p className="text-sm text-gray-500 mb-4">
              Package: {form.selectedPackage} ({totalDays} days) – Minimum
              required: {totalMinimumDays} days
            </p>
            {tooManyCities && (
              <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg mb-4">
                <ErrorIcon className="w-4 h-4" />
                Selected cities require at least {totalMinimumDays} days, but
                package allows only {totalDays} days.
              </div>
            )}
            <div className="max-h-96 overflow-y-auto border rounded-xl p-4 space-y-2">
              {loadingCities ? (
                <div className="flex justify-center py-8">
                  Loading cities...
                </div>
              ) : citiesForDestination.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <InfoIcon className="w-8 h-8 mx-auto mb-2" />
                  No published cities for this destination.
                </div>
              ) : (
                citiesForDestination.map((city) => {
                  const selected = form.cityIds.includes(city._id);
                  return (
                    <div
                      key={city._id}
                      className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition ${
                        selected
                          ? "bg-blue-50 border-blue-300"
                          : "hover:bg-gray-50"
                      }`}
                      onClick={() => {
                        if (selected) {
                          updateForm({
                            cityIds: form.cityIds.filter(
                              (id) => id !== city._id,
                            ),
                          });
                        } else {
                          updateForm({ cityIds: [...form.cityIds, city._id] });
                        }
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={selected}
                        readOnly
                        className="w-4 h-4"
                      />
                      <div className="flex-1">
                        <div className="font-medium">{city.name}</div>
                        <div className="text-xs text-gray-500 line-clamp-1">
                          {city.shortDescription}
                        </div>
                      </div>
                      <div className="text-xs bg-gray-200 px-2 py-1 rounded">
                        Min {city.minimumRequiredDays || 1} days
                      </div>
                    </div>
                  );
                })
              )}
            </div>
            {errors.cityIds && (
              <p className="text-sm text-red-600 mt-2">{errors.cityIds}</p>
            )}
          </div>

          {form.cityIds.length > 0 && (
            <div className="bg-gray-50 p-4 rounded-xl">
              <Label>Visit Order (click checkbox to remove)</Label>
              <div className="flex flex-wrap gap-2 mt-2">
                {form.cityIds.map((id, idx) => {
                  const city = cities.find((c) => c._id === id);
                  return (
                    <div
                      key={id}
                      className="flex items-center gap-1 bg-blue-100 text-blue-800 px-3 py-1.5 rounded-full text-sm"
                    >
                      <span className="font-medium">{idx + 1}.</span>
                      <span>{city?.name || id}</span>
                      <button
                        type="button"
                        onClick={() => {
                          const newOrder = form.cityIds.filter((c) => c !== id);
                          updateForm({ cityIds: newOrder });
                        }}
                        className="ml-1 text-blue-800 hover:text-blue-900"
                      >
                        ×
                      </button>
                    </div>
                  );
                })}
              </div>
              <p className="text-xs text-gray-500 mt-2">
                Order is determined by selection order. To change order, remove
                and re‑select.
              </p>
            </div>
          )}

          <div className="flex justify-between pt-4 border-t">
            <Button type="button" onClick={() => setStep(1)} variant="outline">
              Back to Traveler Details
            </Button>
            <Button
              type="button"
              onClick={handleInitialize}
              disabled={loading || tooManyCities}
            >
              {loading ? "Generating..." : "Generate Itinerary"}
            </Button>
          </div>
        </div>
      )}

      {/* Step 3: Daily Plan & Activities */}
      {step === 3 && itinerary && (
        <div className="space-y-6">
          {/* Summary bar with refresh button */}
          <div className="bg-white rounded-2xl border border-gray-200 p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <TaskIcon className="w-5 h-5 text-blue-600" />
              <span className="font-semibold">
                Itinerary #{itinerary.itineraryId}
              </span>
              {itinerary.status !== "draft" &&
                itinerary.status !== "confirmed" && (
                  <span className="ml-2 px-2 py-0.5 bg-yellow-100 text-yellow-800 text-xs rounded-full uppercase">
                    {itinerary.status}
                  </span>
                )}
            </div>
            <div className="flex items-center gap-4 text-sm">
              <span>Total Days: {itinerary.totalDays}</span>
              <span>Travelers: {itinerary.totalTravelers}</span>
              <Button
                type="button"
                onClick={handleRecalculate}
                variant="outline"
                size="sm"
                disabled={loading || !isEditable}
              >
                Recalculate Price
              </Button>
              <Button
                type="button"
                onClick={refreshItinerary}
                variant="outline"
                size="sm"
                disabled={refreshing}
              >
                <RefreshCcwIcon className="w-4 h-4 mr-1" />
                {refreshing ? "Refreshing..." : "Refresh"}
              </Button>
            </div>
          </div>

          {/* Activities Panel (left) and Days (right) */}
          <div className="grid lg:grid-cols-3 gap-6">
            {/* Available activities by city (only non‑flight) */}
            <div className="lg:col-span-1 space-y-4">
              <h3 className="font-semibold text-lg">Available Activities</h3>
              {form.cityIds.map((cityId) => {
                const city = cities.find((c) => c._id === cityId);
                const acts = (activitiesMap[cityId] || []).filter(
                  (act) => !act.isFlight,
                );
                const expanded = expandedCities.includes(cityId);
                return (
                  <div
                    key={cityId}
                    className="border rounded-xl overflow-hidden bg-white"
                  >
                    <button
                      onClick={() =>
                        setExpandedCities((p) =>
                          p.includes(cityId)
                            ? p.filter((id) => id !== cityId)
                            : [...p, cityId],
                        )
                      }
                      className="w-full p-3 bg-gray-50 flex items-center justify-between hover:bg-gray-100"
                    >
                      <span className="font-medium">
                        {city?.name || "City"}
                      </span>
                      {expanded ? (
                        <ChevronUpIcon className="w-4 h-4" />
                      ) : (
                        <ChevronDownIcon className="w-4 h-4" />
                      )}
                    </button>
                    {expanded && (
                      <div className="p-3 space-y-2 max-h-96 overflow-y-auto">
                        {acts.length === 0 ? (
                          <p className="text-sm text-gray-500 text-center py-4">
                            No non‑flight activities
                          </p>
                        ) : (
                          acts.map((act) => {
                            const activityIdStr = act._id.toString();
                            const alreadyScheduled =
                              scheduledActivityIds.has(activityIdStr);
                            return (
                              <div
                                key={activityIdStr}
                                className="p-2 border rounded-lg text-sm"
                              >
                                <div className="flex justify-between items-start">
                                  <div>
                                    <p className="font-medium">{act.name}</p>
                                    <p className="text-xs text-gray-500">
                                      {act.badge} • ₹{act.price}
                                    </p>
                                  </div>
                                  {!alreadyScheduled ? (
                                    <button
                                      onClick={() =>
                                        setShowDaySelector((p) => ({
                                          ...p,
                                          [activityIdStr]: !p[activityIdStr],
                                        }))
                                      }
                                      disabled={!isEditable}
                                      className="text-xs bg-blue-600 text-white px-2 py-1 rounded disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                      Add
                                    </button>
                                  ) : (
                                    <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                                      Added
                                    </span>
                                  )}
                                </div>
                                {showDaySelector[activityIdStr] && (
                                  <div className="mt-2 grid grid-cols-3 gap-1">
                                    {itinerary.days.map((day) => {
                                      const cityMatch =
                                        safeId(day.city) === safeId(act.city);
                                      const remaining =
                                        dayRemainingCapacity(day);
                                      const required = getActivityWeight(
                                        act.badge,
                                      );
                                      const hasCapacity =
                                        remaining >= required - 0.001;
                                      const canAdd =
                                        cityMatch &&
                                        hasCapacity &&
                                        !alreadyScheduled;
                                      return (
                                        <button
                                          key={day.dayNumber}
                                          disabled={!canAdd || !isEditable}
                                          onClick={() =>
                                            addActivityToDay(
                                              act,
                                              day.dayNumber - 1,
                                            )
                                          }
                                          className={`text-xs p-1 rounded ${
                                            canAdd && isEditable
                                              ? "bg-blue-50 text-blue-700 hover:bg-blue-100"
                                              : "bg-gray-100 text-gray-400 cursor-not-allowed"
                                          }`}
                                        >
                                          Day {day.dayNumber}
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Days column */}
            <div className="lg:col-span-2 space-y-4">
              <h3 className="font-semibold text-lg">Daily Itinerary</h3>
              {itinerary.days.map((day) => (
                <div
                  key={day.dayNumber}
                  className="border rounded-xl p-4 bg-white"
                >
                  <div className="flex justify-between items-center mb-3">
                    <div>
                      <span className="font-bold text-lg">
                        Day {day.dayNumber}
                      </span>
                      <span className="ml-3 text-gray-600">
                        {getCityName(day.city)}
                      </span>
                    </div>
                    <span className="text-sm bg-gray-100 px-2 py-1 rounded">
                      Capacity: {Math.round(dayRemainingCapacity(day) * 100)}%
                      free
                    </span>
                  </div>

                  {day.activities.length === 0 ? (
                    <div className="text-center py-6 border-2 border-dashed rounded-lg text-gray-500">
                      <PlusIcon className="w-8 h-8 mx-auto mb-2 text-gray-400" />
                      <p className="text-sm">
                        No activities – add from the panel
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {day.activities
                        .sort((a, b) => a.order - b.order)
                        .map((act) => {
                          const actId = getActivityId(act);
                          const isFlight = act.isFlight === true;
                          return (
                            <div
                              key={actId}
                              className={`flex items-center justify-between p-2 rounded-lg ${
                                isFlight
                                  ? "bg-blue-50 border border-blue-200"
                                  : "bg-gray-50"
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                {isFlight ? (
                                  <LockIcon className="w-4 h-4 text-blue-600" />
                                ) : (
                                  <BoltIcon className="w-4 h-4 text-blue-600" />
                                )}
                                <span className="font-medium">{act.name}</span>
                                <span className="text-xs text-gray-500">
                                  {act.startTime} • {act.durationWeight * 100}%
                                </span>
                                {isFlight && (
                                  <span className="text-xs bg-blue-200 px-2 py-0.5 rounded">
                                    Flight (auto)
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                {!isFlight && isEditable && (
                                  <>
                                    <select
                                      className="text-xs border rounded px-2 py-1"
                                      value={day.dayNumber}
                                      onChange={(e) =>
                                        moveActivity(
                                          act,
                                          day.dayNumber,
                                          Number(e.target.value),
                                        )
                                      }
                                    >
                                      {itinerary.days.map((d) => (
                                        <option
                                          key={d.dayNumber}
                                          value={d.dayNumber}
                                        >
                                          Day {d.dayNumber}
                                        </option>
                                      ))}
                                    </select>
                                    <button
                                      onClick={() =>
                                        removeActivity(day.dayNumber, act)
                                      }
                                      className="text-red-600 hover:text-red-800"
                                    >
                                      <TrashBinIcon className="w-4 h-4" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-between pt-6 border-t">
            <Button type="button" onClick={() => setStep(2)} variant="outline">
              Back to Cities
            </Button>
            <Button
              type="button"
              onClick={async () => {
                if (itinerary) {
                  await refreshItinerary();
                }
                setStep(4);
              }}
              disabled={!isEditable}
            >
              Continue to Review & Book
            </Button>
          </div>
        </div>
      )}

      {/* Step 4: Review & Book */}
      {step === 4 && itinerary && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-6">
          <h3 className="text-lg font-semibold">Step 4: Review & Confirm</h3>

          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium text-gray-700 mb-2">Trip Summary</h4>
              <div className="bg-gray-50 p-4 rounded-xl space-y-2 text-sm">
                <p>
                  <span className="text-gray-500">Itinerary ID:</span>{" "}
                  {itinerary.itineraryId}
                </p>
                <p>
                  <span className="text-gray-500">Destination:</span>{" "}
                  {typeof itinerary.destination === "string"
                    ? itinerary.destination
                    : itinerary.destination.name}
                </p>
                <p>
                  <span className="text-gray-500">Travelers:</span>{" "}
                  {itinerary.totalTravelers}
                </p>
                <p>
                  <span className="text-gray-500">Departure:</span>{" "}
                  {itinerary.departureCity} on{" "}
                  {new Date(itinerary.departureDate).toLocaleDateString()}
                </p>
                <p>
                  <span className="text-gray-500">Package:</span>{" "}
                  {itinerary.selectedPackage} ({itinerary.totalDays} days)
                </p>
              </div>
            </div>
            <div>
              <h4 className="font-medium text-gray-700 mb-2">
                Price Breakdown
              </h4>
              <div className="bg-gray-50 p-4 rounded-xl space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>City Package</span>
                  <span>
                    ₹
                    {itinerary.pricing.breakdown.cityPackageCost.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>City Transfers</span>
                  <span>
                    ₹
                    {itinerary.pricing.breakdown.cityTransferCharges.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Activities</span>
                  <span>
                    ₹{itinerary.pricing.breakdown.activityCost.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Activity Transfers</span>
                  <span>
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
                  <span>${(itinerary.totalCostUSD ?? 0).toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-between pt-4 border-t">
            <Button type="button" onClick={() => setStep(3)} variant="outline">
              Back to Daily Plan
            </Button>
            <Button type="button" onClick={handleBook} disabled={loading}>
              {loading
                ? "Booking..."
                : itinerary.status === "confirmed"
                  ? "Confirm Again"
                  : "Confirm & Book"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
