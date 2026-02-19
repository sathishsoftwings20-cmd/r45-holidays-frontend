import api from "../api/api";
import axios from "axios";

/* =========================
   Types – aligned with backend
========================= */

export interface PackageRange {
  label: string;
  minDays: number;
  maxDays: number;
  price: number; // INR only
  usdPrice?: number; // injected on‑the‑fly
}

export interface GalleryImage {
  url: string;
  caption?: string;
}

export interface Transfer {
  type:
  | "Airport Pickup"
  | "Airport Drop"
  | "Intercity Transfer"
  | "Local Transport";
  vehicleType: "Sedan" | "SUV" | "Tempo Traveller" | "Bus" | "Private Cab";
  price: number; // INR
  usdPrice?: number; // injected on‑the‑fly
}

export interface City {
  _id: string;
  cityId: string;
  name: string;
  slug: string;
  badge: "Affordable" | "Pricey";
  shortDescription?: string;
  status: "draft" | "published" | "deleted";
  destination:
  | string
  | {
    _id: string;
    name?: string;
    status?: "draft" | "published" | "deleted";
  };
  coverImage?: string | null;
  // Four fixed package ranges – INR only, USD injected as usdPrice
  package_7_8_Days: PackageRange;
  package_9_10_Days: PackageRange;
  package_11_12_Days: PackageRange;
  package_13_14_Days: PackageRange;
  minimumRequiredDays: number;
  gallery: GalleryImage[];
  transfer: Transfer[];
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  updatedBy?: string;
}

/* =========================
   Error Helper
========================= */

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

/* =========================
   API Calls — Cities
========================= */

/** GET /api/cities */
export async function getAllCities(): Promise<City[]> {
  try {
    const res = await api.get<City[]>("/cities");
    return res.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

/** GET /api/cities/:id */
export async function getCityById(id: string): Promise<City> {
  try {
    const res = await api.get<City>(`/cities/${id}`);
    return res.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

/** POST /api/cities */
export async function createCity(payload: Partial<City>): Promise<City> {
  try {
    const res = await api.post("/cities", payload);
    // backend returns { message, city }
    return res.data.city;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

/** PUT /api/cities/:id */
export async function updateCity(
  id: string,
  payload: Partial<City>,
): Promise<City> {
  try {
    const res = await api.put<City>(`/cities/${id}`, payload);
    return res.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

/** POST /api/cities/:id/cover-image */
export async function uploadCityCoverImage(
  id: string,
  file: File,
): Promise<City> {
  try {
    const formData = new FormData();
    formData.append("coverImage", file);
    const res = await api.post<City>(`/cities/${id}/cover-image`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

/** POST /api/cities/:id/gallery */
export async function uploadCityGallery(
  id: string,
  files: File[],
): Promise<City> {
  try {
    const formData = new FormData();
    files.forEach((file) => formData.append("gallery", file));
    const res = await api.post<City>(`/cities/${id}/gallery`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

/** DELETE /api/cities/:id/gallery/:index */
export async function removeCityGalleryImage(
  id: string,
  index: number,
): Promise<{ gallery: GalleryImage[] }> {
  try {
    const res = await api.delete(`/cities/${id}/gallery/${index}`);
    return res.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

/* =========================
   Default Export
========================= */

export default {
  getAllCities,
  getCityById,
  createCity,
  updateCity,
  uploadCityCoverImage,
  uploadCityGallery,
  removeCityGalleryImage,
};