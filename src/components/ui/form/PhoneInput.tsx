// src/components/ui/form/PhoneInput.tsx
import React, { useEffect, useState } from "react";

interface CountryCode {
  code: string; // e.g. "IN"
  label: string; // e.g. "+91"
}

interface PhoneInputProps {
  countries?: CountryCode[];
  placeholder?: string;
  onChange?: (phoneNumber: string) => void;
  selectPosition?: "start" | "end";
  defaultCountry?: string;
  // value is the preferred controlled prop (full number like "+911234567890" or "9123456789")
  value?: string;
  // defaultNumber keeps backward compatibility (optional)
  defaultNumber?: string;
}

const defaultCountries: CountryCode[] = [{ code: "IN", label: "+91" }];

const PhoneInput: React.FC<PhoneInputProps> = ({
  countries = defaultCountries,
  placeholder = "9123456789",
  onChange,
  selectPosition = "start",
  defaultCountry = "IN",
  value,
  defaultNumber = "",
}) => {
  const [selectedCountry, setSelectedCountry] =
    useState<string>(defaultCountry);
  // internal digits-only local part (no +, no country code)
  const [phoneNumber, setPhoneNumber] = useState<string>("");

  // Helper: get digits-only string from input
  const digitsFrom = (input?: string) => (input || "").replace(/\D/g, "");

  // When a controlled `value` is provided use that, otherwise fall back to defaultNumber.
  // This effect also tries to detect country code from the provided full number and adjusts selectedCountry.
  useEffect(() => {
    const source = value !== undefined ? value : defaultNumber;
    if (!source) {
      setPhoneNumber("");
      return;
    }

    const digits = digitsFrom(source);

    // Try to detect a matching country label first (longest match wins)
    // Build list of country digit strings (e.g. "+91" -> "91")
    const countryList = countries
      .map((c) => ({
        code: c.code,
        digits: c.label.replace(/\D/g, ""),
      }))
      // sort by length desc so longer codes match first (e.g. +971 before +9)
      .sort((a, b) => b.digits.length - a.digits.length);

    let detectedCountry: string | null = null;
    let local = digits;

    for (const c of countryList) {
      if (c.digits && digits.startsWith(c.digits)) {
        detectedCountry = c.code;
        local = digits.slice(c.digits.length);
        break;
      }
    }

    // If no country detected, keep existing selectedCountry but still set the digits
    if (detectedCountry) {
      setSelectedCountry(detectedCountry);
    }
    setPhoneNumber(local);
    // we intentionally run this when value/defaultNumber/countries change
  }, [value, defaultNumber, countries]);

  // Notify parent whenever the normalized full value changes
  useEffect(() => {
    const countryLabel =
      countries.find((c) => c.code === selectedCountry)?.label || "+91";

    const cleanLabel = countryLabel.replace(/\s+/g, "");
    const out = phoneNumber ? `${cleanLabel}${phoneNumber}` : "";
    onChange?.(out);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phoneNumber, selectedCountry]);

  const handleCountryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedCountry(e.target.value);
  };

  const handlePhoneNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // allow only digits and up to 14 digits
    const digits = String(e.target.value || "")
      .replace(/\D/g, "")
      .slice(0, 14);

    setPhoneNumber(digits);
  };

  return (
    <div className="relative flex items-center">
      {selectPosition === "start" && (
        <div className="absolute left-0 h-full flex items-center pl-2">
          <select
            value={selectedCountry}
            onChange={handleCountryChange}
            className="appearance-none bg-transparent border-0 pr-2 text-sm"
            aria-label="country-code"
          >
            {countries.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
      )}

      <input
        type="tel"
        value={phoneNumber}
        onChange={handlePhoneNumberChange}
        placeholder={placeholder}
        className={`h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 text-sm ${
          selectPosition === "start" ? "pl-20" : "pr-20"
        }`}
      />

      {selectPosition === "end" && (
        <div className="absolute right-0 h-full flex items-center pr-2">
          <select
            value={selectedCountry}
            onChange={handleCountryChange}
            className="appearance-none bg-transparent border-0 text-sm"
            aria-label="country-code-end"
          >
            {countries.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
};

export default PhoneInput;
