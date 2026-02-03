import { forwardRef } from "react";

interface FileInputProps {
  className?: string;
  onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;
  multiple?: boolean;
  label?: string;
}

const FileInput = forwardRef<HTMLInputElement, FileInputProps>(
  ({ className, onChange, multiple = false, label }, ref) => {
    return (
      <div className="flex flex-col gap-1">
        {label && (
          <label className="font-medium text-gray-700 dark:text-gray-300">
            {label}
          </label>
        )}
        <input
          ref={ref} // ✅ now allowed
          type="file"
          multiple={multiple}
          className={`focus:border-ring-brand-300 h-11 w-full overflow-hidden rounded-lg border border-gray-300 bg-transparent text-sm text-gray-500 shadow-theme-xs transition-colors
            file:mr-5 file:cursor-pointer file:rounded-l-lg file:border-0 file:border-r
            file:border-gray-200 file:bg-gray-50 file:py-3 file:pl-3.5 file:pr-3
            file:text-sm file:text-gray-700 hover:file:bg-gray-100
            focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90
            dark:file:border-gray-800 dark:file:bg-white/[0.03]
            ${className}`}
          onChange={onChange}
        />
      </div>
    );
  },
);

FileInput.displayName = "FileInput";

export default FileInput;
