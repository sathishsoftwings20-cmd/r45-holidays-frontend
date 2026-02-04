export type ImagePreviewProps = {
  src: string;
  onRemove?: () => void;
  disabled?: boolean;
};

export default function ImagePreview({
  src,
  onRemove,
  disabled = false,
}: ImagePreviewProps) {
  return (
    <div
      className={`relative w-32 ${
        disabled ? "opacity-60 cursor-not-allowed" : ""
      }`}
    >
      <div className="aspect-[4/3] overflow-hidden rounded-xl border shadow-sm bg-gray-50">
        <img
          src={src}
          alt="Preview"
          className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
        />
      </div>

      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          disabled={disabled}
          className={`absolute top-1 right-1 rounded-full px-2 text-sm shadow
            ${
              disabled
                ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                : "bg-white/90 hover:bg-white"
            }`}
        >
          ×
        </button>
      )}
    </div>
  );
}
