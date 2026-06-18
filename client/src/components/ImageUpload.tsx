import { Button } from "@/components/ui/button";
import { ImagePlus, X } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

/** Reads a File into a data URL string, downscaling large images client-side. */
function fileToDataUrl(file: File, maxDim = 1280): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("no canvas"));
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.onerror = reject;
      img.src = reader.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function ImageUpload({
  label,
  value,
  onChange,
  aspect = "aspect-video",
  round = false,
}: {
  label: string;
  value?: string | null;
  onChange: (dataUrl: string | null) => void;
  aspect?: string;
  round?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  return (
    <div>
      <label className="text-sm font-medium mb-1.5 block">{label}</label>
      <div
        className={`relative ${aspect} ${round ? "rounded-full" : "rounded-xl"} border border-dashed border-border bg-secondary overflow-hidden grid place-items-center`}
      >
        {value ? (
          <>
            <img src={value} alt="" className="absolute inset-0 h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => onChange(null)}
              className="absolute top-1.5 right-1.5 z-10 rounded-full bg-black/60 p-1 text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex flex-col items-center gap-1 text-muted-foreground text-sm"
          >
            <ImagePlus className="h-6 w-6" />
            {busy ? "Loading…" : "Upload"}
          </button>
        )}
        {value && (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            className="absolute bottom-1.5 right-1.5 z-10"
            onClick={() => inputRef.current?.click()}
          >
            Change
          </Button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          setBusy(true);
          try {
            const dataUrl = await fileToDataUrl(file);
            onChange(dataUrl);
          } catch {
            toast.error("Couldn't read that image");
          } finally {
            setBusy(false);
            if (inputRef.current) inputRef.current.value = "";
          }
        }}
      />
    </div>
  );
}
