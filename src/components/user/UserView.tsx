// src/components/user/UserView.tsx
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getUserById, User } from "../../api/user.api";
import { useToast } from "../../context/ToastContext";
import Badge from "../ui/badge/Badge";
import Button from "../ui/button/Button";
import { UserIcon } from "../../icons";
import { Eye } from "lucide-react";

export default function UserView() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;

    const fetchUser = async () => {
      try {
        setLoading(true);
        const data = await getUserById(id);
        setUser(data);
      } catch (error) {
        console.error("Failed to fetch user:", error);
        showToast({
          variant: "error",
          title: "Error",
          message: "Failed to load user details.",
        });
        navigate("/admin-dashboard/users");
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [id, navigate, showToast]);

  // Role color mapping
  const roleColor = (role?: string) => {
    switch (role) {
      case "SuperAdmin":
        return "success";
      case "Admin":
        return "warning";
      case "Staff":
        return "primary";
      default:
        return "primary";
    }
  };

  // Status color mapping
  const statusColor = (status?: string) => {
    switch (status) {
      case "active":
        return "success";
      case "inactive":
        return "warning";
      case "deleted":
        return "error";
      default:
        return "primary";
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto py-12">
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
          <span className="ml-3 text-gray-600">Loading user details...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-7xl mx-auto py-12">
        <div className="text-center text-gray-500">User not found</div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      {/* Gradient Header */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-6 mb-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 rounded-lg bg-blue-100">
            <Eye className="w-6 h-6 text-blue-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900">User Details</h2>
        </div>
        <p className="text-gray-600">
          View detailed information about this user.
        </p>
      </div>

      <div className="grid lg:grid-cols-1 gap-6">
        <div className="w-full rounded-2xl border border-gray-200 bg-white px-6 py-6 dark:border-gray-800 dark:bg-white/[0.03]">
          {/* Profile Image Section */}
          <div className="flex flex-col items-center sm:flex-row sm:items-start gap-6 mb-8">
            <div className="flex-shrink-0">
              {user.profileImage ? (
                <img
                  src={`${import.meta.env.VITE_API_URL}${user.profileImage}`}
                  alt={user.fullName}
                  className="h-24 w-24 rounded-full object-cover border-2 border-gray-200"
                  onError={(e) => {
                    // Fallback to default if image fails to load
                    (e.target as HTMLImageElement).src =
                      "/uploads/defaults/profile-image.webp";
                  }}
                />
              ) : (
                <div className="h-24 w-24 rounded-full bg-gray-200 flex items-center justify-center border-2 border-gray-300">
                  <UserIcon className="w-12 h-12 text-gray-500" />
                </div>
              )}
            </div>
            <div className="text-center sm:text-left">
              <h3 className="text-2xl font-bold text-gray-900">
                {user.fullName}
              </h3>
              <p className="text-gray-600">{user.email}</p>
              <div className="flex flex-wrap gap-2 mt-2 justify-center sm:justify-start">
                <Badge color={roleColor(user.role)} size="sm">
                  {user.role}
                </Badge>
                <Badge color={statusColor(user.status)} size="sm">
                  {user.status}
                </Badge>
              </div>
            </div>
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* User ID */}
            <div className="border-b border-gray-100 pb-3">
              <p className="text-sm text-gray-500 mb-1">User ID</p>
              <p className="text-base font-medium text-gray-900">
                {user.userId || "—"}
              </p>
            </div>

            {/* Full Name */}
            <div className="border-b border-gray-100 pb-3">
              <p className="text-sm text-gray-500 mb-1">Full Name</p>
              <p className="text-base font-medium text-gray-900">
                {user.fullName}
              </p>
            </div>

            {/* Email */}
            <div className="border-b border-gray-100 pb-3">
              <p className="text-sm text-gray-500 mb-1">Email</p>
              <p className="text-base font-medium text-gray-900 break-all">
                {user.email}
              </p>
            </div>

            {/* Phone */}
            <div className="border-b border-gray-100 pb-3">
              <p className="text-sm text-gray-500 mb-1">Phone</p>
              <p className="text-base font-medium text-gray-900">
                {user.phone || "—"}
              </p>
            </div>

            {/* Role */}
            <div className="border-b border-gray-100 pb-3">
              <p className="text-sm text-gray-500 mb-1">Role</p>
              <Badge color={roleColor(user.role)}>{user.role}</Badge>
            </div>

            {/* Status */}
            <div className="border-b border-gray-100 pb-3">
              <p className="text-sm text-gray-500 mb-1">Status</p>
              <Badge color={statusColor(user.status)}>{user.status}</Badge>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-8 flex justify-end gap-3 border-t pt-6">
            <Button
              type="button"
              onClick={() => navigate("/admin-dashboard/users")}
              variant="outline"
              className="px-6 py-2.5"
            >
              Back to Users
            </Button>
            <Button
              type="button"
              onClick={() =>
                navigate(`/admin-dashboard/users/edit/${user._id}`)
              }
              className="px-6 py-2.5"
            >
              Edit User
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
