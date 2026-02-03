// src/api/user.api.ts
import api from "../api/api";
import axios from "axios";

/**
 * Shared User type — keep fields minimal and add more as your backend returns them
 * Use `Record<string, unknown>` for any extra dynamic fields (safer than `any`)
 */
export interface UserBase {
  _id: string;
  destinationId: string;
  name: string;
  badge: "In Season"| "Honeymoon"| "Family"|"Trending";
  shortDescription?: string;
  status: "draft" | "published" | "deleted";
  coverImage?: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
}

/** If you want to allow extra dynamic fields, use this */
export type User = UserBase & Record<string, unknown>;

/* ------------------------- Error helper ------------------------------- */

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

function extractErrorMessage(err: unknown): string {
  // Use axios' type guard which narrows the type correctly
  if (axios.isAxiosError(err)) {
    const data = err.response?.data;

    // data might be a string
    if (typeof data === "string") return data;

    // If data is an object, try to read `message` or `error` safely
    if (isRecord(data)) {
      // explicit type access with checks (no any)
      const maybeMessage = data["message"];
      const maybeError = data["error"];

      if (typeof maybeMessage === "string" && maybeMessage.length) return maybeMessage;
      if (typeof maybeError === "string" && maybeError.length) return maybeError;
    }

    // fallback to axios message
    return err.message ?? "Unknown Axios error";
  }

  // Non-axios errors: coerce to string safely
  if (typeof err === "string") return err;
  if (err instanceof Error) return err.message;
  try {
    return JSON.stringify(err);
  } catch {
    return String(err);
  }
}

/* ----------------------------- API Calls ------------------------------- */

/** GET /api/destination */
export async function getAllDestinations(): Promise<User[]> {
  try {
    const res = await api.get<User[]>("/destinations");
    return res.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

/** GET /api/destinations/:id */
export async function getDestinationsById(id: string): Promise<User> {
  try {
    const res = await api.get<User>(`/destinations/${id}`);
    return res.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

/** POST /api/destinations — admin create destinations */
export async function createDestination(payload: Partial<User>): Promise<User> {
  try {
    const res = await api.post<User>("/destinations", payload);
    return res.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

/** PUT /api/destinations/:id */
export async function updateDestination(id: string, payload: Partial<User>): Promise<User> {
  try {
    const res = await api.put<User>(`/destinations/${id}`, payload);
    return res.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}



/** POST /api/destinations/:id/cover-image */
export async function uploadCoverImage(id: string, file: File): Promise<User> {
  try {
    const formData = new FormData();
    formData.append("coverImage", file);

    const res = await api.post<User>(`/destinations/${id}/cover-image`, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    return res.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

/** DELETE /api/destinations/:id */
export async function deleteDestination(id: string): Promise<User> {
  try {
    const res = await api.delete<User>(`/destinations/${id}`);
    return res.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}


/* ----------------------------- Default export -------------------------- */

export default {
  getAllDestinations,
  getDestinationsById,
  createDestination,
  updateDestination,
  uploadCoverImage,
};
