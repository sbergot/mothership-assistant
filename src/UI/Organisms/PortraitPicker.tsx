import { useId } from "react";

interface Props {
  value?: string;
  onChange(value: string): void;
  compact?: boolean;
}

function resizeImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the image."));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("This image could not be decoded."));
      image.onload = () => {
        const maxWidth = 360;
        const maxHeight = 480;
        const scale = Math.min(1, maxWidth / image.width, maxHeight / image.height);
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext("2d");
        if (!context) {
          reject(new Error("Image processing is unavailable in this browser."));
          return;
        }
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function PortraitPicker({ value, onChange, compact }: Props) {
  const inputId = useId();
  return (
    <div className={`flex items-center gap-3 ${compact ? "" : "py-2"}`}>
      <div className="h-24 w-[4.5rem] shrink-0 overflow-hidden rounded-xl border border-mother-3 bg-mother-2 shadow-sm">
        {value && (value.startsWith("data:image/") || value.startsWith("https://") || value.startsWith("http://")) ? (
          <img src={value} alt="Character portrait" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center px-1 text-center text-[11px] font-medium text-mother-4">No portrait</div>
        )}
      </div>
      <div className="flex min-w-0 flex-col items-start gap-1">
        <label htmlFor={inputId} className="cursor-pointer rounded-xl border border-mother-5 bg-mother-5 px-3 py-2 text-xs font-semibold normal-case text-white transition-colors hover:bg-mother-6">
          Upload portrait
        </label>
        <input
          id={inputId}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={async (event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            try {
              onChange(await resizeImage(file));
            } catch (error) {
              window.alert(error instanceof Error ? error.message : "Image upload failed.");
            } finally {
              event.target.value = "";
            }
          }}
        />
        {value && (
          <button type="button" className="text-xs font-medium text-mother-4 underline underline-offset-2" onClick={() => onChange("")}>Remove portrait</button>
        )}
        <a className="text-xs font-medium text-mother-4 underline underline-offset-2" href="https://ashen-victor.itch.io/sci-fi-character-portraits-poject" target="_blank" rel="noreferrer">Browse Ashen-Victor portrait pack</a>
        <span className="max-w-xs text-[11px] leading-snug text-mother-4">Download a portrait pack and upload the image here. The free pack is CC BY-NC 4.0: credit the artist; non-commercial use only.</span>
      </div>
    </div>
  );
}
