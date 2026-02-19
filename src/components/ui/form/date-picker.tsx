import { useEffect } from "react";
import flatpickr from "flatpickr";
import "flatpickr/dist/flatpickr.css";
import Label from "./Label";
import { CalenderIcon } from "../../../icons";

type DatePickerProps = {
  id: string;
  mode?: "single" | "multiple" | "range" | "time";
  value?: Date | null;
  onChange?: (date: Date | null) => void;
  defaultDate?: Date | null;
  label?: React.ReactNode;
  placeholder?: string;
  required?: boolean;
  error?: boolean;
  minDate?: Date; // Add minDate prop
  maxDate?: Date; // Add maxDate prop for completeness
  disabled?: boolean;
};

export default function DatePicker({
  id,
  mode = "single",
  value,
  onChange,
  label,
  placeholder,
  error,
  minDate,
  maxDate,
  disabled = false,
}: DatePickerProps) {
  useEffect(() => {
    const fp = flatpickr(`#${id}`, {
      mode,
      static: true,
      monthSelectorType: "static",
      dateFormat: "Y-m-d",
      defaultDate: value ?? undefined,
      minDate: minDate ?? undefined,
      maxDate: maxDate ?? undefined,
      disableMobile: true, // Better mobile experience
      onChange: (selectedDates) => {
        onChange?.(selectedDates[0] ?? null);
      },
    });

    return () => {
      if (Array.isArray(fp)) {
        fp.forEach((instance) => instance.destroy());
      } else {
        fp.destroy();
      }
    };
  }, [id, mode, value, onChange, minDate, maxDate]);

  return (
    <div className="w-full">
      {label && <Label htmlFor={id}>{label}</Label>}

      <div className="relative">
        <input
          id={id}
          placeholder={placeholder}
          readOnly
          disabled={disabled}
          className={`h-11 w-full rounded-lg border px-4 py-2.5 text-sm
            bg-transparent text-gray-800 border-gray-300
            focus:border-brand-300 focus:ring-brand-500/20
            dark:bg-gray-900 dark:text-white/90 dark:border-gray-700
            ${error ? "border-red-500 focus:border-red-500 focus:ring-red-500/20" : ""}
            ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
        />

        <span className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
          <CalenderIcon
            className={`size-6 ${error ? "text-red-500" : "text-gray-500"} ${disabled ? "opacity-60" : ""}`}
          />
        </span>
      </div>

      {error && (
        <p className="mt-1 text-sm text-red-600">Please select a valid date</p>
      )}
    </div>
  );
}
