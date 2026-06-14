import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  FileWarning,
  Loader2,
  Trash2
} from "lucide-react";
import { ControlButton } from "./ControlButton";
import { PhotoGroup } from "../types";

type SortingScreenProps = {
  folderName: string;
  groups: PhotoGroup[];
  currentGroupId: string | null;
  deletedCount: number;
  sortedCount: number;
  totalCount: number;
  onPrev: () => void;
  onNext: () => void;
  onKeep: () => void;
  onDelete: () => void;
  onReview: () => void;
};

export function SortingScreen({
  folderName,
  groups,
  currentGroupId,
  deletedCount,
  sortedCount,
  totalCount,
  onPrev,
  onNext,
  onKeep,
  onDelete,
  onReview
}: SortingScreenProps) {
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({});
  const previewUrlsRef = useRef<Record<string, string>>({});
  const currentIndex = groups.findIndex((group) => group.id === currentGroupId);
  const currentGroup = currentIndex >= 0 ? groups[currentIndex] : null;
  const isReviewDisabled = deletedCount === 0;
  const hasPhotos = groups.length > 0;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) {
        return;
      }

      if (event.key === "ArrowUp") {
        event.preventDefault();
        onKeep();
      }

      if (event.key === "ArrowDown") {
        event.preventDefault();
        onDelete();
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        onPrev();
      }

      if (event.key === "ArrowRight") {
        event.preventDefault();
        onNext();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onDelete, onKeep, onNext, onPrev]);

  useEffect(() => {
    let cancelled = false;
    const targetGroups = groups.slice(Math.max(currentIndex, 0), Math.max(currentIndex, 0) + 3);
    const targetIds = new Set(targetGroups.map((group) => group.id));

    for (const [groupId, url] of Object.entries(previewUrlsRef.current)) {
      if (!targetIds.has(groupId)) {
        URL.revokeObjectURL(url);
        delete previewUrlsRef.current[groupId];
      }
    }

    setPreviewUrls({ ...previewUrlsRef.current });

    const loadMissingPreviews = async () => {
      for (const group of targetGroups) {
        if (!group.previewFile || previewUrlsRef.current[group.id]) {
          continue;
        }

        const file = await group.previewFile.handle.getFile();
        const objectUrl = URL.createObjectURL(file);

        if (cancelled) {
          URL.revokeObjectURL(objectUrl);
          return;
        }

        previewUrlsRef.current[group.id] = objectUrl;
        setPreviewUrls({ ...previewUrlsRef.current });
      }
    };

    void loadMissingPreviews();

    return () => {
      cancelled = true;
    };
  }, [currentIndex, groups]);

  useEffect(() => {
    return () => {
      for (const url of Object.values(previewUrlsRef.current)) {
        URL.revokeObjectURL(url);
      }

      previewUrlsRef.current = {};
    };
  }, []);

  const currentPreviewUrl = currentGroup ? previewUrls[currentGroup.id] : undefined;

  return (
    <main className="flex h-screen flex-col bg-zinc-950 text-white">
      <header className="flex items-center justify-between border-b border-zinc-800 px-6 py-4">
        <p className="font-medium text-zinc-300">{folderName}</p>
        <p className="text-sm text-zinc-400">
          Sorted {sortedCount} / {totalCount}
        </p>
        <button
          type="button"
          className="flex items-center gap-2 rounded-lg bg-zinc-800 px-4 py-2 text-sm transition-colors hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-40"
          onClick={onReview}
          disabled={isReviewDisabled}
        >
          <Trash2 size={16} />
          <span>Review Deletions</span>
        </button>
      </header>

      <section className="relative flex flex-1 items-center justify-center overflow-hidden p-8">
        {currentGroup ? (
          <>
            {currentGroup.previewFile ? (
              currentPreviewUrl ? (
                <img
                  src={currentPreviewUrl}
                  alt={currentGroup.basename}
                  className="max-h-full max-w-full rounded-lg object-contain shadow-2xl"
                />
              ) : (
                <Loader2 className="animate-spin text-indigo-400" size={40} />
              )
            ) : (
              <div className="flex flex-col items-center text-center">
                <FileWarning className="text-zinc-600" size={64} />
                <p className="mt-4 text-zinc-500">{currentGroup.basename}</p>
              </div>
            )}

            <div className="absolute bottom-6 left-6 rounded-lg bg-black/60 px-3 py-1.5 text-sm text-zinc-200">
              <span>{currentGroup.basename}</span>
              {currentGroup.rawFiles.length > 0 ? (
                <span className="ml-2 rounded bg-amber-600/80 px-1.5 py-0.5 text-xs">RAW</span>
              ) : null}
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center text-center">
            <FileWarning className="text-zinc-600" size={64} />
            <p className="mt-4 text-zinc-500">
              {hasPhotos ? "No unsorted photos left." : "No supported photos found."}
            </p>
          </div>
        )}
      </section>

      <footer className="flex items-center justify-center gap-6 border-t border-zinc-800 px-6 py-6">
        <ControlButton
          icon={ArrowLeft}
          label="Prev"
          onClick={onPrev}
          disabled={!currentGroup}
        />
        <ControlButton
          icon={ArrowDown}
          label="Delete"
          onClick={onDelete}
          iconClassName="text-red-400"
          disabled={!currentGroup}
        />
        <ControlButton
          icon={ArrowUp}
          label="Keep"
          onClick={onKeep}
          iconClassName="text-green-400"
          disabled={!currentGroup}
        />
        <ControlButton
          icon={ArrowRight}
          label="Next"
          onClick={onNext}
          disabled={!currentGroup}
        />
      </footer>

      <p className="fixed bottom-4 right-4 text-xs text-zinc-600">
        ↑ Keep · ↓ Delete · ← Prev · → Next
      </p>
    </main>
  );
}
