// src/App.tsx
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

import SignIn from "./pages/AuthPages/SignIn";
import Home from "./pages/Dashboard/Home";
import NotFound from "./pages/NotFound";
import UserListPage from "./pages/Dashboard/Users/UserListPage"; // Create this file
import UserRegisterPage from "./pages/Dashboard/Users/UserRegisterPage"; // Create this file

import AppLayout from "./layout/AppLayout";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import DestinationListPage from "./pages/Dashboard/Destination/DestinationListPage";
import AddDestination from "./components/destination/AddDestination";
import AddCities from "./components/cities/AddCities";
import CitiesListPage from "./pages/Dashboard/Cities/CitiesListPage";
import AddActivityPage from "./pages/Dashboard/Activities/AddActivityPage";
import ActivitiesListPage from "./pages/Dashboard/Activities/ActivitiesListPage";
import BuildItinerary from "./components/itinerary/BuildItinerary";
import ItineraryList from "./components/itinerary/ItineraryList";

export default function App() {
  return (
    <Router>
      <Routes>
        {/* 🌐 Public Routes */}
        <Route path="/" element={<SignIn />} />

        {/* 🔐 Protected Admin Routes */}
        <Route
          path="/admin-dashboard"
          element={
            <ProtectedRoute roles={["SuperAdmin", "Admin", "Staff"]}>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Home />} />
          {/* User Management Routes */}
          <Route path="users" element={<UserListPage />} />
          <Route path="users/create" element={<UserRegisterPage />} />
          <Route path="users/edit/:id" element={<UserRegisterPage />} />

          {/* Destination Management Routes */}
          <Route path="destinations" element={<DestinationListPage />} />
          <Route path="destinations/create" element={<AddDestination />} />
          <Route path="destinations/edit/:id" element={<AddDestination />} />

          {/* Cities Management Routes */}
          <Route path="cities" element={<CitiesListPage />} />
          <Route path="cities/create" element={<AddCities />} />
          <Route path="cities/edit/:id" element={<AddCities />} />

          {/* Activities Management Routes */}
          <Route path="activities" element={<ActivitiesListPage />} />
          <Route path="activities/create" element={<AddActivityPage />} />
          <Route path="activities/edit/:id" element={<AddActivityPage />} />

          {/* Itinerary Management Routes */}
          <Route path="itinerary" element={<ItineraryList />} />
          <Route path="itinerary/build" element={<BuildItinerary />} />
          <Route path="itinerary/edit/:id" element={<BuildItinerary />} />
        </Route>

        {/* ❌ Fallback */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Router>
  );
}
