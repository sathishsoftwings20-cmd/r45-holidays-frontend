type ImagePreviewProps = {
  src: string;
  onRemove?: () => void;
};

export default function ImagePreview({ src, onRemove }: ImagePreviewProps) {
  return (
    <div className="relative w-32">
      <div className="aspect-[4/3] overflow-hidden rounded-xl border shadow-sm bg-gray-50">
        <img
          src={src}
          className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
        />
      </div>

      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="absolute top-1 right-1 rounded-full bg-white/90 px-2 text-sm shadow hover:bg-white"
        >
          ×
        </button>
      )}
    </div>
  );
}
