/* eslint-disable @typescript-eslint/no-explicit-any */
import api from "./api";
import axios from "axios";

/* ---------------------- Types ---------------------- */

export type TravelType = "Solo" | "Friends" | "Family" | "Couples";
export type PackageOption = "7-8" | "9-10" | "11-12" | "13-14";
export type ItineraryStatus =
  | "draft"
  | "confirmed"
  | "booked"
  | "deleted";
export type ActivityBadge =
  | "Half Day"
  | "Full Day"
  | "Overnight"
  | "Qurate Day";
export type FlightType = "arrival" | "departure" | "return" | null;

export interface CityAllocation {
  city: string; // City _id
  allocatedDays: number;
  order: number;
}

export interface DayActivity {
  activity: string; // Activity _id
  name: string;
  durationWeight: number;
  startTime?: string;
  price: number;
  transferCharge: number;
  city: string;
  isFlight: boolean;
  flightType: FlightType;
  order: number;
}

export interface ItineraryDay {
  dayNumber: number;
  city: string; // City _id
  capacityUsed: number;
  activities: DayActivity[];
}

export interface PricingBreakdown {
  cityPackageCost: number;
  cityTransferCharges: number;
  activityCost: number;
  activityTransferCharges: number;
}

export interface Pricing {
  perPersonCost: number;
  totalCost: number;
  currency: string;
  breakdown: PricingBreakdown;
  // injected USD fields
  perPersonCostUSD?: number;
  totalCostUSD?: number;
}
export interface RoomConfig {
  adults: number;
  children: number;
  childAges: number[];
}
export interface Itinerary {
  _id: string;
  itineraryId: string;
  user: string | { _id: string; name?: string; email?: string };
  destination: string | { _id: string; name: string };
  travelType: TravelType;
  rooms: RoomConfig[];
  totalTravelers: number;
  departureCity: string;
  departureDate: string;
  selectedPackage: PackageOption;
  totalDays: number;
  cityAllocations: CityAllocation[];
  days: ItineraryDay[];
  pricing: Pricing;
  status: ItineraryStatus;            // ✅ fixed: was missing comma before
  totalCostUSD?: number;             // injected
  perPersonCostUSD?: number;         // injected
  createdAt: string;
  updatedAt: string;
}

/* ---------------------- Payloads ---------------------- */

export interface InitializeItineraryPayload {
  destination: string;
  travelType: TravelType;
  rooms: RoomConfig[];
  totalTravelers: number;
  departureCity: string;
  departureDate: string;
  selectedPackage: PackageOption;
  cityIds: string[];
  userId?: string; // for admin
}
export interface UpdateActivitiesPayload {
  dayNumber: number;
  activities: Array<{
    activityId: string;
    startTime?: string;
    order?: number;
  }>;
}

/* ---------------------- Error Helper ---------------------- */

function extractErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    return (
      err.response?.data?.message ||
      (err.response?.data as any)?.error ||
      err.message ||
      "Request failed"
    );
  }
  if (err instanceof Error) return err.message;
  return String(err);
}

/* ---------------------- API Calls ---------------------- */

/**
 * GET /api/itinerary
 * Fetch all itineraries (admin use)
 */
export async function getAllItineraries(): Promise<Itinerary[]> {
  try {
    const res = await api.get<Itinerary[]>("/itinerary");
    return res.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

/**
 * GET /api/itinerary/:id
 */
export async function getItineraryById(id: string): Promise<Itinerary> {
  try {
    const res = await api.get<Itinerary>(`/itinerary/${id}`);
    return res.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

/**
 * POST /api/itinerary/initialize
 * Step 5 – create draft itinerary with city allocations and auto flights
 */
export async function initializeItinerary(
  payload: InitializeItineraryPayload,
): Promise<Itinerary> {
  try {
    const res = await api.post<{ itinerary: Itinerary }>(
      "/itinerary/initialize",
      payload,
    );
    return res.data.itinerary;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

/**
 * PUT /api/itinerary/:id/activities
 * Update activities for a specific day (add/remove/reorder)
 */
export async function updateItineraryActivities(
  id: string,
  payload: UpdateActivitiesPayload,
): Promise<Itinerary> {
  try {
    const res = await api.put<{ itinerary: Itinerary }>(
      `/itinerary/${id}/activities`,
      payload,
    );
    return res.data.itinerary;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

/**
 * POST /api/itinerary/:id/calculate-price
 * Recalculate pricing (after any change)
 */
export async function recalculateItineraryPrice(id: string): Promise<Pricing> {
  try {
    const res = await api.post<{ pricing: Pricing }>(
      `/itinerary/${id}/calculate-price`,
    );
    return res.data.pricing;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

/**
 * POST /api/itinerary/:id/book
 * Confirm booking, set status to confirmed
 */
export async function bookItinerary(
  id: string,
): Promise<{ itineraryId: string }> {
  try {
    const res = await api.post<{ itineraryId: string }>(
      `/itinerary/${id}/book`,
    );
    return res.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}


/**
 * DELETE /api/itinerary/:id
 * Soft delete itinerary
 */
export async function deleteItinerary(id: string): Promise<{ message: string; itineraryId: string }> {
  try {
    const res = await api.delete(`/itinerary/${id}`);
    return res.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}