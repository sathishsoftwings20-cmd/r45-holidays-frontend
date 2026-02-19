/* eslint-disable @typescript-eslint/no-explicit-any */
// src/api/currency.api.ts
import api from "./api";
import axios from "axios";

/* =========================
   Types
========================= */

export interface CurrencyConfig {
  baseCurrency: string;
  targetCurrency: string;
  lastRate: number;
  conversionPercentage: number;
  lastFetchedAt?: string;
}

/* =========================
   Error Helper
========================= */

function extractErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    return (
      err.response?.data?.message ||
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (err.response?.data as any)?.error ||
      err.message
    );
  }
  if (err instanceof Error) return err.message;
  return "Request failed";
}

/* =========================
   API Calls — NOTE: use /api/currency paths (backend) 
========================= */

// src/api/currency.api.ts
export async function getCurrencyConfig(): Promise<CurrencyConfig> {
  try {
    const res = await api.get<CurrencyConfig>("/currency"); // <-- no /api
    return res.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

export async function updateConversionPercentage(
  conversionPercentage: number,
): Promise<CurrencyConfig> {
  try {
    const res = await api.post<CurrencyConfig>("/currency/percentage", {
      conversionPercentage,
    });
    return (res.data as any).config ?? (res.data as CurrencyConfig);
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}
