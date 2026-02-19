/* eslint-disable @typescript-eslint/no-explicit-any */
import api from "../api/api";
import axios from "axios";

/* ---------------------- Types ---------------------- */
export interface Traveler {
  fullName: string;
  gender?: "Male" | "Female" | "Other";
  dateOfBirth?: string; // ISO date
  passportNumber?: string;
  issueDate?: string;
  expiryDate?: string;
  issueCountry?: string;
  panNumber?: string;
  foodPreference?: "Veg" | "Non-Veg";
  documents?: {
    passportFront?: string;
    passportBack?: string;
    panCard?: string;
  };
}

export interface Booking {
  _id: string;
  bookingId: string;
  user: string | { _id: string; name?: string; email?: string };
  itinerary: string | { _id: string; itineraryId: string; destination?: any };
  travelers: Traveler[];
  totalTravelers: number;
  bookingStatus: "draft" | "confirmed" | "cancelled";
  paymentStatus: "pending" | "success" | "failed" | "refunded";
  totalCost: number; // INR
  totalCostUSD: number; // USD (frozen)
  exchangeRate: number; // rate at booking time
  conversionPercentage: number; // admin margin at booking time
  transactionId?: string;
  createdAt: string;
  updatedAt: string;
}

/* ---------------------- Create Booking ---------------------- */
export interface CreateBookingPayload {
  itineraryId: string;
  travelers: Traveler[];
  /** Optional – for admins to book on behalf of another user */
  userId?: string;
}

export async function createBooking(
  payload: CreateBookingPayload,
): Promise<Booking> {
  try {
    const res = await api.post("/bookings", payload);
    return res.data.booking;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

/* ---------------------- Get My Bookings ---------------------- */
export async function getMyBookings(): Promise<Booking[]> {
  try {
    const res = await api.get("/bookings");
    return res.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

/* ---------------------- Get All Bookings (Admin) ---------------------- */
export async function getAllBookings(): Promise<Booking[]> {
  try {
    const res = await api.get("/bookings?all=true");
    return res.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

/* ---------------------- Get Booking By ID ---------------------- */
export async function getBookingById(id: string): Promise<Booking> {
  try {
    const res = await api.get(`/bookings/${id}`);
    return res.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

/* ---------------------- Update Travelers ---------------------- */
export async function updateBookingTravelers(
  bookingId: string,
  travelers: Traveler[],
): Promise<{ travelers: Traveler[] }> {
  try {
    const res = await api.put(`/bookings/${bookingId}/travelers`, {
      travelers,
    });
    return res.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

/* ---------------------- Update Booking Status ---------------------- */
export async function updateBookingStatus(
  bookingId: string,
  status: "draft" | "confirmed" | "cancelled",
): Promise<{ bookingStatus: string }> {
  try {
    const res = await api.patch(`/bookings/${bookingId}/status`, { status });
    return res.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

/* ---------------------- Update Payment Status ---------------------- */
export async function updatePaymentStatus(
  bookingId: string,
  paymentStatus: "pending" | "success" | "failed" | "refunded",
  transactionId?: string,
): Promise<{ paymentStatus: string }> {
  try {
    const res = await api.patch(`/bookings/${bookingId}/payment`, {
      paymentStatus,
      transactionId,
    });
    return res.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

/* ---------------------- Cancel Booking ---------------------- */
export async function cancelBooking(
  bookingId: string,
): Promise<{ message: string }> {
  try {
    const res = await api.delete(`/bookings/${bookingId}`);
    return res.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

/* ---------------------- UPLOAD TRAVELER DOCUMENT (SINGLE FILE) ---------------------- */
export async function uploadTravelerDocument(
  bookingId: string,
  travelerIndex: number,
  documentType: "passportFront" | "passportBack" | "panCard",
  file: File,
): Promise<{ documentUrl: string; traveler: Traveler }> {
  const formData = new FormData();
  formData.append("document", file);
  try {
    const res = await api.post(
      `/bookings/${bookingId}/travelers/${travelerIndex}/documents/${documentType}`,
      formData,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    return res.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

/* ---------------------- DELETE TRAVELER DOCUMENT ---------------------- */
export async function deleteTravelerDocument(
  bookingId: string,
  travelerIndex: number,
  documentType: "passportFront" | "passportBack" | "panCard",
): Promise<{ traveler: Traveler }> {
  try {
    const res = await api.delete(
      `/bookings/${bookingId}/travelers/${travelerIndex}/documents/${documentType}`,
    );
    return res.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

/* ---------------------- Error Helper ---------------------- */
function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

function extractErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data;
    if (typeof data === "string") return data;
    if (isRecord(data)) {
      const msg = data["message"];
      const errMsg = data["error"];
      if (typeof msg === "string") return msg;
      if (typeof errMsg === "string") return errMsg;
    }
    return err.message || "Request failed";
  }
  if (err instanceof Error) return err.message;
  return String(err);
}