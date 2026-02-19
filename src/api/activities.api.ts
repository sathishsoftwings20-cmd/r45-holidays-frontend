/* eslint-disable @typescript-eslint/no-explicit-any */
import api from "./api";
import axios from "axios";

/* =========================
   Types
========================= */

export interface GalleryImage {
  url: string;
  caption?: string;
}

export type ActivityBadge =
  | "Half Day"
  | "Full Day"
  | "Overnight"
  | "Qurate Day";

export type ActivityStatus = "draft" | "published" | "deleted";

export interface CityRef {
  _id: string;
  name: string;
  cityId: string;
  status: ActivityStatus;
  destination?: string;
}

export interface Transfer {
  type:
    | "Airport Pickup"
    | "Airport Drop"
    | "Intercity Transfer"
    | "Local Transport";
  vehicleType: "Sedan" | "SUV" | "Tempo Traveller" | "Bus" | "Private Cab";
  price: number; // INR
  usdPrice?: number; // computed on‑the‑fly
}

export interface Activity {
  _id: string;
  activityId: string;
  name: string;
  slug: string;
  startTime?: string;
  duration?: string;
  description?: string;
  inclusion?: string[];
  exclusion?: string[];
  price: number; // INR only
  usdPrice?: number; // injected by backend
  badge: ActivityBadge;
  status: ActivityStatus;
  publishedAt?: string;
  city: CityRef | string;
  coverImage?: string;
  gallery: GalleryImage[];
  transfer: Transfer[];
  // ✅ ADDED FLIGHT FIELDS
  isFlight: boolean;
  flightType?: "departure" | "return" | null;
  createdAt: string;
  updatedAt: string;
}

/* =========================
   Payload helpers
========================= */

export type CreateActivityPayload = {
  name: string;
  city: string;
  price: number;
  startTime?: string;
  duration?: string;
  description?: string;
  inclusion?: string[];
  exclusion?: string[];
  badge?: ActivityBadge;
  status?: ActivityStatus;
  gallery?: GalleryImage[];
  transfer?: Transfer[];
  isFlight?: boolean;
  flightType?: "departure" | "return" | null;
};

export type UpdateActivityPayload = Partial<CreateActivityPayload>;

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

export async function getAllActivities(cityId?: string): Promise<Activity[]> {
  try {
    const res = await api.get<Activity[]>("/activities", {
      params: cityId ? { city: cityId } : undefined,
    });
    return res.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

export async function getActivityById(id: string): Promise<Activity> {
  try {
    const res = await api.get<Activity>(`/activities/${id}`);
    return res.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

export async function createActivity(
  payload: CreateActivityPayload,
): Promise<Activity> {
  try {
    const res = await api.post<{ activity: Activity }>("/activities", payload);
    return res.data.activity;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

export async function updateActivity(
  id: string,
  payload: UpdateActivityPayload,
): Promise<Activity> {
  try {
    const res = await api.put<{ activity: Activity }>(
      `/activities/${id}`,
      payload,
    );
    return res.data.activity;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

export async function uploadActivityCoverImage(
  id: string,
  file: File,
): Promise<string> {
  const formData = new FormData();
  formData.append("coverImage", file);

  try {
    const res = await api.post<{ coverImage: string }>(
      `/activities/${id}/cover-image`,
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
      },
    );
    return res.data.coverImage;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

export async function uploadActivityGallery(
  id: string,
  files: File[],
): Promise<GalleryImage[]> {
  const formData = new FormData();
  files.forEach((file) => formData.append("gallery", file));

  try {
    const res = await api.post<{ gallery: GalleryImage[] }>(
      `/activities/${id}/gallery`,
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
      },
    );
    return res.data.gallery;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

export async function deleteActivityGalleryImage(
  id: string,
  index: number,
): Promise<GalleryImage[]> {
  try {
    const res = await api.delete<{ gallery: GalleryImage[] }>(
      `/activities/${id}/gallery/${index}`,
    );
    return res.data.gallery;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

export async function deleteActivity(id: string): Promise<void> {
  try {
    await api.delete(`/activities/${id}`);
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}
