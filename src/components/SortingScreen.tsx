import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Expand,
  FileWarning,
  Loader2,
  Minimize2,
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

type NavigationKey = "ArrowLeft" | "ArrowRight";

const getHoldRepeatDelay = (elapsedMs: number) => {
  if (elapsedMs < 750) {
    return 160;
  }

  if (elapsedMs < 1800) {
    return 100;
  }

  if (elapsedMs < 3200) {
    return 65;
  }

  return 40;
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
  const viewerRef = useRef<HTMLElement | null>(null);
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({});
  const previewUrlsRef = useRef<Record<string, string>>({});
  const navHoldTimeoutRef = useRef<number | null>(null);
  const navHoldStartedAtRef = useRef<number | null>(null);
  const navHoldActionRef = useRef<(() => void) | null>(null);
  const activeNavKeyRef = useRef<NavigationKey | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const currentIndex = groups.findIndex((group) => group.id === currentGroupId);
  const currentGroup = currentIndex >= 0 ? groups[currentIndex] : null;
  const isReviewDisabled = deletedCount === 0;
  const hasPhotos = groups.length > 0;
  const isFullscreenSupported = typeof document !== "undefined" && document.fullscreenEnabled;

  const stopNavHold = () => {
    if (navHoldTimeoutRef.current !== null) {
      window.clearTimeout(navHoldTimeoutRef.current);
      navHoldTimeoutRef.current = null;
    }

    activeNavKeyRef.current = null;
    navHoldStartedAtRef.current = null;
    navHoldActionRef.current = null;
  };

  const scheduleHeldNavigation = () => {
    if (!navHoldActionRef.current || navHoldStartedAtRef.current === null) {
      return;
    }

    const elapsedMs = performance.now() - navHoldStartedAtRef.current;
    const delay = getHoldRepeatDelay(elapsedMs);

    navHoldTimeoutRef.current = window.setTimeout(() => {
      navHoldActionRef.current?.();
      scheduleHeldNavigation();
    }, delay);
  };

  const startNavHold = (key: NavigationKey) => {
    stopNavHold();

    const action = key === "ArrowLeft" ? onPrev : onNext;

    activeNavKeyRef.current = key;
    navHoldActionRef.current = action;
    navHoldStartedAtRef.current = performance.now();
    action();

    navHoldTimeoutRef.current = window.setTimeout(() => {
      navHoldActionRef.current?.();
      scheduleHeldNavigation();
    }, 240);
  };

  const toggleFullscreen = async () => {
    const viewer = viewerRef.current;

    if (!viewer || !isFullscreenSupported) {
      return;
    }

    try {
      if (document.fullscreenElement === viewer) {
        await document.exitFullscreen();
        return;
      }

      await viewer.requestFullscreen();
    } catch (error) {
      console.error("Failed to toggle fullscreen viewer.", error);
    }
  };

  useEffect(() => {
    const syncFullscreenState = () => {
      setIsFullscreen(document.fullscreenElement === viewerRef.current);
    };

    syncFullscreenState();
    document.addEventListener("fullscreenchange", syncFullscreenState);

    return () => {
      document.removeEventListener("fullscreenchange", syncFullscreenState);
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }

      const target = event.target;

      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT")
      ) {
        return;
      }

      if (event.key === "f" || event.key === "F") {
        event.preventDefault();
        void toggleFullscreen();
        return;
      }

      if (event.key === "ArrowUp") {
        if (event.repeat) {
          return;
        }

        event.preventDefault();
        onKeep();
        return;
      }

      if (event.key === "ArrowDown") {
        if (event.repeat) {
          return;
        }

        event.preventDefault();
        onDelete();
        return;
      }

      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();

        if (activeNavKeyRef.current === event.key) {
          return;
        }

        startNavHold(event.key);
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.key !== activeNavKeyRef.current) {
        return;
      }

      stopNavHold();
    };

    const handleWindowBlur = () => {
      stopNavHold();
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleWindowBlur);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleWindowBlur);
      stopNavHold();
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
      stopNavHold();

      for (const url of Object.values(previewUrlsRef.current)) {
        URL.revokeObjectURL(url);
      }

      previewUrlsRef.current = {};
    };
  }, []);

  const currentPreviewUrl = currentGroup ? previewUrls[currentGroup.id] : undefined;
  const controls = (
    <>
      <ControlButton
        icon={ArrowLeft}
        label="Prev"
        onClick={onPrev}
        onPressStart={() => startNavHold("ArrowLeft")}
        onPressEnd={stopNavHold}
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
        onPressStart={() => startNavHold("ArrowRight")}
        onPressEnd={stopNavHold}
        disabled={!currentGroup}
      />
    </>
  );
  const fullscreenControls = (
    <div className="pointer-events-none absolute inset-x-0 top-4 z-20 flex justify-center px-4 sm:top-5">
      <div className="pointer-events-auto flex items-center gap-1 rounded-[1.1rem] border border-white/10 bg-black/24 px-1.5 py-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.32)] backdrop-blur-3xl">
        <ControlButton
          icon={ArrowLeft}
          label="Prev"
          onClick={onPrev}
          onPressStart={() => startNavHold("ArrowLeft")}
          onPressEnd={stopNavHold}
          buttonChromeClassName="h-[1.85rem] w-[1.85rem] rounded-[0.7rem] bg-white/8 hover:bg-white/14"
          buttonClassName="shrink-0"
          iconSize={17}
          showLabel={false}
          disabled={!currentGroup}
        />
        <ControlButton
          icon={ArrowDown}
          label="Delete"
          onClick={onDelete}
          iconClassName="text-rose-300"
          buttonChromeClassName="h-[1.85rem] w-[1.85rem] rounded-[0.7rem] bg-white/6 hover:bg-white/12"
          buttonClassName="shrink-0"
          iconSize={17}
          showLabel={false}
          disabled={!currentGroup}
        />
        <ControlButton
          icon={ArrowUp}
          label="Keep"
          onClick={onKeep}
          iconClassName="text-emerald-300"
          buttonChromeClassName="h-[1.85rem] w-[1.85rem] rounded-[0.7rem] bg-white/6 hover:bg-white/12"
          buttonClassName="shrink-0"
          iconSize={17}
          showLabel={false}
          disabled={!currentGroup}
        />
        <ControlButton
          icon={ArrowRight}
          label="Next"
          onClick={onNext}
          onPressStart={() => startNavHold("ArrowRight")}
          onPressEnd={stopNavHold}
          buttonChromeClassName="h-[1.85rem] w-[1.85rem] rounded-[0.7rem] bg-white/8 hover:bg-white/14"
          buttonClassName="shrink-0"
          iconSize={17}
          showLabel={false}
          disabled={!currentGroup}
        />
      </div>
    </div>
  );

  return (
    <main
      ref={viewerRef}
      className={`relative flex h-screen flex-col text-white ${
        isFullscreen ? "bg-black" : "bg-zinc-950"
      }`}
    >
      {isFullscreen ? (
        <>
          <div className="pointer-events-none absolute left-4 top-4 z-20 sm:left-5 sm:top-5">
            <div className="pointer-events-auto rounded-full border border-white/10 bg-black/24 px-4 py-2 text-sm text-zinc-100 shadow-lg backdrop-blur-3xl">
              <span className="font-medium">{folderName}</span>
              <span className="mx-2 text-zinc-400">•</span>
              <span className="text-zinc-300">
                Sorted {sortedCount} / {totalCount}
              </span>
            </div>
          </div>

          {fullscreenControls}

          <div className="pointer-events-none absolute right-4 top-4 z-20 sm:right-5 sm:top-5">
            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                className="flex items-center gap-2 rounded-full border border-white/10 bg-black/24 px-4 py-2 text-sm text-zinc-100 shadow-lg backdrop-blur-3xl transition-colors hover:bg-black/36 disabled:cursor-not-allowed disabled:opacity-40"
                onClick={onReview}
                disabled={isReviewDisabled}
              >
                <Trash2 size={16} />
                <span>Review</span>
              </button>
              {isFullscreenSupported ? (
                <button
                  type="button"
                  className="flex items-center gap-2 rounded-full border border-white/10 bg-black/24 px-4 py-2 text-sm text-zinc-100 shadow-lg backdrop-blur-3xl transition-colors hover:bg-black/36"
                  onClick={() => {
                    void toggleFullscreen();
                  }}
                >
                  <Minimize2 size={16} />
                  <span>Exit</span>
                </button>
              ) : null}
            </div>
          </div>
        </>
      ) : (
        <header className="flex items-center justify-between border-b border-zinc-800 px-6 py-4">
          <p className="font-medium text-zinc-300">{folderName}</p>
          <p className="text-sm text-zinc-400">
            Sorted {sortedCount} / {totalCount}
          </p>
          <div className="flex items-center gap-3">
            {isFullscreenSupported ? (
              <button
                type="button"
                className="flex items-center gap-2 rounded-lg bg-zinc-800 px-4 py-2 text-sm transition-colors hover:bg-zinc-700"
                onClick={() => {
                  void toggleFullscreen();
                }}
              >
                <Expand size={16} />
                <span>Fullscreen</span>
              </button>
            ) : null}
            <button
              type="button"
              className="flex items-center gap-2 rounded-lg bg-zinc-800 px-4 py-2 text-sm transition-colors hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-40"
              onClick={onReview}
              disabled={isReviewDisabled}
            >
              <Trash2 size={16} />
              <span>Review Deletions</span>
            </button>
          </div>
        </header>
      )}

      <section
        className={`relative flex flex-1 items-center justify-center overflow-hidden ${
          isFullscreen ? "p-2 sm:p-4" : "p-8"
        }`}
      >
        {currentGroup ? (
          <>
            {currentGroup.previewFile ? (
              currentPreviewUrl ? (
                <img
                  src={currentPreviewUrl}
                  alt={currentGroup.basename}
                  className={`max-h-full max-w-full object-contain shadow-2xl ${
                    isFullscreen ? "h-full w-full rounded-md" : "rounded-xl"
                  }`}
                  onDoubleClick={() => {
                    void toggleFullscreen();
                  }}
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

            <div
              className={`absolute rounded-lg bg-black/60 px-3 py-1.5 text-sm text-zinc-200 ${
                isFullscreen ? "bottom-4 left-4" : "bottom-6 left-6"
              }`}
            >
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

      {isFullscreen ? (
        <>
          <p className="absolute bottom-5 right-5 z-20 rounded-full border border-white/10 bg-black/20 px-3 py-1 text-xs text-zinc-300 backdrop-blur-3xl">
            Hold ← or → to scan faster · Press F to exit
          </p>
        </>
      ) : (
        <>
          <footer className="flex items-center justify-center gap-6 border-t border-zinc-800 px-6 py-6">
            {controls}
          </footer>
          <p className="fixed bottom-4 right-4 text-xs text-zinc-600">
            ↑ Keep · ↓ Delete · Hold ← or → to scan faster · F Fullscreen
          </p>
        </>
      )}
    </main>
  );
}
