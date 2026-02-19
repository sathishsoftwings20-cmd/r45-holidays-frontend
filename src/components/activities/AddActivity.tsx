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
import { TaskIcon, PencilIcon } from "../../icons";

import { getAllCities } from "../../api/cities.api";
import { getCurrencyConfig } from "../../api/currency.api";
import {
  createActivity,
  getActivityById,
  updateActivity,
  uploadActivityCoverImage,
  uploadActivityGallery,
  deleteActivityGalleryImage,
  GalleryImage,
  Transfer,
} from "../../api/activities.api";

/* =========================
   Types
========================= */

type Badge = "Half Day" | "Full Day" | "Overnight" | "Qurate Day";
type Status = "draft" | "published" | "deleted";

type FormActivity = {
  name: string;
  city: string;
  badge: Badge;
  status: Status;
  price: number;
  startTime?: string;
  description?: string;
  inclusion: string[];
  exclusion: string[];
  transfer: Transfer[]; // INR only, USD preview computed live
};

/* =========================
   Defaults
========================= */

const defaultForm: FormActivity = {
  name: "",
  city: "",
  badge: "Qurate Day",
  status: "draft",
  price: 0,
  startTime: "",
  description: "",
  inclusion: [],
  exclusion: [],
  transfer: [],
};

/* =========================
   Component
========================= */

export default function AddActivity() {
  const { id } = useParams<{ id?: string }>();
  const isEditing = Boolean(id);

  const navigate = useNavigate();
  const { showToast } = useToast();

  const mounted = useRef(true);

  const [form, setForm] = useState<FormActivity>(defaultForm);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Currency config for preview
  const [currencyConfig, setCurrencyConfig] = useState<{
    rate: number;
    percentage: number;
  }>({
    rate: 0.012,
    percentage: 0,
  });

  /* -------------------------
     Cities dropdown
  --------------------------*/
  const [cities, setCities] = useState<any[]>([]);
  const [loadingCities, setLoadingCities] = useState(false);

  /* -------------------------
     Cover image
  --------------------------*/
  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);

  /* -------------------------
     Gallery
  --------------------------*/
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const [galleryFiles, setGalleryFiles] = useState<File[]>([]);
  const [galleryPreviews, setGalleryPreviews] = useState<string[]>([]);
  const [existingGallery, setExistingGallery] = useState<GalleryImage[]>([]);

  /* -------------------------
     Inclusion / Exclusion
  --------------------------*/
  const [inclusionInput, setInclusionInput] = useState("");
  const [exclusionInput, setExclusionInput] = useState("");

  /* =========================
     Effects
  ========================= */

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (coverPreview?.startsWith("blob:")) URL.revokeObjectURL(coverPreview);
      galleryPreviews.forEach((u) => {
        if (u.startsWith("blob:")) URL.revokeObjectURL(u);
      });
    };
  }, [coverPreview, galleryPreviews]);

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

  // Load cities
  useEffect(() => {
    (async () => {
      setLoadingCities(true);
      try {
        const data = await getAllCities();
        setCities(data.filter((c) => c.status === "published"));
      } catch (err) {
        console.error("Failed to load cities", err);
      } finally {
        setLoadingCities(false);
      }
    })();
  }, []);

  // Load activity if edit
  useEffect(() => {
    if (!id) return;

    (async () => {
      setLoading(true);
      try {
        const activity = await getActivityById(id);

        setForm({
          name: activity.name,
          city:
            typeof activity.city === "object"
              ? activity.city._id
              : String(activity.city),
          badge: activity.badge,
          status: activity.status,
          price: activity.price,
          startTime: activity.startTime || "",
          description: activity.description || "",
          inclusion: Array.isArray(activity.inclusion)
            ? activity.inclusion
            : [],
          exclusion: Array.isArray(activity.exclusion)
            ? activity.exclusion
            : [],
          transfer: Array.isArray(activity.transfer)
            ? activity.transfer.map((t) => ({
                type: t.type,
                vehicleType: t.vehicleType,
                price: t.price,
              }))
            : [],
        });

        if (activity.coverImage) {
          const url = `${import.meta.env.VITE_API_URL}${activity.coverImage}`;
          setCoverPreview(url);
        }

        setExistingGallery(activity.gallery ?? []);
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
      } catch (err) {
        showToast({
          variant: "error",
          title: "Error",
          message: "Failed to load activity",
        });
      } finally {
        setLoading(false);
      }
    })();
  }, [id, showToast]);

  /* =========================
     Handlers
  ========================= */

  const setField = (patch: Partial<FormActivity>) => {
    setForm((prev) => ({ ...prev, ...patch }));
  };

  // Compute USD preview using live rate + admin percentage
  const computeUSDPreview = (inr: number) => {
    const usd = inr * currencyConfig.rate;
    const final = usd * (1 + currencyConfig.percentage / 100);
    return final.toFixed(2);
  };

  /* Cover */
  const handleCoverFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;

    if (coverPreview?.startsWith("blob:")) URL.revokeObjectURL(coverPreview);
    const url = URL.createObjectURL(f);
    setCoverFile(f);
    setCoverPreview(url);
    if (coverInputRef.current) coverInputRef.current.value = "";
  };

  /* Gallery */
  const handleGalleryFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;

    const urls = files.map((f) => URL.createObjectURL(f));

    setGalleryFiles((p) => [...p, ...files]);
    setGalleryPreviews((p) => [...p, ...urls]);

    if (galleryInputRef.current) galleryInputRef.current.value = "";
  };

  const removeNewGalleryAt = (i: number) => {
    const url = galleryPreviews[i];
    if (url?.startsWith("blob:")) URL.revokeObjectURL(url);
    setGalleryFiles((p) => p.filter((_, idx) => idx !== i));
    setGalleryPreviews((p) => p.filter((_, idx) => idx !== i));
  };

  const removeExistingGalleryAt = async (index: number) => {
    if (!id) return;
    try {
      const updatedGallery = await deleteActivityGalleryImage(id, index);
      setExistingGallery(updatedGallery);
      showToast({
        variant: "success",
        title: "Removed",
        message: "Gallery image deleted",
      });
    } catch (err: unknown) {
      let msg = "Delete failed";
      if (axios.isAxiosError(err)) {
        msg =
          (err.response as any)?.data?.message ||
          (err.response as any)?.data?.error ||
          err.message;
      } else if (err instanceof Error) msg = err.message;
      showToast({ variant: "error", title: "Error", message: msg });
    }
  };

  const addInclusion = () => {
    const value = inclusionInput.trim();
    if (!value) return;
    setForm((p) => ({ ...p, inclusion: [...p.inclusion, value] }));
    setInclusionInput("");
  };

  const removeInclusion = (index: number) => {
    setForm((p) => ({
      ...p,
      inclusion: p.inclusion.filter((_, i) => i !== index),
    }));
  };

  const addExclusion = () => {
    const value = exclusionInput.trim();
    if (!value) return;
    setForm((p) => ({ ...p, exclusion: [...p.exclusion, value] }));
    setExclusionInput("");
  };

  const removeExclusion = (index: number) => {
    setForm((p) => ({
      ...p,
      exclusion: p.exclusion.filter((_, i) => i !== index),
    }));
  };

  /* ---------------------- Transfer management ---------------------- */
  const MAX_DAYS = 14;
  const addTransfer = () => {
    setForm((prev) => {
      if ((prev.transfer?.length ?? 0) >= MAX_DAYS) return prev;
      const existing = prev.transfer ?? [];
      const defaultPrice = existing.length
        ? Number(existing[existing.length - 1].price || 0)
        : 0;
      const newTransfer: Transfer = {
        type: "Airport Pickup",
        vehicleType: "Sedan",
        price: defaultPrice,
      };
      return { ...prev, transfer: [...existing, newTransfer] };
    });
  };

  const updateTransfer = (idx: number, patch: Partial<Transfer>) => {
    setForm((prev) => {
      const tr = (prev.transfer ?? []).slice();
      tr[idx] = { ...tr[idx], ...patch } as Transfer;
      return { ...prev, transfer: tr };
    });
  };

  const removeTransfer = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      transfer: (prev.transfer ?? []).filter((_, i) => i !== idx),
    }));
  };

  /* =========================
     Validation
  ========================= */

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = "Name required";
    if (!form.city) errs.city = "City required";

    (form.transfer ?? []).forEach((t, i) => {
      if (typeof t.price !== "number" || t.price < 0) {
        errs[`transfer.${i}.price`] = "Price must be >= 0";
      }
    });

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  /* =========================
     Submit
  ========================= */

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || loading) return;

    setLoading(true);
    try {
      let activityId = id;

      const payload: any = {
        name: form.name,
        city: form.city,
        badge: form.badge,
        status: form.status,
        price: form.price,
        startTime: form.startTime,
        description: form.description,
        inclusion: form.inclusion,
        exclusion: form.exclusion,
        transfer: form.transfer,
      };

      if (!id) {
        const created = await createActivity(payload);
        activityId = created._id;
        showToast({
          variant: "success",
          title: "Created",
          message: "Activity created",
        });
      } else {
        await updateActivity(id, payload);
        showToast({
          variant: "success",
          title: "Updated",
          message: "Activity updated",
        });
      }

      if (coverFile && activityId) {
        await uploadActivityCoverImage(activityId, coverFile);
      }
      if (galleryFiles.length && activityId) {
        await uploadActivityGallery(activityId, galleryFiles);
      }

      navigate("/admin-dashboard/activities");
    } catch (err: unknown) {
      let msg = "Something went wrong";
      if (axios.isAxiosError(err)) {
        msg =
          (err.response as any)?.data?.message ||
          (err.response as any)?.data?.error ||
          err.message;
      } else if (err instanceof Error) msg = err.message;
      showToast({ variant: "error", title: "Error", message: msg });
    } finally {
      if (mounted.current) setLoading(false);
    }
  };

  /* =========================
     UI
  ========================= */

  const statusOptions = [
    { value: "published", label: "Published" },
    { value: "draft", label: "Draft" },
    { value: "deleted", label: "Deleted" },
  ];

  const badgeOptions = [
    { value: "Half Day", label: "Half Day" },
    { value: "Full Day", label: "Full Day" },
    { value: "Overnight", label: "Overnight" },
    { value: "Qurate Day", label: "Qurate Day" },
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

  return (
    <div className="max-w-7xl mx-auto">
      {/* Gradient Header */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-6 mb-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 rounded-lg bg-blue-100">
            {isEditing ? (
              <PencilIcon className="w-6 h-6 text-blue-600" />
            ) : (
              <TaskIcon className="w-6 h-6 text-blue-600" />
            )}
          </div>
          <h2 className="text-2xl font-bold text-gray-900">
            {isEditing ? "Edit Activity" : "Create New Activity"}
          </h2>
        </div>
        <p className="text-gray-600">
          {isEditing
            ? "Update activity details, images, and gallery."
            : "Create a new activity with pricing, images, and inclusions/exclusions."}
        </p>
      </div>

      <div className="grid lg:grid-cols-1 gap-6">
        <div className="w-full rounded-2xl border border-gray-200 bg-white p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Name */}
              <div>
                <Label>Name *</Label>
                <Input
                  value={form.name}
                  onChange={(e) => setField({ name: e.target.value })}
                  disabled={loading}
                  placeholder="Enter activity name"
                  error={!!errors.name}
                />
                {errors.name && (
                  <p className="text-sm text-red-600 mt-1">{errors.name}</p>
                )}
              </div>

              {/* City */}
              <div>
                <Label>City *</Label>
                <Select
                  value={form.city}
                  options={cities.map((c) => ({ value: c._id, label: c.name }))}
                  onChange={(v: string) => setField({ city: v })}
                  disabled={loadingCities}
                />
                {errors.city && (
                  <p className="text-sm text-red-600 mt-1">{errors.city}</p>
                )}
              </div>

              {/* Badge */}
              <div>
                <Label>Badge</Label>
                <Select
                  value={form.badge}
                  options={badgeOptions}
                  onChange={(v: any) => setField({ badge: v })}
                  disabled={loading}
                />
              </div>

              {/* Status */}
              <div>
                <Label>Status</Label>
                <Select
                  value={form.status}
                  options={statusOptions}
                  onChange={(v: any) => setField({ status: v })}
                  disabled={loading}
                />
              </div>

              {/* Price (INR) */}
              <div>
                <div className="flex items-center justify-between">
                  <Label>Price (INR) *</Label>
                  <span className="text-xs text-gray-500">
                    ≈ ${computeUSDPreview(form.price)} USD
                  </span>
                </div>
                <Input
                  type="number"
                  value={form.price}
                  onChange={(e) =>
                    setField({ price: Number(e.target.value || 0) })
                  }
                  disabled={loading}
                  placeholder="Enter price"
                  error={!!errors.price}
                />
                {errors.price && (
                  <p className="text-sm text-red-600 mt-1">{errors.price}</p>
                )}
              </div>

              {/* Start Time */}
              <div>
                <Label>Start Time</Label>
                <Input
                  type="text"
                  placeholder="e.g. 08:30 AM or Full day"
                  value={form.startTime}
                  onChange={(e) => setField({ startTime: e.target.value })}
                  disabled={loading}
                />
              </div>

              {/* Description */}
              <div className="md:col-span-2">
                <Label>Description</Label>
                <textarea
                  className="w-full border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  rows={4}
                  value={form.description}
                  onChange={(e) => setField({ description: e.target.value })}
                  disabled={loading}
                  placeholder="Enter activity description"
                />
              </div>

              {/* Inclusion / Exclusion */}
              <div className="md:col-span-2 grid md:grid-cols-2 gap-4">
                {/* Inclusion */}
                <div>
                  <Label>Inclusion</Label>
                  <div className="flex gap-2 mb-2">
                    <Input
                      value={inclusionInput}
                      placeholder="Add inclusion (e.g., Guide, Transport)"
                      onChange={(e) => setInclusionInput(e.target.value)}
                      onKeyDown={(e) =>
                        e.key === "Enter" &&
                        (e.preventDefault(), addInclusion())
                      }
                      disabled={loading}
                    />
                    <Button
                      type="button"
                      onClick={addInclusion}
                      disabled={loading}
                      className="px-4"
                    >
                      +
                    </Button>
                  </div>
                  <ul className="mt-2 space-y-2">
                    {form.inclusion.map((item, i) => (
                      <li
                        key={i}
                        className="flex justify-between items-center bg-gray-100 px-3 py-2 rounded-lg"
                      >
                        <span>{item}</span>
                        <button
                          type="button"
                          onClick={() => removeInclusion(i)}
                          className="text-red-600 font-bold hover:text-red-800"
                          disabled={loading}
                        >
                          ×
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Exclusion */}
                <div>
                  <Label>Exclusion</Label>
                  <div className="flex gap-2 mb-2">
                    <Input
                      value={exclusionInput}
                      placeholder="Add exclusion (e.g., Food, Tips)"
                      onChange={(e) => setExclusionInput(e.target.value)}
                      onKeyDown={(e) =>
                        e.key === "Enter" &&
                        (e.preventDefault(), addExclusion())
                      }
                      disabled={loading}
                    />
                    <Button
                      type="button"
                      onClick={addExclusion}
                      disabled={loading}
                      className="px-4"
                    >
                      +
                    </Button>
                  </div>
                  <ul className="mt-2 space-y-2">
                    {form.exclusion.map((item, i) => (
                      <li
                        key={i}
                        className="flex justify-between items-center bg-gray-100 px-3 py-2 rounded-lg"
                      >
                        <span>{item}</span>
                        <button
                          type="button"
                          onClick={() => removeExclusion(i)}
                          className="text-red-600 font-bold hover:text-red-800"
                          disabled={loading}
                        >
                          ×
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Transfers Section */}
              <div className="md:col-span-2">
                <Label>Transfers</Label>
                <div className="grid grid-cols-1 gap-3">
                  {(form.transfer ?? []).map((t, idx) => (
                    <div
                      key={idx}
                      className="relative rounded-xl border bg-gray-50 p-4 space-y-3"
                    >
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
                            onChange={(val: any) =>
                              updateTransfer(idx, { type: val })
                            }
                            disabled={loading}
                          />
                        </div>
                        <div>
                          <Label className="text-xs">Vehicle</Label>
                          <Select
                            options={vehicleTypeOptions}
                            value={t.vehicleType}
                            onChange={(val: any) =>
                              updateTransfer(idx, { vehicleType: val })
                            }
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
                              updateTransfer(idx, {
                                price: Number(e.target.value) || 0,
                              })
                            }
                            disabled={loading}
                          />
                          {errors[`transfer.${idx}.price`] && (
                            <p className="text-xs text-red-600">
                              {errors[`transfer.${idx}.price`]}
                            </p>
                          )}
                        </div>
                        <div>
                          <Label className="text-xs">USD (approx)</Label>
                          <div className="text-sm">
                            ${computeUSDPreview(t.price)}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                  <div className="mt-2">
                    <Button
                      type="button"
                      onClick={addTransfer}
                      disabled={
                        loading || (form.transfer?.length ?? 0) >= MAX_DAYS
                      }
                    >
                      Add Transfer
                    </Button>
                    <span className="text-xs text-gray-500 ml-3">
                      Add common transport charges (pickup, drop, local,
                      intercity)
                    </span>
                  </div>
                </div>
              </div>

              {/* Cover Image */}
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

              {/* Gallery */}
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
                  "Update Activity"
                ) : (
                  "Create Activity"
                )}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
