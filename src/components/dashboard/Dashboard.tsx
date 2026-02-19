// src/components/admin/Dashboard.tsx
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useToast } from "../../context/ToastContext";
import { getAllDestinations } from "../../api/destination.api";
import { getAllCities } from "../../api/cities.api";
import { getAllActivities } from "../../api/activities.api";
import { getAllItineraries } from "../../api/itinerary.api";
import { getAllUsers } from "../../api/user.api";

// Lucide React icon imports
import {
  Globe,
  MapPin,
  Activity,
  Calendar,
  Users,
  RefreshCw,
  Table,
  Zap,
  Sparkles,
  PlusCircle,
  List,
  CheckSquare,
  UserPlus,
  Compass,
} from "lucide-react";

// Types for dashboard cards
interface StatCard {
  title: string;
  count: number;
  icon: React.ReactNode;
  color: string;
  link: string;
}

interface RecentItem {
  id: string;
  name: string;
  type: string;
  date: string;
  status?: string;
  createdAt: string; // ISO string for sorting
}

const Dashboard: React.FC = () => {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    destinations: 0,
    cities: 0,
    activities: 0,
    itineraries: 0,
    users: 0,
  });
  const [recentItems, setRecentItems] = useState<RecentItem[]>([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // Fetch all data in parallel
      const [destinations, cities, activities, itineraries, users] =
        await Promise.all([
          getAllDestinations(),
          getAllCities(),
          getAllActivities(),
          getAllItineraries(),
          getAllUsers(),
        ]);

      // Update stats
      setStats({
        destinations: destinations.length,
        cities: cities.length,
        activities: activities.length,
        itineraries: itineraries.length,
        users: users.length,
      });

      // Prepare recent items with actual creation dates
      const allItems: RecentItem[] = [
        ...destinations.map((dest) => ({
          id: dest._id,
          name: dest.name,
          type: "Destination",
          date: new Date(dest.createdAt).toLocaleDateString(),
          status: dest.status,
          createdAt: dest.createdAt,
        })),
        ...cities.map((city) => ({
          id: city._id,
          name: city.name,
          type: "City",
          date: new Date(city.createdAt).toLocaleDateString(),
          status: city.status,
          createdAt: city.createdAt,
        })),
        ...activities.map((activity) => ({
          id: activity._id,
          name: activity.name,
          type: "Activity",
          date: new Date(activity.createdAt).toLocaleDateString(),
          status: activity.status,
          createdAt: activity.createdAt,
        })),
        ...itineraries.map((itinerary) => ({
          id: itinerary._id || "",
          name: `Itinerary ${itinerary._id?.substring(0, 8) || ""}`,
          type: "Itinerary",
          date: new Date(itinerary.createdAt).toLocaleDateString(),
          status: itinerary.status,
          createdAt: itinerary.createdAt,
        })),
        ...users.map((user) => ({
          id: user._id,
          name: user.fullName,
          type: "User",
          date: new Date(user.createdAt).toLocaleDateString(),
          status: user.status,
          createdAt: user.createdAt,
        })),
      ];

      // Sort by created date (most recent first)
      allItems.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );

      // Take only 5 most recent items
      setRecentItems(allItems.slice(0, 5));
    } catch (error) {
      console.error("Failed to load dashboard data:", error);
      showToast({
        variant: "error",
        title: "Error",
        message: "Failed to load dashboard data",
      });
    } finally {
      setLoading(false);
    }
  };

  const statCards: StatCard[] = [
    {
      title: "Destinations",
      count: stats.destinations,
      icon: <Globe className="w-6 h-6" />,
      color: "bg-gradient-to-r from-blue-500 to-blue-600",
      link: "/admin-dashboard/destinations",
    },
    {
      title: "Cities",
      count: stats.cities,
      icon: <MapPin className="w-6 h-6" />,
      color: "bg-gradient-to-r from-green-500 to-green-600",
      link: "/admin-dashboard/cities",
    },
    {
      title: "Activities",
      count: stats.activities,
      icon: <Activity className="w-6 h-6" />,
      color: "bg-gradient-to-r from-purple-500 to-purple-600",
      link: "/admin-dashboard/activities",
    },
    {
      title: "Itineraries",
      count: stats.itineraries,
      icon: <Calendar className="w-6 h-6" />,
      color: "bg-gradient-to-r from-orange-500 to-orange-600",
      link: "/admin-dashboard/itineraries",
    },
    {
      title: "Users",
      count: stats.users,
      icon: <Users className="w-6 h-6" />,
      color: "bg-gradient-to-r from-pink-500 to-pink-600",
      link: "/admin-dashboard/users",
    },
  ];

  // ✅ Updated status badge function covering all entity types
  const getStatusBadge = (status?: string) => {
    switch (status) {
      case "published":
        return (
          <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded-full">
            Published
          </span>
        );
      case "draft":
        return (
          <span className="px-2 py-1 text-xs font-medium bg-yellow-100 text-yellow-800 rounded-full">
            Draft
          </span>
        );
      case "deleted":
        return (
          <span className="px-2 py-1 text-xs font-medium bg-red-100 text-red-800 rounded-full">
            Deleted
          </span>
        );
      case "confirmed":
        return (
          <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded-full">
            Confirmed
          </span>
        );
      case "booked":
        return (
          <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">
            Booked
          </span>
        );
      case "active":
        return (
          <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded-full">
            Active
          </span>
        );
      case "inactive":
        return (
          <span className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-800 rounded-full">
            Inactive
          </span>
        );
      default:
        return (
          <span className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-800 rounded-full">
            {status || "Unknown"}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            R45 Holidays Dashboard
          </h1>
          <p className="text-gray-600 mt-1">
            Welcome back! Here's what's happening with your travel business.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={fetchDashboardData}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {statCards.map((card, index) => (
          <Link
            key={index}
            to={card.link}
            className="block transform transition-transform duration-200 hover:scale-[1.02]"
          >
            <div
              className={`${card.color} rounded-2xl p-6 text-white shadow-lg`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium opacity-90">{card.title}</p>
                  <p className="text-3xl font-bold mt-2">
                    {loading ? (
                      <div className="h-8 w-16 bg-white/20 rounded animate-pulse"></div>
                    ) : (
                      card.count.toLocaleString()
                    )}
                  </p>
                </div>
                <div className="bg-white/20 p-3 rounded-full">{card.icon}</div>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Recent Activity & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Items Table */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-gray-900">
              Recent Activity
            </h2>
          </div>

          <div className="space-y-4">
            {loading ? (
              // Loading skeleton for 5 items
              Array.from({ length: 5 }).map((_, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 border-b last:border-0"
                >
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-200 rounded animate-pulse w-3/4"></div>
                    <div className="flex items-center space-x-2">
                      <div className="h-3 bg-gray-200 rounded animate-pulse w-16"></div>
                      <div className="h-3 bg-gray-200 rounded animate-pulse w-20"></div>
                    </div>
                  </div>
                  <div className="h-6 bg-gray-200 rounded-full animate-pulse w-16"></div>
                </div>
              ))
            ) : recentItems.length > 0 ? (
              // Actual recent items
              recentItems.map((item, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 border-b last:border-0 hover:bg-gray-50 rounded-lg"
                >
                  <div>
                    <Link
                      to={`/admin-dashboard/${item.type.toLowerCase()}s/${item.id}`}
                      className="font-medium text-gray-900 hover:text-blue-600 block"
                    >
                      {item.name}
                    </Link>
                    <div className="flex items-center space-x-3 mt-1">
                      <span
                        className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
                          item.type === "Destination"
                            ? "bg-blue-100 text-blue-800"
                            : item.type === "City"
                              ? "bg-green-100 text-green-800"
                              : item.type === "Activity"
                                ? "bg-purple-100 text-purple-800"
                                : item.type === "Itinerary"
                                  ? "bg-orange-100 text-orange-800"
                                  : "bg-pink-100 text-pink-800"
                        }`}
                      >
                        {item.type}
                      </span>
                      <span className="text-xs text-gray-500">{item.date}</span>
                    </div>
                  </div>
                  <div>{getStatusBadge(item.status)}</div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-gray-500">
                <Table className="w-12 h-12 mx-auto text-gray-300" />
                <p className="mt-2">No recent activity found</p>
                <p className="text-sm mt-1">
                  Start by creating your first item!
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions (unchanged) */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">
              Quick Actions
            </h2>
            <div className="grid grid-cols-2 gap-4">
              {/* Add City */}
              <Link
                to="/admin-dashboard/cities/create"
                className="p-4 bg-blue-50 border border-blue-100 rounded-xl hover:bg-blue-100 transition-colors group"
              >
                <div className="flex items-center">
                  <div className="bg-blue-100 p-2 rounded-lg group-hover:bg-blue-200">
                    <PlusCircle className="w-5 h-5 text-blue-600" />
                  </div>
                  <div className="ml-3">
                    <p className="font-medium text-gray-900">Add City</p>
                    <p className="text-sm text-gray-500">Create new city</p>
                  </div>
                </div>
              </Link>

              {/* Add Activity */}
              <Link
                to="/admin-dashboard/activities/create"
                className="p-4 bg-purple-50 border border-purple-100 rounded-xl hover:bg-purple-100 transition-colors group"
              >
                <div className="flex items-center">
                  <div className="bg-purple-100 p-2 rounded-lg group-hover:bg-purple-200">
                    <Zap className="w-5 h-5 text-purple-600" />
                  </div>
                  <div className="ml-3">
                    <p className="font-medium text-gray-900">Add Activity</p>
                    <p className="text-sm text-gray-500">Create new activity</p>
                  </div>
                </div>
              </Link>

              {/* Build Itinerary */}
              <Link
                to="/admin-dashboard/itinerary/build"
                className="p-4 bg-orange-50 border border-orange-100 rounded-xl hover:bg-orange-100 transition-colors group"
              >
                <div className="flex items-center">
                  <div className="bg-orange-100 p-2 rounded-lg group-hover:bg-orange-200">
                    <CheckSquare className="w-5 h-5 text-orange-600" />
                  </div>
                  <div className="ml-3">
                    <p className="font-medium text-gray-900">Build Itinerary</p>
                    <p className="text-sm text-gray-500">Create custom trip</p>
                  </div>
                </div>
              </Link>

              {/* Add User */}
              <Link
                to="/admin-dashboard/users/create"
                className="p-4 bg-pink-50 border border-pink-100 rounded-xl hover:bg-pink-100 transition-colors group"
              >
                <div className="flex items-center">
                  <div className="bg-pink-100 p-2 rounded-lg group-hover:bg-pink-200">
                    <UserPlus className="w-5 h-5 text-pink-600" />
                  </div>
                  <div className="ml-3">
                    <p className="font-medium text-gray-900">Add User</p>
                    <p className="text-sm text-gray-500">Create new user</p>
                  </div>
                </div>
              </Link>

              {/* Add Destination */}
              <Link
                to="/admin-dashboard/destinations/create"
                className="p-4 bg-indigo-50 border border-indigo-100 rounded-xl hover:bg-indigo-100 transition-colors group"
              >
                <div className="flex items-center">
                  <div className="bg-indigo-100 p-2 rounded-lg group-hover:bg-indigo-200">
                    <Sparkles className="w-5 h-5 text-indigo-600" />
                  </div>
                  <div className="ml-3">
                    <p className="font-medium text-gray-900">Add Destination</p>
                    <p className="text-sm text-gray-500">Create destination</p>
                  </div>
                </div>
              </Link>

              {/* View All Itineraries */}
              <Link
                to="/admin-dashboard/itineraries"
                className="p-4 bg-teal-50 border border-teal-100 rounded-xl hover:bg-teal-100 transition-colors group"
              >
                <div className="flex items-center">
                  <div className="bg-teal-100 p-2 rounded-lg group-hover:bg-teal-200">
                    <List className="w-5 h-5 text-teal-600" />
                  </div>
                  <div className="ml-3">
                    <p className="font-medium text-gray-900">All Itineraries</p>
                    <p className="text-sm text-gray-500">Manage trips</p>
                  </div>
                </div>
              </Link>

              {/* View All Users */}
              <Link
                to="/admin-dashboard/users"
                className="p-4 bg-emerald-50 border border-emerald-100 rounded-xl hover:bg-emerald-100 transition-colors group"
              >
                <div className="flex items-center">
                  <div className="bg-emerald-100 p-2 rounded-lg group-hover:bg-emerald-200">
                    <Users className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div className="ml-3">
                    <p className="font-medium text-gray-900">All Users</p>
                    <p className="text-sm text-gray-500">Manage users</p>
                  </div>
                </div>
              </Link>

              {/* View All Destinations */}
              <Link
                to="/admin-dashboard/destinations"
                className="p-4 bg-sky-50 border border-sky-100 rounded-xl hover:bg-sky-100 transition-colors group"
              >
                <div className="flex items-center">
                  <div className="bg-sky-100 p-2 rounded-lg group-hover:bg-sky-200">
                    <Compass className="w-5 h-5 text-sky-600" />
                  </div>
                  <div className="ml-3">
                    <p className="font-medium text-gray-900">
                      All Destinations
                    </p>
                    <p className="text-sm text-gray-500">View destinations</p>
                  </div>
                </div>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Note */}
      <div className="text-center text-sm text-gray-500 pt-4 border-t">
        <p>
          R45 Holidays Admin Dashboard v1.0 • {new Date().getFullYear()} • All
          rights reserved
        </p>
      </div>
    </div>
  );
};

export default Dashboard;
