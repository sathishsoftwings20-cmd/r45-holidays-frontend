/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";

import Label from "../ui/form/Label";
import Input from "../ui/form/InputField";
import Button from "../ui/button/Button";
import Select from "../ui/form/Select";
import FileInput from "../ui/form/FileInput";
import ImagePreview from "../ui/images/ImagePreview";
import { useToast } from "../../context/ToastContext";

// API imports
import {
  getCityById,
  createCity,
  updateCity,
  uploadCityCoverImage,
  uploadCityGallery,
  removeCityGalleryImage,
  GalleryImage,
} from "../../api/cities.api";
import { getAllDestinations } from "../../api/destination.api";
import { createActivity } from "../../api/activities.api";
import { getCurrencyConfig } from "../../api/currency.api";

// Icons
import { BoxIcon, PencilIcon } from "../../icons";

/* ---------------------- Types ---------------------- */
type ActivityBadge = "Half Day" | "Full Day" | "Overnight" | "Qurate Day";

// City form – no dollarPrice stored anywhere
type FormCity = {
  name: string;
  destination: string; // destination _id
  badge: "Affordable" | "Pricey";
  shortDescription?: string;
  status: "draft" | "published" | "deleted";

  // Four fixed package fields – price only (INR)
  package_7_8_Days: {
    label: string;
    minDays: number;
    maxDays: number;
    price: number;
  };
  package_9_10_Days: {
    label: string;
    minDays: number;
    maxDays: number;
    price: number;
  };
  package_11_12_Days: {
    label: string;
    minDays: number;
    maxDays: number;
    price: number;
  };
  package_13_14_Days: {
    label: string;
    minDays: number;
    maxDays: number;
    price: number;
  };

  minimumRequiredDays: number;
  gallery?: GalleryImage[];
  transfer?: {
    type: "Airport Pickup" | "Airport Drop" | "Intercity Transfer" | "Local Transport";
    vehicleType: "Sedan" | "SUV" | "Tempo Traveller" | "Bus" | "Private Cab";
    price: number;
  }[];
};

/* ---------------------- Defaults ---------------------- */
const defaultForm: FormCity = {
  name: "",
  destination: "",
  badge: "Affordable",
  shortDescription: "",
  status: "draft",

  package_7_8_Days: {
    label: "7-8 Days",
    minDays: 7,
    maxDays: 8,
    price: 0,
  },
  package_9_10_Days: {
    label: "9-10 Days",
    minDays: 9,
    maxDays: 10,
    price: 0,
  },
  package_11_12_Days: {
    label: "11-12 Days",
    minDays: 11,
    maxDays: 12,
    price: 0,
  },
  package_13_14_Days: {
    label: "13-14 Days",
    minDays: 13,
    maxDays: 14,
    price: 0,
  },

  minimumRequiredDays: 1,
  gallery: [],
  transfer: [],
};

/* ===================== Component ===================== */
export default function AddCity() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const mounted = useRef(true);

  // Form state
  const [form, setForm] = useState<FormCity>(defaultForm);
  const [loading, setLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Currency config for USD preview
  const [currencyConfig, setCurrencyConfig] = useState<{
    rate: number;
    percentage: number;
  }>({
    rate: 0.012,
    percentage: 0,
  });

  // Cover image
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  // Gallery
  const [galleryFiles, setGalleryFiles] = useState<File[]>([]);
  const [galleryPreviews, setGalleryPreviews] = useState<string[]>([]);
  const [existingGallery, setExistingGallery] = useState<GalleryImage[]>([]);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  // Destinations dropdown
  const [destinations, setDestinations] = useState<any[]>([]);
  const [loadingDestinations, setLoadingDestinations] = useState(false);

  // Default flight activities (only for new city)
  const [createDefaultActivities, setCreateDefaultActivities] = useState(true);
  const [departureFlightBadge, setDepartureFlightBadge] = useState<ActivityBadge>("Qurate Day");
  const [returnFlightBadge, setReturnFlightBadge] = useState<ActivityBadge>("Qurate Day");

  /* ---------------------- Effects ---------------------- */
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (coverPreview?.startsWith("blob:")) URL.revokeObjectURL(coverPreview);
      galleryPreviews.forEach(
        (url) => url.startsWith("blob:") && URL.revokeObjectURL(url),
      );
    };
  }, []);

  // Load currency config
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

  // Load destinations for dropdown
  useEffect(() => {
    (async () => {
      setLoadingDestinations(true);
      try {
        const list = await getAllDestinations();
        setDestinations(list ?? []);
      } catch (err) {
        console.error("Failed to load destinations", err);
      } finally {
        setLoadingDestinations(false);
      }
    })();
  }, []);

  // Load city data if editing
  useEffect(() => {
    if (!id) return;
    setIsEditing(true);
    setLoading(true);

    (async () => {
      try {
        const city = await getCityById(id);

        // Map backend fields – ignore dollarPrice from API, only take price
        setForm({
          name: city.name,
          destination:
            typeof city.destination === "string"
              ? city.destination
              : (city.destination?._id ?? ""),
          badge: city.badge,
          shortDescription: city.shortDescription ?? "",
          status: city.status,
          package_7_8_Days: {
            label: "7-8 Days",
            minDays: 7,
            maxDays: 8,
            price: city.package_7_8_Days?.price ?? 0,
          },
          package_9_10_Days: {
            label: "9-10 Days",
            minDays: 9,
            maxDays: 10,
            price: city.package_9_10_Days?.price ?? 0,
          },
          package_11_12_Days: {
            label: "11-12 Days",
            minDays: 11,
            maxDays: 12,
            price: city.package_11_12_Days?.price ?? 0,
          },
          package_13_14_Days: {
            label: "13-14 Days",
            minDays: 13,
            maxDays: 14,
            price: city.package_13_14_Days?.price ?? 0,
          },
          minimumRequiredDays: city.minimumRequiredDays ?? 1,
          gallery: city.gallery ?? [],
          transfer: city.transfer ?? [],
        });

        // Cover preview
        if (city.coverImage) {
          setCoverPreview(`${import.meta.env.VITE_API_URL}${city.coverImage}`);
        }

        // Existing gallery images
        setExistingGallery(city.gallery ?? []);
      } catch (err) {
        showToast({
          variant: "error",
          title: "Error",
          message: "Failed to load city details.",
        });
      } finally {
        setLoading(false);
      }
    })();
  }, [id, showToast]);


  /* ---------------------- Helpers ---------------------- */
  // Compute USD preview using live rate + admin percentage
  const computeUSDPreview = (inr: number) => {
    const usd = inr * currencyConfig.rate;
    const final = usd * (1 + currencyConfig.percentage / 100);
    return final.toFixed(2);
  };

  const setField = (patch: Partial<FormCity>) => {
    setForm((prev) => ({ ...prev, ...patch }));
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setField({ [name]: value } as Partial<FormCity>);
    if (errors[name]) setErrors((s) => ({ ...s, [name]: "" }));
  };

  const handleSelectChange = (name: keyof FormCity, value: any) => {
    setField({ [name]: value } as Partial<FormCity>);
    if (errors[name as string]) setErrors((s) => ({ ...s, [name]: "" }));
  };

  // Cover file
  const handleCoverFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (coverPreview?.startsWith("blob:")) URL.revokeObjectURL(coverPreview);
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));

    if (coverInputRef.current) coverInputRef.current.value = "";
  };

  // Gallery files (multiple)
  const handleGalleryFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;

    const previews = files.map((f) => URL.createObjectURL(f));
    setGalleryFiles((prev) => [...prev, ...files]);
    setGalleryPreviews((prev) => [...prev, ...previews]);

    if (galleryInputRef.current) galleryInputRef.current.value = "";
  };

  // Remove newly selected gallery image
  const removeNewGalleryAt = (index: number) => {
    const preview = galleryPreviews[index];
    if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
    setGalleryFiles((prev) => prev.filter((_, i) => i !== index));
    setGalleryPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  // Remove existing gallery image (from DB)
  const removeExistingGalleryAt = async (index: number) => {
    if (!id) return;
    try {
      const res = await removeCityGalleryImage(id, index);
      setExistingGallery(res.gallery);
      showToast({
        variant: "success",
        title: "Removed",
        message: "Gallery image deleted",
      });
    } catch (err) {
      showToast({
        variant: "error",
        title: "Error",
        message: err instanceof Error ? err.message : "Delete failed",
      });
    }
  };

  // Package price update – only price (INR)
  const updatePackagePrice = (
    pkgKey:
      | "package_7_8_Days"
      | "package_9_10_Days"
      | "package_11_12_Days"
      | "package_13_14_Days",
    price: number,
  ) => {
    setForm((prev) => ({
      ...prev,
      [pkgKey]: {
        ...prev[pkgKey],
        price,
      },
    }));
  };

  // Transfer management – no dollarPrice stored
  const addTransfer = () => {
    setForm((prev) => {
      const existing = prev.transfer ?? [];
      const defaultPrice = existing.length ? existing[existing.length - 1].price : 0;
      const newTransfer = {
        type: "Airport Pickup" as const,
        vehicleType: "Sedan" as const,
        price: defaultPrice,
      };
      return { ...prev, transfer: [...existing, newTransfer] };
    });
  };

  const updateTransfer = (
    idx: number,
    patch: Partial<{
      type: "Airport Pickup" | "Airport Drop" | "Intercity Transfer" | "Local Transport";
      vehicleType: "Sedan" | "SUV" | "Tempo Traveller" | "Bus" | "Private Cab";
      price: number;
    }>,
  ) => {
    setForm((prev) => {
      const tr = (prev.transfer ?? []).slice();
      tr[idx] = { ...tr[idx], ...patch };
      return { ...prev, transfer: tr };
    });
  };

  const removeTransfer = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      transfer: (prev.transfer ?? []).filter((_, i) => i !== idx),
    }));
  };

  // Default activities creation
  const createDefaultActivitiesForCity = async (
    cityId: string,
    departureBadge: ActivityBadge,
    returnBadge: ActivityBadge,
  ) => {
    if (!createDefaultActivities) return;

    const cityName = form.name.trim();
    const defaultActivities = [
      {
        name: `Departure To ${cityName} By Flight`,
        city: cityId,
        badge: departureBadge,
        status: "published",
        price: 0,
        startTime: "",
        description: `Arrive in ${cityName} airport. Get transfer to your hotel`,
        inclusion: [],
        exclusion: [],
        transfer: [],
        isFlight: true,
        flightType: "departure",
      },
      {
        name: "Fly Back Home",
        city: cityId,
        badge: returnBadge,
        status: "published",
        price: 0,
        startTime: "",
        description: "Take your flight back home",
        inclusion: [],
        exclusion: [],
        transfer: [],
        isFlight: true,
        flightType: "return",
      },
    ];

    try {
      for (const activity of defaultActivities) {
        await createActivity(activity as any);
      }
      showToast({
        variant: "success",
        title: "Default Activities Created",
        message: `Departure (${departureBadge}) and Return (${returnBadge}) flights created.`,
      });
    } catch (err) {
      console.error("Failed to create default activities:", err);
    }
  };

  /* ---------------------- Validation ---------------------- */
  const validate = (): boolean => {
    const errs: Record<string, string> = {};

    if (!form.name.trim()) errs.name = "Name is required";
    if (!form.destination) errs.destination = "Destination is required";

    const minDays = Number(form.minimumRequiredDays);
    if (!Number.isInteger(minDays) || minDays < 1 || minDays > 14) {
      errs.minimumRequiredDays = "Must be an integer between 1 and 14";
    }

    // Validate package prices
    const packages = [
      { key: "package_7_8_Days", label: "7-8 Days" },
      { key: "package_9_10_Days", label: "9-10 Days" },
      { key: "package_11_12_Days", label: "11-12 Days" },
      { key: "package_13_14_Days", label: "13-14 Days" },
    ];
    packages.forEach((pkg) => {
      const packageObj = form[pkg.key as keyof FormCity] as { price: number };
      const price = packageObj?.price;
      if (typeof price !== "number" || price < 0) {
        errs[`${pkg.key}.price`] = `${pkg.label} price must be >= 0`;
      }
    });

    // Validate transfers
    (form.transfer ?? []).forEach((t, i) => {
      if (typeof t.price !== "number" || t.price < 0) {
        errs[`transfer.${i}.price`] = "Price must be >= 0";
      }
    });

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  /* ---------------------- Submit ---------------------- */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    if (!validate()) return;

    setLoading(true);

    try {
      let cityId = id;

      // ---- CREATE ----
      if (!id) {
        const payload = {
          name: form.name.trim(),
          destination: form.destination,
          badge: form.badge,
          shortDescription: form.shortDescription,
          status: form.status,
          // Send only price – no dollarPrice
          package_7_8_Days: {
            label: form.package_7_8_Days.label,
            minDays: form.package_7_8_Days.minDays,
            maxDays: form.package_7_8_Days.maxDays,
            price: form.package_7_8_Days.price,
          },
          package_9_10_Days: {
            label: form.package_9_10_Days.label,
            minDays: form.package_9_10_Days.minDays,
            maxDays: form.package_9_10_Days.maxDays,
            price: form.package_9_10_Days.price,
          },
          package_11_12_Days: {
            label: form.package_11_12_Days.label,
            minDays: form.package_11_12_Days.minDays,
            maxDays: form.package_11_12_Days.maxDays,
            price: form.package_11_12_Days.price,
          },
          package_13_14_Days: {
            label: form.package_13_14_Days.label,
            minDays: form.package_13_14_Days.minDays,
            maxDays: form.package_13_14_Days.maxDays,
            price: form.package_13_14_Days.price,
          },
          minimumRequiredDays: form.minimumRequiredDays,
          // Transfer without dollarPrice
          transfer: form.transfer?.map(({ price, type, vehicleType }) => ({
            type,
            vehicleType,
            price,
          })),
        };

        const createdCity = await createCity(payload as any);
        cityId = createdCity._id;

        showToast({
          variant: "success",
          title: "Created",
          message: "City created successfully.",
        });

        await createDefaultActivitiesForCity(
          cityId,
          departureFlightBadge,
          returnFlightBadge,
        );
      }

      // ---- UPDATE ----
      if (id) {
        const payload = {
          name: form.name.trim(),
          destination: form.destination,
          badge: form.badge,
          shortDescription: form.shortDescription,
          status: form.status,
          package_7_8_Days: {
            label: form.package_7_8_Days.label,
            minDays: form.package_7_8_Days.minDays,
            maxDays: form.package_7_8_Days.maxDays,
            price: form.package_7_8_Days.price,
          },
          package_9_10_Days: {
            label: form.package_9_10_Days.label,
            minDays: form.package_9_10_Days.minDays,
            maxDays: form.package_9_10_Days.maxDays,
            price: form.package_9_10_Days.price,
          },
          package_11_12_Days: {
            label: form.package_11_12_Days.label,
            minDays: form.package_11_12_Days.minDays,
            maxDays: form.package_11_12_Days.maxDays,
            price: form.package_11_12_Days.price,
          },
          package_13_14_Days: {
            label: form.package_13_14_Days.label,
            minDays: form.package_13_14_Days.minDays,
            maxDays: form.package_13_14_Days.maxDays,
            price: form.package_13_14_Days.price,
          },
          minimumRequiredDays: form.minimumRequiredDays,
          transfer: form.transfer?.map(({ price, type, vehicleType }) => ({
            type,
            vehicleType,
            price,
          })),
        };

        await updateCity(id, payload as any);

        showToast({
          variant: "success",
          title: "Updated",
          message: "City updated successfully.",
        });
      }

      // ---- UPLOADS (cover + gallery) ----
      if (coverFile && cityId) {
        await uploadCityCoverImage(cityId, coverFile);
      }
      if (galleryFiles.length > 0 && cityId) {
        await uploadCityGallery(cityId, galleryFiles);
      }

      navigate("/admin-dashboard/cities");
    } catch (err: unknown) {
      console.error(err);
      let msg = "Something went wrong";
      if (axios.isAxiosError(err)) {
        msg = err.response?.data?.message || err.message;
      } else if (err instanceof Error) {
        msg = err.message;
      }
      showToast({ variant: "error", title: "Error", message: msg });
    } finally {
      if (mounted.current) setLoading(false);
    }
  };

  /* ---------------------- UI Options ---------------------- */
  const statusOptions = [
    { value: "published", label: "Published" },
    { value: "draft", label: "Draft" },
    { value: "deleted", label: "Deleted" },
  ];

  const badgeOptions = [
    { value: "Affordable", label: "Affordable" },
    { value: "Pricey", label: "Pricey" },
  ];

  const transferTypeOptions = [
    { value: "Airport Pickup", label: "Airport Pickup" },
    { value: "Airport Drop", label: "Airport Drop" },
    { value: "Intercity Transfer", label: "Intercity Transfer" },
    { value: "Local Transport", label: "Local Transport" },
  ];

  const vehicleTypeOptions = [
    { value: "Sedan", label: "Sedan" },
    { value: "SUV", label: "SUV" },
    { value: "Tempo Traveller", label: "Tempo Traveller" },
    { value: "Bus", label: "Bus" },
    { value: "Private Cab", label: "Private Cab" },
  ];

  const activityBadgeOptions = [
    { value: "Half Day", label: "Half Day" },
    { value: "Full Day", label: "Full Day" },
    { value: "Overnight", label: "Overnight" },
    { value: "Qurate Day", label: "Qurate Day" },
  ];

  /* ---------------------- Render ---------------------- */
  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-6 mb-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 rounded-lg bg-blue-100">
            {isEditing ? (
              <PencilIcon className="w-6 h-6 text-blue-600" />
            ) : (
              <BoxIcon className="w-6 h-6 text-blue-600" />
            )}
          </div>
          <h2 className="text-2xl font-bold text-gray-900">
            {isEditing ? "Edit City" : "Create New City"}
          </h2>
        </div>
        <p className="text-gray-600">
          {isEditing
            ? "Update city details, packages, cover image, and gallery."
            : "Create a new city under a destination with packages and images."}
        </p>
      </div>

      {/* Form */}
      <div className="grid lg:grid-cols-1 gap-6">
        <div className="w-full rounded-2xl border border-gray-200 bg-white p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* City Name */}
              <div>
                <Label>City Name *</Label>
                <Input
                  name="name"
                  value={form.name}
                  onChange={handleInputChange}
                  error={!!errors.name}
                  disabled={loading}
                  placeholder="Enter city name"
                />
                {errors.name && <p className="text-sm text-red-600 mt-1">{errors.name}</p>}
              </div>

              {/* Destination */}
              <div>
                <Label>Destination *</Label>
                <Select
                  options={(destinations || [])
                    .filter((d: any) => d.status === "published")
                    .map((d: any) => ({ value: d._id, label: d.name }))}
                  value={form.destination}
                  onChange={(val: string) => handleSelectChange("destination", val)}
                  disabled={loading || loadingDestinations}
                />
                {errors.destination && (
                  <p className="text-sm text-red-600 mt-1">{errors.destination}</p>
                )}
              </div>

              {/* Badge */}
              <div>
                <Label>Badge</Label>
                <Select
                  options={badgeOptions}
                  value={form.badge}
                  onChange={(val: any) => handleSelectChange("badge", val)}
                  disabled={loading}
                />
              </div>

              {/* Status */}
              <div>
                <Label>Status</Label>
                <Select
                  options={statusOptions}
                  value={form.status}
                  onChange={(val: any) => handleSelectChange("status", val)}
                  disabled={loading}
                />
              </div>

              {/* Minimum Required Days */}
              <div>
                <Label>Minimum Required Days</Label>
                <Input
                  type="number"
                  min={1}
                  max={14}
                  name="minimumRequiredDays"
                  value={form.minimumRequiredDays}
                  onChange={handleInputChange}
                  disabled={loading}
                />
                {errors.minimumRequiredDays && (
                  <p className="text-sm text-red-600 mt-1">{errors.minimumRequiredDays}</p>
                )}
              </div>

              {/* ========== DEFAULT FLIGHT ACTIVITIES (NEW CITY ONLY) ========== */}
              {!isEditing && (
                <div className="md:col-span-2">
                  <div className="flex flex-col space-y-4 p-5 bg-blue-50 rounded-lg border border-blue-200">
                    <div className="flex items-center space-x-3">
                      <input
                        type="checkbox"
                        id="createDefaultActivities"
                        checked={createDefaultActivities}
                        onChange={(e) => setCreateDefaultActivities(e.target.checked)}
                        className="h-4 w-4 text-blue-600 rounded focus:ring-blue-500"
                        disabled={loading}
                      />
                      <label htmlFor="createDefaultActivities" className="text-sm font-medium text-gray-800">
                        Create default flight activities for this city
                      </label>
                    </div>

                    {createDefaultActivities && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 ml-6 mt-2">
                        <div>
                          <Label className="text-xs font-semibold">Departure Flight Badge</Label>
                          <Select
                            options={activityBadgeOptions}
                            value={departureFlightBadge}
                            onChange={(val: string) => setDepartureFlightBadge(val as ActivityBadge)}
                            disabled={loading}
                            className="w-full"
                          />
                        </div>
                        <div>
                          <Label className="text-xs font-semibold">Return Flight Badge</Label>
                          <Select
                            options={activityBadgeOptions}
                            value={returnFlightBadge}
                            onChange={(val: string) => setReturnFlightBadge(val as ActivityBadge)}
                            disabled={loading}
                            className="w-full"
                          />
                        </div>
                      </div>
                    )}

                    <p className="text-gray-500 text-xs ml-6">
                      Automatically create "Departure Flight" and "Return Flight" activities with the selected badges.
                      You can edit them later in the Activities section.
                    </p>
                  </div>
                </div>
              )}

              {/* Short Description */}
              <div className="md:col-span-2">
                <Label>Short Description</Label>
                <textarea
                  rows={4}
                  name="shortDescription"
                  value={form.shortDescription}
                  onChange={handleInputChange as any}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  disabled={loading}
                  placeholder="Enter a short description about the city"
                />
              </div>

              {/* ===== Package Prices (INR only) ===== */}
              <div className="md:col-span-2">
                <Label>Package Prices (INR)</Label>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-2">
                  {/* 7-8 Days */}
                  <div className="rounded-xl border bg-gray-50 p-4 space-y-2">
                    <div className="font-semibold text-gray-800">7-8 Days</div>
                    <div>
                      <Label className="text-xs">Price (INR)</Label>
                      <Input
                        type="number"
                        min={0}
                        value={form.package_7_8_Days.price}
                        onChange={(e) =>
                          updatePackagePrice("package_7_8_Days", Number(e.target.value) || 0)
                        }
                        disabled={loading}
                      />
                    </div>
                    <p className="text-xs text-gray-600">
                      ≈ ${computeUSDPreview(form.package_7_8_Days.price)} USD
                    </p>
                  </div>

                  {/* 9-10 Days */}
                  <div className="rounded-xl border bg-gray-50 p-4 space-y-2">
                    <div className="font-semibold text-gray-800">9-10 Days</div>
                    <div>
                      <Label className="text-xs">Price (INR)</Label>
                      <Input
                        type="number"
                        min={0}
                        value={form.package_9_10_Days.price}
                        onChange={(e) =>
                          updatePackagePrice("package_9_10_Days", Number(e.target.value) || 0)
                        }
                        disabled={loading}
                      />
                    </div>
                    <p className="text-xs text-gray-600">
                      ≈ ${computeUSDPreview(form.package_9_10_Days.price)} USD
                    </p>
                  </div>

                  {/* 11-12 Days */}
                  <div className="rounded-xl border bg-gray-50 p-4 space-y-2">
                    <div className="font-semibold text-gray-800">11-12 Days</div>
                    <div>
                      <Label className="text-xs">Price (INR)</Label>
                      <Input
                        type="number"
                        min={0}
                        value={form.package_11_12_Days.price}
                        onChange={(e) =>
                          updatePackagePrice("package_11_12_Days", Number(e.target.value) || 0)
                        }
                        disabled={loading}
                      />
                    </div>
                    <p className="text-xs text-gray-600">
                      ≈ ${computeUSDPreview(form.package_11_12_Days.price)} USD
                    </p>
                  </div>

                  {/* 13-14 Days */}
                  <div className="rounded-xl border bg-gray-50 p-4 space-y-2">
                    <div className="font-semibold text-gray-800">13-14 Days</div>
                    <div>
                      <Label className="text-xs">Price (INR)</Label>
                      <Input
                        type="number"
                        min={0}
                        value={form.package_13_14_Days.price}
                        onChange={(e) =>
                          updatePackagePrice("package_13_14_Days", Number(e.target.value) || 0)
                        }
                        disabled={loading}
                      />
                    </div>
                    <p className="text-xs text-gray-600">
                      ≈ ${computeUSDPreview(form.package_13_14_Days.price)} USD
                    </p>
                  </div>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  USD conversion uses live exchange rate + admin markup.
                </p>
              </div>

              {/* ===== Transfers ===== */}
              <div className="md:col-span-2">
                <Label>Transfers</Label>
                <div className="grid grid-cols-1 gap-3">
                  {(form.transfer ?? []).map((t, idx) => (
                    <div key={idx} className="relative rounded-xl border bg-gray-50 p-4 space-y-3">
                      <Button
                        type="button"
                        onClick={() => removeTransfer(idx)}
                        disabled={loading}
                        variant="outline"
                        className="absolute top-2 right-2 text-xs px-2 py-1"
                      >
                        ✕
                      </Button>

                      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                        <div>
                          <Label className="text-xs">Transfer Type</Label>
                          <Select
                            options={transferTypeOptions}
                            value={t.type}
                            onChange={(val: any) => updateTransfer(idx, { type: val })}
                            disabled={loading}
                          />
                        </div>
                        <div>
                          <Label className="text-xs">Vehicle</Label>
                          <Select
                            options={vehicleTypeOptions}
                            value={t.vehicleType}
                            onChange={(val: any) => updateTransfer(idx, { vehicleType: val })}
                            disabled={loading}
                          />
                        </div>
                        <div>
                          <Label className="text-xs">Price (INR)</Label>
                          <Input
                            type="number"
                            min={0}
                            value={t.price}
                            onChange={(e) =>
                              updateTransfer(idx, { price: Number(e.target.value) || 0 })
                            }
                            disabled={loading}
                          />
                        </div>
                        <div>
                          <Label className="text-xs">USD (approx)</Label>
                          <div className="text-sm">${computeUSDPreview(t.price)}</div>
                        </div>
                      </div>
                    </div>
                  ))}

                  <div className="mt-2">
                    <Button type="button" onClick={addTransfer} disabled={loading}>
                      Add Transfer
                    </Button>
                    <span className="text-xs text-gray-500 ml-3">
                      Add common transport charges (pickup, drop, local, intercity)
                    </span>
                  </div>
                </div>
              </div>

              {/* ===== Cover Image ===== */}
              <div className="md:col-span-2">
                <Label>Cover Image</Label>
                <FileInput ref={coverInputRef} onChange={handleCoverFile} disabled={loading} />
                {coverPreview && (
                  <div className="relative mt-4 w-48">
                    <div className="aspect-[4/3] overflow-hidden rounded-xl border shadow-sm bg-gray-50">
                      <img
                        src={coverPreview}
                        alt="Cover Preview"
                        className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                      />
                    </div>
                    <label className="absolute bottom-2 right-2 cursor-pointer rounded-lg bg-black/70 px-3 py-1 text-xs text-white hover:bg-black">
                      Change
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleCoverFile}
                        disabled={loading}
                      />
                    </label>
                  </div>
                )}
              </div>

              {/* ===== Gallery ===== */}
              <div className="md:col-span-2">
                <Label>Gallery (multiple)</Label>
                <FileInput
                  ref={galleryInputRef}
                  multiple
                  onChange={handleGalleryFiles}
                  disabled={loading}
                />

                <div className="mt-3 flex flex-wrap gap-3">
                  {existingGallery.map((g, idx) => (
                    <ImagePreview
                      key={`existing-${idx}`}
                      src={`${import.meta.env.VITE_API_URL}${g.url}`}
                      onRemove={() => removeExistingGalleryAt(idx)}
                      disabled={loading}
                    />
                  ))}
                  {galleryPreviews.map((p, idx) => (
                    <ImagePreview
                      key={`new-${idx}`}
                      src={p}
                      onRemove={() => removeNewGalleryAt(idx)}
                      disabled={loading}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Form Actions */}
            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button
                type="button"
                onClick={() => navigate(-1)}
                disabled={loading}
                variant="outline"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={loading} className="px-6 py-2.5">
                {loading ? (
                  <span className="flex items-center gap-2">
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
                    {isEditing ? "Updating..." : "Creating..."}
                  </span>
                ) : isEditing ? (
                  "Update City"
                ) : (
                  "Create City"
                )}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}