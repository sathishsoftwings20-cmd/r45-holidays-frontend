/* eslint-disable @typescript-eslint/no-explicit-any */
// src/api/itinerary.api.ts
import api from "./api";
import axios from "axios";

/* =========================
   Types
========================= */

export type ActivityBadge =
  | "Half Day"
  | "Full Day"
  | "Overnight"
  | "Qurate Day";

export interface ItineraryActivity {
  activityId: string;
  name: string;
  badge: ActivityBadge | string;
  price: number;
  startTime?: string;
  duration?: string;
  _id?: string;
}

export interface ItineraryDay {
  day: number;
  city: string | null;
  cityName: string;
  activities: ItineraryActivity[];
  totalDayCost: number;
  _id?: string;
}

export type BuildItineraryPayload = {
  cityIds: string[]; // ordered list of city _id
  totalDays: number;
  // optional: userId, destinationId etc. if you want to pass them
  userId?: string;
  destinationId?: string;
};

export interface Itinerary {
  note: string;
  itinerary: Itinerary;
  _id?: string;
  itineraryId?: string;
  user?: string;
  destination?: string;
  cities?: string[];
  totalDays: number;
  days: ItineraryDay[];
  totalCost: number;
  status?: string;
}

/* =========================
   Error helper
========================= */

function extractErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    return (
      err.response?.data?.message ||
      (err.response?.data as any)?.error ||
      err.message
    );
  }
  if (err instanceof Error) return err.message;
  return "Request failed";
}

/* =========================
   API Calls
========================= */

/**
 * Build itinerary
 * NOTE: backend route is POST /api/itinerary (not /api/itinerary/build)
 */
export async function buildItinerary(
  payload: BuildItineraryPayload,
): Promise<Itinerary> {
  try {
    // <-- CORRECT PATH -->
    const res = await api.post<{ message?: string; itinerary?: Itinerary }>(
      "/itinerary",
      payload,
    );

    // handle both shapes: { itinerary } or raw itinerary
    return (res.data.itinerary ?? (res.data as any)) as Itinerary;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

/* Optional: fetch single itinerary */
export async function getItinerary(id: string): Promise<Itinerary> {
  try {
    const res = await api.get<Itinerary>(`/itinerary/${id}`);
    return res.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

/* Optional: update itinerary */
export async function updateItinerary(
  id: string,
  payload: Partial<Itinerary>,
): Promise<Itinerary> {
  try {
    const res = await api.put<{ message?: string; itinerary?: Itinerary }>(
      `/itinerary/${id}`,
      payload,
    );
    return (res.data.itinerary ?? (res.data as any)) as Itinerary;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}
export async function getAllItineraries(): Promise<Itinerary[]> {
  try {
    const res = await api.get<Itinerary[]>("/itinerary");
    return res.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

export default {
  buildItinerary,
  getItinerary,
  updateItinerary,
  getAllItineraries,
};
