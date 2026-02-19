// src/App.tsx
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

import SignIn from "./pages/AuthPages/SignIn";
import Home from "./pages/Dashboard/Home";
import NotFound from "./pages/NotFound";
import UserListPage from "./pages/Dashboard/Users/UserListPage";
import UserRegisterPage from "./pages/Dashboard/Users/UserRegisterPage";
import UserViewPage from "./pages/Dashboard/Users/UserViewPage";
import AppLayout from "./layout/AppLayout";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import DestinationListPage from "./pages/Dashboard/Destination/DestinationListPage";
import AddDestination from "./components/destination/AddDestination";
import DestinationViewPage from "./components/destination/DestinationView";
import AddCities from "./components/cities/AddCities";
import CitiesListPage from "./pages/Dashboard/Cities/CitiesListPage";
import CityViewPage from "./pages/Dashboard/Cities/CityViewPage";
import AddActivityPage from "./pages/Dashboard/Activities/AddActivityPage";
import ActivitiesListPage from "./pages/Dashboard/Activities/ActivitiesListPage";
import BuildItinerary from "./components/itinerary/ItineraryBuilder";
import ItineraryList from "./components/itinerary/ItineraryList";
import CurrencySettings from "./components/currency/CurrencySettings";
import BookingList from "./components/booking/BookingList";
import CreateBooking from "./components/booking/CreateBooking";
import ActivityViewPage from "./pages/Dashboard/Activities/ActivityViewPage";
import ItineraryViewPage from "./pages/Dashboard/Itinerary/ItineraryViewPage";
import BookingViewPage from "./pages/Dashboard/Bookings/BookingViewPage";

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
          <Route path="users/view/:id" element={<UserViewPage />} />

          {/* Destination Management Routes */}
          <Route path="destinations" element={<DestinationListPage />} />
          <Route path="destinations/create" element={<AddDestination />} />
          <Route path="destinations/edit/:id" element={<AddDestination />} />
          <Route
            path="destinations/view/:id"
            element={<DestinationViewPage />}
          />
          {/* Cities Management Routes */}
          <Route path="cities" element={<CitiesListPage />} />
          <Route path="cities/create" element={<AddCities />} />
          <Route path="cities/edit/:id" element={<AddCities />} />
          <Route path="cities/view/:id" element={<CityViewPage />} />
          {/* Activities Management Routes */}
          <Route path="activities" element={<ActivitiesListPage />} />
          <Route path="activities/create" element={<AddActivityPage />} />
          <Route path="activities/edit/:id" element={<AddActivityPage />} />
          <Route path="activities/view/:id" element={<ActivityViewPage />} />
          {/* Itinerary Management Routes */}
          <Route path="itineraries" element={<ItineraryList />} />
          <Route path="itineraries/build" element={<BuildItinerary />} />
          <Route path="itineraries/edit/:id" element={<BuildItinerary />} />
          <Route path="itineraries/view/:id" element={<ItineraryViewPage />} />

          {/* Booking Management Routes*/}
          <Route path="bookings" element={<BookingList />} />
          <Route path="bookings/create" element={<CreateBooking />} />
          <Route path="bookings/edit/:id" element={<CreateBooking />} />
          <Route path="bookings/view/:id" element={<BookingViewPage />} />
          {/* Currency Management Routes */}
          <Route path="currency-settings" element={<CurrencySettings />} />
        </Route>

        {/* ❌ Fallback */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Router>
  );
}
