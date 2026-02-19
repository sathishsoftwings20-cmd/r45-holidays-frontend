// src/components/admin/CurrencySettings.tsx
import { useEffect, useMemo, useState } from "react";
import Button from "../ui/button/Button";
import Input from "../ui/form/InputField";
import Label from "../ui/form/Label";
import { useToast } from "../../context/ToastContext";

import {
  getCurrencyConfig,
  updateConversionPercentage,
  CurrencyConfig,
} from "../../api/currency.api";
import { DollarLineIcon } from "../../icons";

export default function CurrencySettings() {
  const { showToast } = useToast();

  const [loading, setLoading] = useState(false);
  const [percentage, setPercentage] = useState<number>(0);
  const [rate, setRate] = useState<number>(0);
  const [lastUpdated, setLastUpdated] = useState<string>("");
  const [sampleInr, setSampleInr] = useState<number>(100);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const config = await getCurrencyConfig();
        mapConfigToState(config);
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
      } catch (err) {
        showToast({
          variant: "error",
          title: "Error",
          message: "Failed to load currency settings",
        });
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function mapConfigToState(config: CurrencyConfig) {
    setPercentage(Number(config.conversionPercentage ?? 0));
    setRate(Number(config.lastRate ?? 0));
    setLastUpdated(config.lastFetchedAt ?? "");
  }

  const previewUsd = useMemo(() => {
    const r = Number(rate || 0);
    const pct = Number(percentage || 0);
    const usd = sampleInr * r;
    const finalUsd = usd * (1 + pct / 100);
    // show 2 decimals for preview
    return Number(finalUsd.toFixed(2));
  }, [sampleInr, rate, percentage]);

  const handleSave = async () => {
    if (loading) return;
    if (Number.isNaN(percentage)) {
      showToast({
        variant: "error",
        title: "Validation",
        message: "Percentage must be a number",
      });
      return;
    }
    setLoading(true);
    try {
      const updated = await updateConversionPercentage(Number(percentage));
      // backend returns config in response
      mapConfigToState(updated as CurrencyConfig);
      showToast({
        variant: "success",
        title: "Updated",
        message: "Conversion percentage updated.",
      });
    } catch (err) {
      showToast({
        variant: "error",
        title: "Error",
        message: err instanceof Error ? err.message : "Update failed",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto">
      {/* Gradient Header - Same style as other components */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-6 mb-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 rounded-lg bg-blue-100">
            <DollarLineIcon className="w-6 h-6 text-blue-600" />
          </div>

          <h2 className="text-2xl font-bold text-gray-900">
            Manage USD conversion pricing logic
          </h2>
        </div>

        <p className="text-gray-600">
          View and mana USD conversion pricing logic
        </p>
      </div>

      <div className="bg-white border rounded-2xl p-6 space-y-6">
        <div>
          <Label>Live Exchange Rate</Label>
          <p className="text-lg font-semibold text-gray-900">
            1 INR = {rate ? rate.toFixed(6) : "—"} USD
          </p>
          {lastUpdated && (
            <p className="text-xs text-gray-500 mt-1">
              Last updated: {new Date(lastUpdated).toLocaleString()}
            </p>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <Label>Admin Conversion Percentage (%)</Label>
            <Input
              type="number"
              value={percentage}
              onChange={(e) => setPercentage(Number(e.target.value || 0))}
              disabled={loading}
              placeholder="e.g. 5"
            />
            <p className="text-xs text-gray-500 mt-1">
              This margin is applied on top of the live USD conversion.
            </p>
          </div>

          <div>
            <Label>Preview — sample INR to USD</Label>
            <div className="flex items-center gap-3">
              <Input
                type="number"
                value={sampleInr}
                onChange={(e) => setSampleInr(Number(e.target.value || 0))}
                disabled={loading}
              />
              <div className="text-lg font-semibold">
                → USD: <span className="ml-2">{previewUsd}</span>
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Preview uses cached rate + conversion percentage; actual values
              come from backend.
            </p>
          </div>
        </div>
        <div className="flex justify-end">
          <Button onClick={handleSave} disabled={loading}>
            {loading ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </div>
    </div>
  );
}
