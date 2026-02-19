// src/components/user/UserForm.tsx
import React, { useEffect, useRef, useState } from "react";
import { getUserById } from "../../api/user.api";
import api from "../../api/api";
import Label from "../ui/form/Label";
import Input from "../ui/form/InputField";
import Button from "../ui/button/Button";
import Select from "../ui/form/Select";
import { useToast } from "../../context/ToastContext";
import { EyeCloseIcon, EyeIcon, UserIcon, PencilIcon } from "../../icons";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import FileInput from "../ui/form/FileInput";
import PhoneInput from "../ui/form/PhoneInput";

/* ---------------------- Types ---------------------- */
type FormUser = {
  fullName: string;
  email: string;
  phone?: string;
  password?: string;
  passwordConfirm?: string;
  role: "SuperAdmin" | "Admin" | "Staff" | "User";
  status: "active" | "inactive" | "deleted";
};

type Errors = {
  fullName?: string;
  email?: string;
  phone?: string;
  password?: string;
  passwordConfirm?: string;
};

// Separate types for create and update payloads
type CreateUserPayload = {
  fullName: string;
  email: string;
  phone?: string;
  role: "SuperAdmin" | "Admin" | "Staff" | "User";
  status: "active" | "inactive" | "deleted";
  password: string;
};

type UpdateUserPayload = {
  fullName: string;
  email: string;
  phone?: string;
  role: "SuperAdmin" | "Admin" | "Staff" | "User";
  status: "active" | "inactive" | "deleted";
  password?: string;
};

/* ---------------------- Defaults ---------------------- */
const defaultForm: FormUser = {
  fullName: "",
  email: "",
  phone: "",
  password: "",
  passwordConfirm: "",
  role: "User",
  status: "active",
};

/* ===================== Component ===================== */
export default function UserRegister() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const mounted = useRef(true);

  const [user, setUser] = useState<FormUser>(defaultForm);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [profileImage, setProfileImage] = useState<File | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  // Handle input changes
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;

    setUser((prev) => ({
      ...prev,
      [name]: value,
    }));

    // Clear error for this field when user starts typing
    if (errors[name as keyof Errors]) {
      setErrors((prev) => ({
        ...prev,
        [name]: undefined,
      }));
    }
  };

  // Handle role change for Select component
  const handleRoleSelectChange = (value: string) => {
    setUser((prev) => ({
      ...prev,
      role: value as FormUser["role"],
    }));
  };
  // Handle status change for Select component
  const handleStatusSelectChange = (value: string) => {
    setUser((prev) => ({
      ...prev,
      status: value as FormUser["status"],
    }));
  };

  // Handle profile image change
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (previewImage) {
      try {
        URL.revokeObjectURL(previewImage);
      } catch {
        /* ignore */
      }
    }

    setProfileImage(file);
    setPreviewImage(URL.createObjectURL(file));
  };

  // load user for edit
  useEffect(() => {
    if (!id) return;

    setIsEditing(true);

    let cancelled = false;
    (async () => {
      try {
        const data = await getUserById(id);
        if (cancelled) return;

        setUser({
          fullName: data.fullName || "",
          email: data.email || "",
          phone: data.phone || "",
          role: (data.role as FormUser["role"]) || "User",
          status: (data.status as FormUser["status"]) || "active",
          password: "",
          passwordConfirm: "",
        });

        // SHOW EXISTING PROFILE IMAGE
        if (data.profileImage) {
          setPreviewImage(
            `${import.meta.env.VITE_API_URL}${data.profileImage}`,
          );
        }
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
      } catch (error) {
        showToast({
          variant: "error",
          title: "Error",
          message: "Failed to load user",
        });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [id, showToast]);

  // Mount cleanup
  useEffect(() => {
    return () => {
      mounted.current = false;
      // revoke any object URL created for preview
      if (previewImage) {
        try {
          URL.revokeObjectURL(previewImage);
        } catch {
          /* ignore */
        }
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Validation
  const validate = (): Errors => {
    const newErrors: Errors = {};

    // Full name
    if (!user.fullName?.trim()) {
      newErrors.fullName = "Full name is required";
    }

    // Email
    if (!user.email?.trim()) {
      newErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user.email.trim())) {
      newErrors.email = "Email is invalid";
    }
    // Phone
    if (!user.phone?.trim()) {
      newErrors.phone = "Phone number is required";
    } else if (!/^\+\d{10,15}$/.test(user.phone)) {
      newErrors.phone = "Phone number is invalid";
    }

    // Password rules
    if (!id) {
      // CREATE
      if (!user.password) {
        newErrors.password = "Password is required";
      } else if (user.password.length < 6) {
        newErrors.password = "Password must be at least 6 characters";
      }

      if (!user.passwordConfirm) {
        newErrors.passwordConfirm = "Confirm password is required";
      } else if (user.password !== user.passwordConfirm) {
        newErrors.passwordConfirm = "Passwords do not match";
      }
    } else {
      // UPDATE
      if (user.password && user.password.length < 6) {
        newErrors.password = "Password must be at least 6 characters";
      }

      if (user.password && user.password !== user.passwordConfirm) {
        newErrors.passwordConfirm = "Passwords do not match";
      }
    }

    setErrors(newErrors);
    return newErrors;
  };

  // Submit handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const validationErrors = validate();

    if (Object.keys(validationErrors).length > 0) {
      showToast({
        variant: "error",
        title: "Validation Error",
        message: Object.values(validationErrors).join("\n"),
      });
      return;
    }

    setLoading(true);

    try {
      let createdUserId: string | null = null;

      if (id) {
        // UPDATE
        const payload: UpdateUserPayload = {
          fullName: user.fullName.trim(),
          email: user.email.trim(),
          phone: user.phone?.trim(),
          role: user.role,
          status: user.status,
        };

        if (user.password?.trim()) {
          payload.password = user.password;
        }

        await api.put(`/users/${id}`, payload);

        showToast({
          variant: "success",
          title: "Updated",
          message: "User updated successfully.",
        });

        createdUserId = id;
      } else {
        // CREATE
        const payload: CreateUserPayload = {
          fullName: user.fullName.trim(),
          email: user.email.trim(),
          phone: user.phone?.trim(),
          role: user.role,
          status: user.status,
          password: user.password!,
        };

        const res = await api.post(`/users`, payload);
        createdUserId = res.data?.user?._id || res.data?.userId;

        showToast({
          variant: "success",
          title: "Created",
          message: "User created successfully.",
        });
      }

      // Upload profile image
      if (profileImage && createdUserId) {
        try {
          const fd = new FormData();
          fd.append("profileImage", profileImage);
          await api.post(`/users/${createdUserId}/profile-image`, fd, {
            headers: { "Content-Type": "multipart/form-data" },
          });
          showToast({
            variant: "success",
            title: "Uploaded",
            message: "Profile image uploaded.",
          });
        } catch {
          showToast({
            variant: "error",
            title: "Upload failed",
            message: "Profile image upload failed.",
          });
        }
      }

      setLoading(false);
      navigate("/admin-dashboard/users");
    } catch (error: unknown) {
      let msg = "Something went wrong";

      if (axios.isAxiosError(error)) {
        msg = error.response?.data?.message || msg;
      } else if (error instanceof Error) {
        msg = error.message;
      }

      showToast({
        variant: "error",
        title: "Error",
        message: msg,
      });

      setLoading(false);
    }
  };

  // Role options
  const roleOptions = [
    { value: "Staff", label: "Staff" },
    { value: "Admin", label: "Admin" },
    { value: "User", label: "User" },
  ];

  const statusOptions = [
    { value: "active", label: "Active" },
    { value: "inactive", label: "Inactive" },
    { value: "deleted", label: "Deleted" },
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
              <UserIcon className="w-6 h-6 text-blue-600" />
            )}
          </div>

          <h2 className="text-2xl font-bold text-gray-900">
            {isEditing ? "Edit User" : "Create New User"}
          </h2>
        </div>

        <p className="text-gray-600">
          {isEditing
            ? "Update user information, permissions, and status. Password can be updated if needed."
            : "Create a new user account with appropriate role and permissions."}
        </p>
      </div>

      <div className="grid lg:grid-cols-1 gap-6">
        <div className="w-full rounded-2xl border border-gray-200 bg-white px-4 pb-3 pt-4 dark:border-gray-800 dark:bg-white/[0.03] sm:px-6 overflow-hidden">
          <form onSubmit={handleSubmit} className="space-y-6 w-full">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {/* Full Name */}
              <div>
                <Label htmlFor="fullName">
                  Full Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="fullName"
                  name="fullName"
                  value={user.fullName}
                  onChange={handleChange}
                  error={!!errors.fullName}
                  placeholder="Enter full name"
                  disabled={loading}
                />
                {errors.fullName && (
                  <div className="text-sm text-red-600 mt-1">
                    {errors.fullName}
                  </div>
                )}
              </div>

              {/* Role */}
              <div>
                <Label htmlFor="role">Role</Label>
                <Select
                  options={roleOptions}
                  value={user.role}
                  onChange={handleRoleSelectChange}
                  className="w-full h-10 rounded-lg border border-gray-300 px-3 text-sm"
                  disabled={loading}
                />
              </div>
              {/* Status */}
              <div>
                <Label htmlFor="status">Status</Label>
                <Select
                  options={statusOptions}
                  value={user.status}
                  onChange={handleStatusSelectChange}
                  className="w-full h-10 rounded-lg border border-gray-300 px-3 text-sm"
                  disabled={loading}
                />
              </div>
              {/* Phone */}
              <div>
                <Label>
                  Phone <span className="text-red-500">*</span>
                </Label>

                <PhoneInput
                  defaultCountry="IN"
                  value={user.phone || ""}
                  onChange={(val) =>
                    setUser((prev) => ({ ...prev, phone: val }))
                  }
                />
                {errors.phone && (
                  <div className="text-sm text-red-600 mt-1">
                    {errors.phone}
                  </div>
                )}
              </div>

              {/* Email */}
              <div>
                <Label htmlFor="email">
                  Email <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  value={user.email}
                  onChange={handleChange}
                  error={!!errors.email}
                  placeholder="Enter email address"
                  disabled={loading}
                />
                {errors.email && (
                  <div className="text-sm text-red-600 mt-1">
                    {errors.email}
                  </div>
                )}
              </div>

              {/* Password */}
              <div>
                <Label htmlFor="password">
                  Password{" "}
                  {isEditing ? (
                    "(Optional)"
                  ) : (
                    <span className="text-red-500">*</span>
                  )}
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    name="password"
                    placeholder={
                      isEditing
                        ? "Leave blank to keep current password"
                        : "Enter password"
                    }
                    type={showPassword ? "text" : "password"}
                    value={user.password || ""}
                    onChange={handleChange}
                    error={!!errors.password}
                    disabled={loading}
                  />
                  <span
                    onClick={() => !loading && setShowPassword(!showPassword)}
                    className={`absolute z-30 -translate-y-1/2 cursor-pointer right-4 top-1/2 ${
                      loading ? "cursor-not-allowed opacity-50" : ""
                    }`}
                  >
                    {showPassword ? (
                      <EyeIcon className="fill-gray-500 dark:fill-gray-400 size-5" />
                    ) : (
                      <EyeCloseIcon className="fill-gray-500 dark:fill-gray-400 size-5" />
                    )}
                  </span>
                </div>
                {errors.password && (
                  <div className="text-sm text-red-600 mt-1">
                    {errors.password}
                  </div>
                )}
                {!isEditing && (
                  <p className="text-xs text-gray-500 mt-1">
                    Must be at least 6 characters
                  </p>
                )}
              </div>

              {/* Confirm Password */}
              <div>
                <Label htmlFor="passwordConfirm">
                  Confirm Password{" "}
                  {isEditing ? (
                    "(Optional)"
                  ) : (
                    <span className="text-red-500">*</span>
                  )}
                </Label>
                <div className="relative">
                  <Input
                    id="passwordConfirm"
                    name="passwordConfirm"
                    placeholder={
                      isEditing
                        ? "Leave blank to keep current password"
                        : "Confirm password"
                    }
                    type={showConfirmPassword ? "text" : "password"}
                    value={user.passwordConfirm || ""}
                    onChange={handleChange}
                    error={!!errors.passwordConfirm}
                    disabled={loading}
                  />
                  <span
                    onClick={() =>
                      !loading && setShowConfirmPassword(!showConfirmPassword)
                    }
                    className={`absolute z-30 -translate-y-1/2 cursor-pointer right-4 top-1/2 ${
                      loading ? "cursor-not-allowed opacity-50" : ""
                    }`}
                  >
                    {showConfirmPassword ? (
                      <EyeIcon className="fill-gray-500 dark:fill-gray-400 size-5" />
                    ) : (
                      <EyeCloseIcon className="fill-gray-500 dark:fill-gray-400 size-5" />
                    )}
                  </span>
                </div>

                {errors.passwordConfirm && (
                  <div className="text-sm text-red-600 mt-1">
                    {errors.passwordConfirm}
                  </div>
                )}
              </div>

              {/* Profile Image Upload */}
              <div className="md:col-span-2">
                <Label>Profile Image</Label>

                <FileInput
                  onChange={handleFileChange}
                  className="mt-2 block w-full text-sm file:mr-4 file:rounded-md file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-blue-700 hover:file:bg-blue-100"
                />

                {previewImage && (
                  <img
                    src={previewImage}
                    alt="Preview"
                    className="mt-3 h-24 w-24 rounded-full object-cover border"
                  />
                )}
              </div>

              {/* Submit Button */}
              <div className="md:col-span-2 pt-4 border-t border-gray-200">
                <div className="flex justify-end space-x-3">
                  <Button
                    type="button"
                    onClick={() => navigate(-1)}
                    className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                    disabled={loading}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={loading}
                    className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  >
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
                      "Update User"
                    ) : (
                      "Create User"
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
