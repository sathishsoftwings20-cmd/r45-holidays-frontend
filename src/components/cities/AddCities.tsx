/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
// src/components/user/AddCity.tsx
import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Label from "../ui/form/Label";
import Input from "../ui/form/InputField";
import Button from "../ui/button/Button";
import Select from "../ui/form/Select";
import FileInput from "../ui/form/FileInput";
import ImagePreview from "../ui/images/ImagePreview";
import { useToast } from "../../context/ToastContext";
import axios from "axios";
import { removeCityGalleryImage } from "../../api/cities.api";
import {
  getAllDestinations,
  // type Destination if you have one, otherwise use any
} from "../../api/destination.api";
import { BoxIcon, PencilIcon } from "../../icons";

import {
  getCityById,
  createCity,
  updateCity,
  uploadCityCoverImage,
  uploadCityGallery,
  Package,
  GalleryImage,
} from "../../api/cities.api";

/* ---------------------- Types ---------------------- */
type FormCity = {
  name: string;
  destination: string; // destination _id
  badge: "Affordable" | "Pricey";
  shortDescription?: string;
  status: "draft" | "published" | "deleted";
  packages: Package[]; // packages array (days, price)
  gallery?: GalleryImage[]; // existing gallery (URLs)
};

/* ---------------------- Defaults ---------------------- */
const defaultForm: FormCity = {
  name: "",
  destination: "",
  badge: "Affordable",
  shortDescription: "",
  status: "draft",
  packages: [],
  gallery: [],
};

/* ===================== Component ===================== */
export default function AddCity() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const mounted = useRef(true);

  const [form, setForm] = useState<FormCity>(defaultForm);
  const [loading, setLoading] = useState<boolean>(false);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // cover image (new file) + preview url
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);

  // gallery files (new uploads) and previews
  const [galleryFiles, setGalleryFiles] = useState<File[]>([]);
  const [galleryPreviews, setGalleryPreviews] = useState<string[]>([]);

  // existing gallery images (from DB) - show alongside previews
  const [existingGallery, setExistingGallery] = useState<GalleryImage[]>([]);

  // destinations list for dropdown
  const [destinations, setDestinations] = useState<any[]>([]);
  const [loadingDestinations, setLoadingDestinations] = useState(false);

  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  /* ---------------------- Effects ---------------------- */
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      // revoke any object URLs
      if (coverPreview?.startsWith("blob:")) URL.revokeObjectURL(coverPreview);
      galleryPreviews.forEach(
        (u) => u.startsWith("blob:") && URL.revokeObjectURL(u),
      );
    };
  }); // runs once

  useEffect(() => {
    // load destinations for select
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

  useEffect(() => {
    if (!id) return;
    setIsEditing(true);

    (async () => {
      setLoading(true);
      try {
        const city = await getCityById(id);
        // map to form
        setForm({
          name: city.name,
          destination:
            typeof city.destination === "string"
              ? city.destination
              : (city.destination?._id ?? ""),
          badge: (city.badge as "Affordable" | "Pricey") ?? "Affordable",
          shortDescription: city.shortDescription ?? "",
          status: city.status as FormCity["status"],
          packages: city.packages ?? [],
          gallery: city.gallery ?? [],
        });

        // existing cover preview (absolute URL)
        if (city.coverImage) {
          setCoverPreview(`${import.meta.env.VITE_API_URL}${city.coverImage}`);
        }

        // existing gallery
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

  /* ---------------------- Handlers ---------------------- */
  const setField = (patch: Partial<FormCity>) => {
    setForm((prev) => ({ ...prev, ...patch }));
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setField({ [name]: value } as Partial<FormCity>);
    if (errors[name]) setErrors((s) => ({ ...s, [name]: "" }));
  };

  const handleSelectChange = (name: keyof FormCity, value: any) => {
    setField({ [name]: value } as Partial<FormCity>);
    if (errors[name as string])
      setErrors((s) => ({ ...s, [name as string]: "" }));
  };

  /* Cover file */
  const handleCoverFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;

    if (coverPreview?.startsWith("blob:")) {
      URL.revokeObjectURL(coverPreview);
    }

    setCoverFile(f);
    setCoverPreview(URL.createObjectURL(f));

    // 🔥 reset input so same file can be reselected
    if (coverInputRef.current) {
      coverInputRef.current.value = "";
    }
  };

  /* Gallery files (multiple) */
  const handleGalleryFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;

    const previews = files.map((f) => URL.createObjectURL(f));

    setGalleryFiles((prev) => [...prev, ...files]);
    setGalleryPreviews((prev) => [...prev, ...previews]);

    // 🔥 reset input
    if (galleryInputRef.current) {
      galleryInputRef.current.value = "";
    }
  };

  const removeNewGalleryAt = (index: number) => {
    // revoke object url
    const preview = galleryPreviews[index];
    if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);

    setGalleryFiles((prev) => prev.filter((_, i) => i !== index));
    setGalleryPreviews((prev) => prev.filter((_, i) => i !== index));
  };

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

  const MAX_DAYS = 14;

  /* Packages management */
  /* ---------------------- Packages management (updated) ---------------------- */
  // Add package: days auto-increment (1,2,3...) and price defaults to last package price or 0
  const addPackage = () => {
    setForm((prev) => {
      if (prev.packages.length >= MAX_DAYS) return prev;

      const existing = prev.packages;
      const nextDay = existing.length + 1;
      const lastPrice = existing.length
        ? Number(existing[existing.length - 1].price || 0)
        : 0;

      return {
        ...prev,
        packages: [...existing, { days: nextDay, price: lastPrice }],
      };
    });
  };

  const updatePackage = (idx: number, patch: Partial<Package>) => {
    setForm((prev) => {
      const pk = prev.packages.slice();
      pk[idx] = { ...pk[idx], ...patch };
      return { ...prev, packages: pk };
    });
  };

  const removePackage = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      packages: prev.packages.filter((_, i) => i !== idx),
    }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (coverPreview?.startsWith("blob:")) {
      URL.revokeObjectURL(coverPreview);
    }

    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
  };

  /* ---------------------- Validation ---------------------- */
  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = "Name is required";
    if (!form.destination) errs.destination = "Destination is required";
    // validate packages
    form.packages.forEach((p, i) => {
      if (!Number.isInteger(p.days) || p.days < 1 || p.days > 14) {
        errs[`packages.${i}.days`] = "Days must be integer between 1 and 14";
      }
      if (typeof p.price !== "number" || p.price < 0) {
        errs[`packages.${i}.price`] = "Price must be >= 0";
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

      // CREATE
      if (!id) {
        const payload: Partial<FormCity> = {
          name: form.name.trim(),
          destination: form.destination,
          badge: form.badge,
          shortDescription: form.shortDescription,
          status: form.status,
          packages: form.packages,
          gallery: form.gallery, // initial empty
        };

        // after creating
        const createdCity = await createCity(payload as any);
        cityId = createdCity._id; // ✅ correct

        showToast({
          variant: "success",
          title: "Created",
          message: "City created successfully.",
        });
      }

      // UPDATE
      if (id) {
        const payload: Partial<FormCity> = {
          name: form.name.trim(),
          destination: form.destination,
          badge: form.badge,
          shortDescription: form.shortDescription,
          status: form.status,
          packages: form.packages,
          // do NOT overwrite gallery here — use gallery upload endpoint instead
        };
        console.log("Cover file:", coverFile);
        console.log("Gallery files:", galleryFiles);

        await updateCity(id, payload as any);

        showToast({
          variant: "success",
          title: "Updated",
          message: "City updated successfully.",
        });
      }

      // upload cover image (create + edit)
      if (coverFile && cityId) {
        await uploadCityCoverImage(cityId, coverFile);
      }

      // upload gallery files (only new files)
      if (galleryFiles.length > 0 && cityId) {
        await uploadCityGallery(cityId, galleryFiles);
      }

      // after all done, navigate back to city list or edit page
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

  /* ---------------------- UI ---------------------- */
  const statusOptions = [
    { value: "published", label: "Published" },
    { value: "draft", label: "Draft" },
    { value: "deleted", label: "Deleted" },
  ];

  const badgeOptions = [
    { value: "Affordable", label: "Affordable" },
    { value: "Pricey", label: "Pricey" },
  ];

  return (
    <div className="max-w-7xl mx-auto">
      {/* Gradient Header - Same style as other components */}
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

      <div className="grid lg:grid-cols-1 gap-6">
        <div className="w-full rounded-2xl border border-gray-200 bg-white p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                {errors.name && (
                  <p className="text-sm text-red-600 mt-1">{errors.name}</p>
                )}
              </div>

              <div>
                <Label>Destination *</Label>
                <Select
                  options={(destinations || [])
                    .filter((d: any) => d.status === "published") // ✅ ONLY published
                    .map((d: any) => ({
                      value: d._id,
                      label: d.name,
                    }))}
                  value={form.destination}
                  onChange={(val: string) =>
                    handleSelectChange("destination", val)
                  }
                  disabled={loading || loadingDestinations}
                />
                {errors.destination && (
                  <p className="text-sm text-red-600 mt-1">
                    {errors.destination}
                  </p>
                )}
              </div>

              <div>
                <Label>Badge</Label>
                <Select
                  options={badgeOptions}
                  value={form.badge}
                  onChange={(val: any) => handleSelectChange("badge", val)}
                  disabled={loading}
                />
              </div>

              <div>
                <Label>Status</Label>
                <Select
                  options={statusOptions}
                  value={form.status}
                  onChange={(val: any) => handleSelectChange("status", val)}
                  disabled={loading}
                />
              </div>

              <div className="md:col-span-2">
                <Label>Short Description</Label>
                <textarea
                  rows={4}
                  name="shortDescription"
                  value={form.shortDescription}
                  onChange={(e) => handleInputChange(e as any)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  disabled={loading}
                  placeholder="Enter a short description about the city"
                />
              </div>

              <div className="md:col-span-2">
                <Label>Packages</Label>

                {/* 3 packages per row */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {form.packages.map((p, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-3 items-center gap-2 rounded-lg border p-3 bg-gray-50"
                    >
                      {/* Day */}
                      <div className="text-sm font-semibold text-gray-700 text-center">
                        Day {idx + 1}
                      </div>

                      {/* Price with label */}
                      <div>
                        <Input
                          type="number"
                          min={0}
                          value={p.price}
                          onChange={(e) =>
                            updatePackage(idx, {
                              price: Number(e.target.value) || 0,
                            })
                          }
                          disabled={loading}
                          className="w-full"
                        />
                      </div>

                      {/* Remove */}
                      <Button
                        type="button"
                        onClick={() => removePackage(idx)}
                        disabled={loading}
                        variant="outline"
                        className="text-sm px-2 py-1"
                      >
                        Remove
                      </Button>
                    </div>
                  ))}
                </div>

                {/* Add package */}
                <div className="mt-3 flex items-center gap-3">
                  <Button
                    type="button"
                    onClick={addPackage}
                    disabled={loading || form.packages.length >= MAX_DAYS}
                    className="px-4 py-2"
                  >
                    {form.packages.length >= MAX_DAYS
                      ? "Max 14 Days Reached"
                      : "Add Package"}
                  </Button>

                  <span className="text-xs text-gray-500">
                    Maximum {MAX_DAYS} days allowed
                  </span>
                </div>
              </div>

              <div className="md:col-span-2">
                <Label>Cover Image</Label>
                <FileInput
                  ref={coverInputRef}
                  onChange={handleCoverFile}
                  disabled={loading}
                />
                {coverPreview && (
                  <div className="relative mt-4 w-48">
                    <div className="aspect-[4/3] overflow-hidden rounded-xl border shadow-sm bg-gray-50">
                      <img
                        src={coverPreview}
                        alt="Cover Preview"
                        className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                      />
                    </div>

                    {/* Overlay Replace Button */}
                    <label className="absolute bottom-2 right-2 cursor-pointer rounded-lg bg-black/70 px-3 py-1 text-xs text-white hover:bg-black">
                      Change
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleFileChange}
                        disabled={loading}
                      />
                    </label>
                  </div>
                )}
              </div>

              <div className="md:col-span-2">
                <Label>Gallery (multiple)</Label>
                <FileInput
                  ref={galleryInputRef}
                  multiple
                  onChange={handleGalleryFiles}
                  disabled={loading}
                />

                <div className="mt-3 flex flex-wrap gap-3">
                  {/* Existing gallery from DB */}
                  {existingGallery.map((g, idx) => (
                    <ImagePreview
                      key={`existing-${idx}`}
                      src={`${import.meta.env.VITE_API_URL}${g.url}`}
                      onRemove={() => removeExistingGalleryAt(idx)}
                      disabled={loading}
                    />
                  ))}

                  {/* Newly selected gallery images */}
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
                      ></circle>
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
