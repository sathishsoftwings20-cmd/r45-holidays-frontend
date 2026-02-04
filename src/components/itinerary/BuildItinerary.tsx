/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../../api/api";
import { getAllCities, City } from "../../api/cities.api";
import {
  buildItinerary as buildItineraryApi,
  getItinerary as getItineraryApi,
  updateItinerary as updateItineraryApi,
  Itinerary as ItineraryType,
} from "../../api/itinerary.api";
import { getAllActivities, Activity } from "../../api/activities.api";
import Label from "../ui/form/Label";
import Input from "../ui/form/InputField";
import Button from "../ui/button/Button";
import { useToast } from "../../context/ToastContext";
import axios from "axios";
import { useAuth } from "../../context/AuthContext";
import { ChevronDown, ChevronUp, Plus, Trash2, MapPin } from "lucide-react";

/* ---------- weight logic must match backend ---------- */
function getActivityWeight(badge?: string) {
  switch (badge) {
    case "Qurate Day":
      return 0.25;
    case "Half Day":
      return 0.5;
    case "Full Day":
    case "Overnight":
      return 1;
    default:
      return 0.25;
  }
}

type ItineraryActivity = {
  activityId: string;
  name: string;
  badge: string;
  price: number;
  startTime?: string;
  duration?: string;
  _id?: string;
};

type ItineraryDay = {
  day: number;
  city: string | null;
  cityName: string;
  activities: ItineraryActivity[];
  totalDayCost: number;
  _id?: string;
};

export default function BuildItinerary() {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const mounted = useRef(true);
  const { user: currentUser } = useAuth();
  const { id: itineraryIdParam } = useParams<{ id?: string }>();

  const [cities, setCities] = useState<City[]>([]);
  const [loadingCities, setLoadingCities] = useState(false);

  const [selectedDestination, setSelectedDestination] = useState<string>("");
  const [selectedCityIds, setSelectedCityIds] = useState<string[]>([]);
  const [totalDays, setTotalDays] = useState<number>(7);

  const [building, setBuilding] = useState(false);
  const [itinerary, setItinerary] = useState<ItineraryType | null>(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [expandedCities, setExpandedCities] = useState<string[]>([]);

  // admin: optional users list
  const [users, setUsers] = useState<any[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string>("");

  // activities map by cityId
  const [activitiesMap, setActivitiesMap] = useState<
    Record<string, Activity[]>
  >({});
  const [loadingActivitiesFor, setLoadingActivitiesFor] = useState<
    Record<string, boolean>
  >({});

  const isAdmin =
    !!currentUser &&
    ["SuperAdmin", "Admin", "Staff"].includes(String(currentUser.role));

  const PACKAGES = [
    { label: "7-8 Days", value: 7, description: "Perfect for a week" },
    { label: "9-10 Days", value: 9, description: "Extended adventure" },
    { label: "11-12 Days", value: 11, description: "Comprehensive experience" },
    { label: "13-14 Days", value: 13, description: "Ultimate journey" },
  ];

  // ---------- load cities ----------
  useEffect(() => {
    mounted.current = true;
    (async () => {
      setLoadingCities(true);
      try {
        const list = await getAllCities();
        setCities(list || []);
      } catch (err) {
        console.error("Failed to load cities", err);
        showToast({
          variant: "error",
          title: "Error",
          message: "Failed to load cities",
        });
      } finally {
        if (mounted.current) setLoadingCities(false);
      }
    })();
    return () => {
      mounted.current = false;
    };
  }, [showToast]);

  // ---------- if admin, load users ----------
  useEffect(() => {
    if (!isAdmin) return;
    (async () => {
      try {
        const res = await api.get("/users");
        const onlyUsers = (res.data || []).filter(
          (u: any) => u.role === "User",
        );
        setUsers(onlyUsers);
      } catch (err) {
        console.warn("Failed to load users:", err);
      }
    })();
  }, [isAdmin]);

  // ---------- edit mode: load itinerary ----------
  useEffect(() => {
    if (!itineraryIdParam) return;

    (async () => {
      try {
        const it = await getItineraryApi(itineraryIdParam);
        setItinerary(it);
        setSelectedDestination(
          typeof it.destination === "object"
            ? ((it.destination as any)?._id ?? "")
            : ((it.destination as string) ?? ""),
        );

        // NORMALIZE selectedCityIds: support array of objects or ids
        setSelectedCityIds(
          Array.isArray(it.cities)
            ? (it.cities as any[])
                .map((c) =>
                  typeof c === "object" ? (c._id ?? c.city?._id ?? "") : c,
                )
                .filter(Boolean)
            : [],
        );

        setTotalDays(it.totalDays ?? 7);
        if (it.user)
          setSelectedUserId(
            typeof it.user === "string" ? it.user : (it.user as any)?._id,
          );
      } catch (err) {
        console.error("Failed to load itinerary", err);
        showToast({
          variant: "error",
          title: "Error",
          message: "Failed to load itinerary",
        });
      }
    })();
  }, [itineraryIdParam, showToast]);

  // when selectedCityIds change (or on load), fetch activities for those cities
  useEffect(() => {
    const missing = selectedCityIds.filter(
      (id) => !activitiesMap[id] && !loadingActivitiesFor[id],
    );
    if (!missing.length) return;

    missing.forEach(async (cityId) => {
      if (!cityId) return; // guard: skip invalid ids
      setLoadingActivitiesFor((s) => ({ ...s, [cityId]: true }));
      try {
        const acts = await getAllActivities(cityId);
        // only keep non-deleted activities
        const filtered = (acts || []).filter(
          (a) => (a.status ?? "draft") !== "deleted",
        );

        setActivitiesMap((m) => ({ ...m, [cityId]: filtered }));

        // Auto-expand city when activities load
        setExpandedCities((prev) =>
          prev.includes(cityId) ? prev : [...prev, cityId],
        );
      } catch (err) {
        console.error("Failed to load activities for city", cityId, err);
      } finally {
        setLoadingActivitiesFor((s) => ({ ...s, [cityId]: false }));
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCityIds]);

  // derive destinations from cities list
  const destinations = useMemo(() => {
    const map = new Map<string, { id: string; name: string }>();
    cities.forEach((c) => {
      if (!c.destination) return;
      const dest =
        typeof c.destination === "string"
          ? c.destination
          : (c.destination as any)?._id;
      const name =
        typeof c.destination === "object"
          ? ((c.destination as any)?.name ?? "Unknown")
          : "Selected";
      if (dest) map.set(String(dest), { id: String(dest), name });
    });
    return Array.from(map.values());
  }, [cities]);

  // cities filtered by selected destination
  const citiesForDestination = useMemo(() => {
    if (!selectedDestination)
      return cities.filter((c) => c.status === "published");
    return cities.filter((c) => {
      const destId =
        typeof c.destination === "string"
          ? c.destination
          : (c.destination as any)?._id;
      return destId === selectedDestination && c.status === "published";
    });
  }, [cities, selectedDestination]);

  const tooManyCities = selectedCityIds.length > totalDays;

  function toggleCitySelection(cityId: string) {
    setSelectedCityIds((prev) =>
      prev.includes(cityId)
        ? prev.filter((id) => id !== cityId)
        : [...prev, cityId],
    );
  }

  function toggleCityExpansion(cityId: string) {
    setExpandedCities((prev) =>
      prev.includes(cityId)
        ? prev.filter((id) => id !== cityId)
        : [...prev, cityId],
    );
  }

  // helpers for day capacity and duplicates
  function dayRemainingCapacity(day: ItineraryDay) {
    const used = day.activities.reduce(
      (s, a) => s + getActivityWeight(a.badge),
      0,
    );
    return Math.max(0, 1 - used);
  }

  function isActivityAssigned(activityId: string) {
    if (!itinerary) return false;
    return itinerary.days.some((d) =>
      d.activities.some((a) => String(a.activityId) === String(activityId)),
    );
  }

  // add activity to chosen day index (0-based)
  function addActivityToDay(activity: Activity, dayIndex: number) {
    if (!itinerary) return;
    const weight = getActivityWeight(activity.badge);
    const day = itinerary.days[dayIndex];
    if (dayRemainingCapacity(day) < weight) {
      showToast({
        variant: "error",
        title: "Capacity",
        message: `Day ${day.day} doesn't have enough capacity for this activity.`,
      });
      return;
    }
    if (isActivityAssigned(activity._id)) {
      showToast({
        variant: "error",
        title: "Duplicate",
        message: "Activity already assigned to itinerary",
      });
      return;
    }

    // append activity
    const newAct: ItineraryActivity = {
      activityId: activity._id,
      name: activity.name,
      badge: activity.badge,
      price: activity.price ?? 0,
      startTime: activity.startTime,
      duration: activity.duration,
    };

    const newDays = itinerary.days.slice();
    newDays[dayIndex] = {
      ...day,
      activities: [...day.activities, newAct],
      totalDayCost: (day.totalDayCost || 0) + (activity.price || 0),
    };

    const newIt = {
      ...itinerary,
      days: newDays,
      totalCost: newDays.reduce((s, d) => s + (d.totalDayCost || 0), 0),
    };
    setItinerary(newIt);
    setEditing(true);
  }

  // convenience: find first day matching city with capacity >= weight
  function findFirstDayForCityWithCapacity(cityId: string, weight: number) {
    if (!itinerary) return -1;
    for (let i = 0; i < itinerary.days.length; i++) {
      const d = itinerary.days[i];
      if ((d.city && String(d.city) === String(cityId)) || d.city === null) {
        if (dayRemainingCapacity(d) >= weight) return i;
      }
    }
    return -1;
  }

  // Build itinerary (create)
  async function handleBuild(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!selectedCityIds.length) {
      showToast({
        variant: "error",
        title: "Validation",
        message: "Select at least one city",
      });
      return;
    }
    if (!totalDays || totalDays < 1) {
      showToast({
        variant: "error",
        title: "Validation",
        message: "Enter valid total days",
      });
      return;
    }
    if (tooManyCities) {
      showToast({
        variant: "error",
        title: "Validation",
        message: `You selected ${selectedCityIds.length} cities for ${totalDays} days.`,
      });
      return;
    }
    if (isAdmin && !selectedUserId) {
      showToast({
        variant: "error",
        title: "Validation",
        message: "Select a user to build itinerary for (Admin action)",
      });
      return;
    }

    setBuilding(true);
    try {
      let destinationId = selectedDestination || "";
      if (!destinationId) {
        const firstCity = cities.find((c) => c._id === selectedCityIds[0]);
        if (firstCity)
          destinationId =
            typeof firstCity.destination === "string"
              ? firstCity.destination
              : (firstCity.destination as any)?._id;
      }
      if (!destinationId) {
        showToast({
          variant: "error",
          title: "Validation",
          message: "Destination not determined.",
        });
        setBuilding(false);
        return;
      }

      const payload: any = {
        destinationId,
        cityIds: selectedCityIds,
        totalDays,
      };
      if (isAdmin && selectedUserId) payload.userId = selectedUserId;
      const res = await buildItineraryApi(payload);
      const it = res.itinerary ?? res ?? null;
      setItinerary(it);
      setSelectedCityIds(it.cities ?? selectedCityIds);
      setEditing(false);
      showToast({
        variant: "success",
        title: "Done",
        message: "Itinerary built (draft)",
      });
    } catch (err) {
      console.error("Build failed:", err);
      let msg = "Failed to build itinerary";
      if (axios.isAxiosError(err) && (err as any)?.response?.data?.message)
        msg = (err as any).response.data.message;
      showToast({ variant: "error", title: "Error", message: msg });
    } finally {
      setBuilding(false);
    }
  }

  // Save edited itinerary (PUT)
  async function saveItineraryDraft() {
    if (!itinerary?._id) {
      showToast({
        variant: "error",
        title: "Save",
        message: "No itinerary id to update",
      });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        totalDays: itinerary.totalDays,
        days: itinerary.days,
        totalCost: itinerary.totalCost,
      };
      const res = await updateItineraryApi(itinerary._id!, payload);
      const returned = (res as any).itinerary ?? (res as any) ?? res;
      setItinerary(returned);
      setEditing(false);
      showToast({
        variant: "success",
        title: "Saved",
        message: "Itinerary saved (draft)",
      });
    } catch (err) {
      console.error(err);
      let msg = "Failed to save itinerary";
      if (axios.isAxiosError(err) && (err as any)?.response?.data?.message)
        msg = (err as any).response.data.message;
      showToast({ variant: "error", title: "Error", message: msg });
    } finally {
      setSaving(false);
    }
  }

  // remove activity from day (already present)
  function removeActivityFromDay(dayIndex: number, activityIndex: number) {
    if (!itinerary) return;
    const it = { ...itinerary };
    const day = { ...it.days[dayIndex] };
    day.activities = day.activities.filter((_, i) => i !== activityIndex);
    day.totalDayCost = day.activities.reduce((s, a) => s + (a.price || 0), 0);
    it.days = it.days.slice();
    it.days[dayIndex] = day;
    it.totalCost = it.days.reduce((s, d) => s + (d.totalDayCost || 0), 0);
    setItinerary(it);
    setEditing(true);
  }

  // UI: Activities panel per selected city
  function ActivitiesPanel() {
    return (
      <div className="mt-8">
        <div className="flex items-center gap-2 mb-4">
          <div className="p-2 bg-blue-100 rounded-lg">
            <Plus className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              Available Activities
            </h3>
            <p className="text-sm text-gray-600">
              Select activities to add to your itinerary days
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {selectedCityIds.length === 0 && (
            <div className="text-center py-8 border-2 border-dashed border-gray-300 rounded-xl bg-gray-50">
              <MapPin className="w-12 h-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-500">
                Select one or more cities to load activities
              </p>
            </div>
          )}

          {selectedCityIds.map((cityId) => {
            const cityObj = cities.find((c) => c._id === cityId);

            // Defensive: only show activities whose activity.city matches this cityId
            const rawActs = activitiesMap[cityId] ?? [];
            const acts = rawActs.filter((a: Activity) => {
              const actCityId =
                typeof (a as any).city === "string"
                  ? (a as any).city
                  : ((a as any).city?._id ?? "");
              return String(actCityId) === String(cityId);
            });

            const isExpanded = expandedCities.includes(cityId);

            return (
              <div
                key={cityId}
                className="border border-gray-200 rounded-xl overflow-hidden bg-white shadow-sm"
              >
                <button
                  onClick={() => toggleCityExpansion(cityId)}
                  className="w-full p-4 bg-gray-50 hover:bg-gray-100 flex items-center justify-between transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white rounded-lg border">
                      <MapPin className="w-5 h-5 text-gray-700" />
                    </div>
                    <div className="text-left">
                      <h4 className="font-semibold text-gray-900">
                        {cityObj?.name ?? "City"}
                      </h4>
                      <p className="text-sm text-gray-600">
                        {acts.length} available activity
                        {acts.length !== 1 ? "ies" : ""}
                      </p>
                    </div>
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="w-5 h-5 text-gray-500" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-gray-500" />
                  )}
                </button>

                {isExpanded && (
                  <div className="p-4 border-t border-gray-200">
                    {loadingActivitiesFor[cityId] ? (
                      <div className="flex items-center justify-center py-8">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                      </div>
                    ) : acts.length === 0 ? (
                      <div className="text-center py-4 text-gray-500">
                        No published activities for this city
                      </div>
                    ) : (
                      <div className="grid gap-3">
                        {acts.map((a) => {
                          const assigned = isActivityAssigned(a._id);
                          const weight = getActivityWeight(a.badge);
                          const weightLabel =
                            weight <= 0.25
                              ? "Qurate Day"
                              : weight === 0.5
                                ? "Half Day"
                                : "Full Day";

                          return (
                            <div
                              key={a._id}
                              className={`p-3 rounded-lg border ${assigned ? "bg-green-50 border-green-200" : "bg-gray-50 border-gray-200"}`}
                            >
                              <div className="flex items-start justify-between gap-4">
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-1">
                                    <h5 className="font-medium text-gray-900">
                                      {a.name}
                                    </h5>
                                    <span
                                      className={`px-2 py-0.5 text-xs font-medium rounded-full ${assigned ? "bg-green-100 text-green-800" : "bg-blue-100 text-blue-800"}`}
                                    >
                                      {weightLabel}
                                    </span>
                                  </div>
                                  <p className="text-sm text-gray-600 mb-2">
                                    {a.startTime && `⏰ ${a.startTime}`}
                                    {a.duration && ` • ${a.duration}`}
                                  </p>
                                  <div className="flex items-center gap-3">
                                    <span className="font-semibold text-gray-900">
                                      ₹{(a.price ?? 0).toLocaleString("en-IN")}
                                    </span>
                                    <span className="text-xs text-gray-500">
                                      •
                                    </span>
                                    <span className="text-xs px-2 py-1 bg-gray-200 rounded">
                                      {Math.round(weight * 100)}% day capacity
                                    </span>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2">
                                  {assigned ? (
                                    <div className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
                                      ✓ Added
                                    </div>
                                  ) : (
                                    <>
                                      <select
                                        className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                        defaultValue=""
                                        id={`day-select-${a._id}`}
                                      >
                                        <option value="">Select Day</option>
                                        {itinerary?.days.map((d, idx) => {
                                          if (
                                            d.city &&
                                            String(d.city) !== String(cityId) &&
                                            d.city !== null
                                          )
                                            return null;
                                          if (dayRemainingCapacity(d) < weight)
                                            return null;
                                          return (
                                            <option key={idx} value={idx}>
                                              Day {d.day} —{" "}
                                              {d.cityName ?? "Leisure"}
                                            </option>
                                          );
                                        })}
                                      </select>

                                      <button
                                        className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors flex items-center gap-1"
                                        onClick={() => {
                                          const sel = (
                                            document.getElementById(
                                              `day-select-${a._id}`,
                                            ) as HTMLSelectElement
                                          )?.value;
                                          const idx =
                                            sel === ""
                                              ? findFirstDayForCityWithCapacity(
                                                  cityId,
                                                  weight,
                                                )
                                              : Number(sel);
                                          if (
                                            idx === -1 ||
                                            idx === undefined ||
                                            Number.isNaN(idx)
                                          ) {
                                            showToast({
                                              variant: "error",
                                              title: "Day",
                                              message:
                                                "No suitable day available. Try increasing days or remove activities from some days.",
                                            });
                                            return;
                                          }
                                          addActivityToDay(a, idx);
                                        }}
                                        disabled={!itinerary}
                                      >
                                        <Plus className="w-4 h-4" /> Add
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Render
  return (
    <div className="max-w-7xl mx-auto">
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-6 mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          {itineraryIdParam ? "✏️ Edit Itinerary" : "🧭 Build Your Itinerary"}
        </h2>
        <p className="text-gray-600">
          Select destination, pick cities, choose days, then build. You can add
          activities to days after building.
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left Column: Configuration */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              Trip Configuration
            </h3>

            <form onSubmit={(e) => handleBuild(e)} className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <Label className="flex items-center gap-2 mb-2">
                    Destination
                  </Label>
                  <select
                    className="w-full border border-gray-300 rounded-xl p-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={selectedDestination}
                    onChange={(e) => {
                      setSelectedDestination(e.target.value);
                      setSelectedCityIds([]);
                    }}
                  >
                    <option value="">All Destinations</option>
                    {destinations.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <Label className="flex items-center gap-2 mb-2">
                    Duration
                  </Label>
                  <div className="mb-3">
                    <div className="flex flex-wrap gap-2">
                      {PACKAGES.map((p) => (
                        <button
                          key={p.value}
                          type="button"
                          onClick={() => setTotalDays(p.value)}
                          className={`px-4 py-2 rounded-xl transition-all ${totalDays === p.value ? "bg-blue-600 text-white shadow-sm" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-gray-500 mt-2">
                      {PACKAGES.find((p) => p.value === totalDays)?.description}
                    </p>
                  </div>
                </div>
              </div>

              {isAdmin && (
                <div>
                  <Label className="flex items-center gap-2 mb-2">
                    Build for User
                  </Label>
                  <select
                    className="w-full border border-gray-300 rounded-xl p-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={selectedUserId}
                    onChange={(e) => setSelectedUserId(e.target.value)}
                  >
                    <option value="">Select a user</option>
                    {users.map((u) => (
                      <option key={u._id} value={u._1d}>
                        {u.fullName || u.userName} — {u.email}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-4">
                  <Label className="flex items-center gap-2">
                    Select Cities ({selectedCityIds.length} selected)
                  </Label>
                  {tooManyCities && (
                    <span className="text-sm text-red-600 bg-red-50 px-3 py-1 rounded-full">
                      ⚠️ Too many cities for {totalDays} days
                    </span>
                  )}
                </div>

                <div className="mb-4">
                  {selectedCityIds.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-4">
                      {selectedCityIds.map((id) => {
                        const city = cities.find((c) => c._id === id);
                        return (
                          <div
                            key={id}
                            className="bg-blue-100 text-blue-800 px-3 py-1.5 rounded-full flex items-center gap-2"
                          >
                            <span>{city?.name}</span>
                            <button
                              type="button"
                              onClick={() => toggleCitySelection(id)}
                              className="text-blue-800 hover:text-blue-900"
                            >
                              &times;
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="max-h-96 overflow-y-auto p-2 border border-gray-200 rounded-xl bg-gray-50">
                  {loadingCities ? (
                    <div className="flex items-center justify-center py-8">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                    </div>
                  ) : citiesForDestination.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      No cities available for selected destination
                    </div>
                  ) : (
                    <div className="grid md:grid-cols-2 gap-3">
                      {citiesForDestination.map((c) => {
                        const selected = selectedCityIds.includes(c._id);
                        return (
                          <div
                            key={c._id}
                            className={`p-4 rounded-xl border cursor-pointer transition-all ${selected ? "border-blue-300 bg-blue-50" : "border-gray-200 bg-white hover:border-gray-300"}`}
                            onClick={() => toggleCitySelection(c._id)}
                          >
                            <div className="flex items-start gap-3">
                              <input
                                type="checkbox"
                                checked={selected}
                                onChange={() => {}}
                                className="mt-1"
                                disabled={!selected && tooManyCities}
                              />
                              <div>
                                <div className="font-medium text-gray-900">
                                  {c.name}
                                </div>
                                <div className="text-sm text-gray-600 mt-1 line-clamp-2">
                                  {c.shortDescription}
                                </div>
                                {c.packages?.length > 0 && (
                                  <div className="mt-2 text-xs text-gray-500">
                                    📦 {c.packages.length} package
                                    {c.packages.length !== 1 ? "s" : ""}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-4 border-t border-gray-200">
                <Button
                  type="submit"
                  disabled={building || tooManyCities}
                  className="px-6 py-3"
                >
                  {building ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Building...
                    </>
                  ) : itineraryIdParam ? (
                    "Rebuild Itinerary"
                  ) : (
                    "Build Itinerary"
                  )}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSelectedCityIds([]);
                    setSelectedDestination("");
                    setItinerary(null);
                  }}
                >
                  Reset
                </Button>
              </div>
            </form>
          </div>

          {/* Activities Panel */}
          <ActivitiesPanel />
        </div>

        {/* Right Column: Itinerary Preview (now styled like Activity UI) */}
        <div className="lg:col-span-1">
          {itinerary && (
            <div className="w-full rounded-2xl border bg-white p-6">
              <h2 className="text-xl font-semibold mb-1">Itinerary Preview</h2>
              <p className="text-sm text-gray-500 mb-4">
                Review & edit your itinerary draft
              </p>

              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3">
                  <div>
                    <Label>Destination</Label>
                    <Input
                      value={
                        typeof itinerary.destination === "string"
                          ? itinerary.destination
                          : (itinerary.destination as any)?.name || ""
                      }
                      disabled
                    />
                  </div>

                  <div>
                    <Label>Total Days</Label>
                    <Input
                      value={String(itinerary.totalDays ?? totalDays)}
                      disabled
                    />
                  </div>

                  <div>
                    <Label>Selected Cities</Label>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {(itinerary.cities || selectedCityIds).map((c: any) => {
                        const id =
                          typeof c === "string" ? c : (c._id ?? c.city?._id);
                        const cityObj = cities.find((ct) => ct._id === id);
                        const name =
                          cityObj?.name ??
                          (typeof c === "object" ? (c.name ?? "City") : id);
                        return (
                          <div
                            key={id}
                            className="bg-gray-100 text-gray-800 px-3 py-1 rounded-full text-sm"
                          >
                            {name}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <Label>Overview</Label>
                    <div className="text-sm text-gray-700 mt-2">
                      {itinerary.note ?? "No overview provided."}
                    </div>
                  </div>
                </div>

                {/* Days list styled like activity cards */}
                <div className="space-y-3">
                  {itinerary.days.map((d, idx) => (
                    <div
                      key={d._id ?? idx}
                      className="p-3 rounded-lg border bg-gray-50"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-semibold">
                              Day {d.day} — {d.cityName ?? "Leisure"}
                            </h4>
                            <span className="text-xs px-2 py-0.5 bg-white rounded text-gray-600">
                              Day cost: ₹
                              {(d.totalDayCost ?? 0).toLocaleString("en-IN")}
                            </span>
                          </div>
                          <div className="text-xs text-gray-500 mt-1">
                            {Math.round(dayRemainingCapacity(d) * 100)}% free
                          </div>

                          <div className="mt-3 space-y-2">
                            {d.activities.length === 0 ? (
                              <div className="text-sm text-gray-500 italic">
                                No activities assigned yet
                              </div>
                            ) : (
                              d.activities.map((a, ai) => (
                                <div
                                  key={a.activityId + (a._id ?? "")}
                                  className="bg-white p-3 rounded-lg border border-gray-200 flex items-center justify-between"
                                >
                                  <div>
                                    <div className="font-medium text-sm">
                                      {a.name}
                                    </div>
                                    <div className="text-xs text-gray-500">
                                      {a.badge} • {a.startTime ?? "Time TBD"}
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2">
                                    <div className="text-sm font-semibold">
                                      ₹{(a.price ?? 0).toLocaleString("en-IN")}
                                    </div>
                                    <button
                                      onClick={() =>
                                        removeActivityFromDay(idx, ai)
                                      }
                                      className="text-red-600 hover:text-red-800 p-1"
                                      title="Remove activity"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t">
                  <Button
                    type="button"
                    onClick={() => navigate(-1)}
                    disabled={saving}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    onClick={saveItineraryDraft}
                    disabled={!editing || saving}
                  >
                    {saving ? "Saving..." : "Save Draft"}
                  </Button>
                  <Button
                    type="button"
                    onClick={() =>
                      navigate(`/bookings/create?itineraryId=${itinerary._id}`)
                    }
                    className="bg-green-600 hover:bg-green-700"
                  >
                    Proceed to Booking
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
