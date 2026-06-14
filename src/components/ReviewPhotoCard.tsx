import { useEffect, useState } from "react";
import { FileWarning, Undo2 } from "lucide-react";
import { PhotoGroup } from "../types";

type ReviewPhotoCardProps = {
  group: PhotoGroup;
  onRescue: (groupId: string) => void;
};

export function ReviewPhotoCard({ group, onRescue }: ReviewPhotoCardProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;

    const loadPreview = async () => {
      if (!group.previewFile) {
        return;
      }

      const file = await group.previewFile.handle.getFile();
      objectUrl = URL.createObjectURL(file);

      if (cancelled) {
        URL.revokeObjectURL(objectUrl);
        return;
      }

      setPreviewUrl(objectUrl);
    };

    void loadPreview();

    return () => {
      cancelled = true;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [group]);

  return (
    <article className="group relative aspect-square overflow-hidden rounded-lg bg-zinc-900">
      {group.previewFile && previewUrl ? (
        <img src={previewUrl} alt={group.basename} className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full flex-col items-center justify-center px-4 text-center">
          <FileWarning className="text-zinc-600" size={48} />
          <p className="mt-3 text-sm text-zinc-500">{group.basename}</p>
        </div>
      )}

      <div className="absolute bottom-0 inset-x-0 truncate bg-black/70 px-2 py-1 text-xs text-zinc-300">
        {group.basename}
      </div>

      <button
        type="button"
        className="absolute right-2 top-2 rounded-full bg-green-600 p-1.5 opacity-0 transition-opacity hover:bg-green-500 group-hover:opacity-100"
        onClick={() => onRescue(group.id)}
        aria-label={`Rescue ${group.basename}`}
      >
        <Undo2 size={16} />
      </button>
    </article>
  );
}
