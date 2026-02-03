// src/components/user/UserForm.tsx
import React, { useEffect, useState } from "react";
import { getDestinationsById } from "../../api/destination.api";
import api from "../../api/api";
import Label from "../ui/form/Label";
import Input from "../ui/form/InputField";
import Button from "../ui/button/Button";
import Select from "../ui/form/Select";
import { useToast } from "../../context/ToastContext";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import FileInput from "../ui/form/FileInput";

/* ---------------------- Types ---------------------- */
type FormDestination = {
  name: string;
  badge: "In Season" | "Honeymoon" | "Family" | "Trending";
  shortDescription?: string;
  status: "draft" | "published" | "deleted";
};

type Errors = {
  name?: string;
};

/* ---------------------- Defaults ---------------------- */
const defaultForm: FormDestination = {
  name: "",
  status: "draft",
  badge: "In Season",
  shortDescription: "",
};

/* ===================== Component ===================== */
export default function AddDestination() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [form, setForm] = useState<FormDestination>(defaultForm);
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [coverImage, setCoverImage] = useState<File | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  /* ---------------------- Handlers ---------------------- */
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;

    setForm((prev) => ({ ...prev, [name]: value }));

    if (errors[name as keyof Errors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleStatusChange = (value: string) => {
    setForm((prev) => ({
      ...prev,
      status: value as FormDestination["status"],
    }));
  };

  const handleBadgeChange = (value: string) => {
    setForm((prev) => ({
      ...prev,
      badge: value as FormDestination["badge"],
    }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (previewImage?.startsWith("blob:")) {
      URL.revokeObjectURL(previewImage);
    }

    setCoverImage(file);
    setPreviewImage(URL.createObjectURL(file));
  };

  /* ---------------------- Load for Edit ---------------------- */
  useEffect(() => {
    if (!id) return;

    setIsEditing(true);

    (async () => {
      try {
        const data = await getDestinationsById(id);

        setForm({
          name: data.name,
          status: data.status as FormDestination["status"],
          badge: data.badge as FormDestination["badge"],
          shortDescription: data.shortDescription || "",
        });

        if (data.coverImage) {
          setPreviewImage(`${import.meta.env.VITE_API_URL}${data.coverImage}`);
        }
      } catch {
        showToast({
          variant: "error",
          title: "Error",
          message: "Failed to load destination.",
        });
      }
    })();
  }, [id, showToast]);

  /* ---------------------- Validation ---------------------- */
  const validate = () => {
    const errs: Errors = {};
    if (!form.name.trim()) errs.name = "Name is required";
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
      let destinationId = id;

      // ✅ CREATE
      if (!id) {
        const res = await api.post("/destinations", {
          name: form.name.trim(),
          status: form.status,
          badge: form.badge,
          shortDescription: form.shortDescription,
        });

        destinationId = res.data.destination?._id;

        showToast({
          variant: "success",
          title: "Created",
          message: "Destination created successfully.",
        });
      }

      // ✅ UPDATE
      if (id) {
        await api.put(`/destinations/${id}`, {
          name: form.name.trim(),
          status: form.status,
          badge: form.badge,
          shortDescription: form.shortDescription,
        });

        showToast({
          variant: "success",
          title: "Updated",
          message: "Destination updated successfully.",
        });
      }

      // ✅ UPLOAD COVER IMAGE (WORKS FOR CREATE + EDIT)
      if (coverImage && destinationId) {
        const formData = new FormData();
        formData.append("coverImage", coverImage);

        await api.post(`/destinations/${destinationId}/cover-image`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      }

      navigate("/admin-dashboard/destinations");
    } catch (err) {
      let msg = "Something went wrong";

      if (axios.isAxiosError(err)) {
        msg =
          err.response?.data?.message ||
          err.response?.data?.error ||
          err.message;
      }

      showToast({
        variant: "error",
        title: "Error",
        message: msg,
      });
    } finally {
      setLoading(false);
    }
  };

  /* ---------------------- UI ---------------------- */
  const statusOptions = [
    { value: "published", label: "Published" },
    { value: "draft", label: "Draft" },
    { value: "deleted", label: "Deleted" },
  ];

  const badgeOptions = [
    { value: "In Season", label: "In Season" },
    { value: "Honeymoon", label: "Honeymoon" },
    { value: "Family", label: "Family" },
    { value: "Trending", label: "Trending" },
  ];

  return (
    <div className="w-full rounded-2xl border bg-white p-6">
      <h2 className="text-xl font-semibold mb-1">
        {isEditing ? "Edit Destination" : "Create New Destination"}
      </h2>
      <p className="text-sm text-gray-500 mb-6">
        {isEditing ? "Update destination" : "Create a new destination"}
      </p>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <Label>Destination Name *</Label>
            <Input
              name="name"
              value={form.name}
              onChange={handleChange}
              error={!!errors.name}
              disabled={loading}
            />
            {errors.name && (
              <p className="text-sm text-red-600">{errors.name}</p>
            )}
          </div>
          <div>
            <Label>Short Description</Label>
            <Input
              name="shortDescription"
              value={form.shortDescription}
              onChange={handleChange}
              disabled={loading}
            />
          </div>
          <div>
            <Label>Status</Label>
            <Select
              options={statusOptions}
              value={form.status}
              onChange={handleStatusChange}
              disabled={loading}
            />
          </div>
          <div>
            <Label>Badge</Label>
            <Select
              options={badgeOptions}
              value={form.badge}
              onChange={handleBadgeChange}
              disabled={loading}
            />
          </div>

          <div className="md:col-span-2">
            <Label>Cover Image</Label>
            <FileInput onChange={handleFileChange} />
            {previewImage && (
              <div className="relative mt-4 w-48">
                <div className="aspect-[4/3] overflow-hidden rounded-xl border shadow-sm bg-gray-50">
                  <img
                    src={previewImage}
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
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t">
          <Button type="button" onClick={() => navigate(-1)} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" disabled={loading}>
            {loading ? "Saving..." : isEditing ? "Update" : "Create"}
          </Button>
        </div>
      </form>
    </div>
  );
}
