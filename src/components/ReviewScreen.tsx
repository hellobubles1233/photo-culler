import { useState } from "react";
import { ArrowLeft, RotateCcw, Trash2 } from "lucide-react";
import { ConfirmDialog } from "./ConfirmDialog";
import { ReviewPhotoCard } from "./ReviewPhotoCard";
import { PhotoGroup } from "../types";

type ReviewScreenProps = {
  groups: PhotoGroup[];
  keptCount: number;
  onBack: () => void;
  onStartNewPass: () => void;
  onDeleteAll: () => Promise<void>;
  onRescue: (groupId: string) => void;
};

export function ReviewScreen({
  groups,
  keptCount,
  onBack,
  onStartNewPass,
  onDeleteAll,
  onRescue
}: ReviewScreenProps) {
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const fileCount = groups.reduce((total, group) => total + group.files.length, 0);

  return (
    <main className="flex h-screen flex-col bg-zinc-950 text-white">
      <header className="flex items-center justify-between border-b border-zinc-800 px-6 py-4">
        <button
          type="button"
          className="flex items-center gap-2 rounded-lg bg-zinc-800 px-4 py-2 text-sm transition-colors hover:bg-zinc-700"
          onClick={onBack}
        >
          <ArrowLeft size={16} />
          <span>Back to Sorting</span>
        </button>
        <h2 className="text-lg font-semibold text-zinc-200">Marked for Deletion</h2>
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="flex items-center gap-2 rounded-lg bg-zinc-800 px-4 py-2 text-sm transition-colors hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-40"
            onClick={onStartNewPass}
            disabled={keptCount === 0}
          >
            <RotateCcw size={16} />
            <span>Sort Kept Again</span>
          </button>
          <button
            type="button"
            className="flex items-center gap-2 rounded-lg bg-red-600 px-5 py-2 font-medium transition-colors hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-40"
            onClick={() => setIsConfirmOpen(true)}
            disabled={groups.length === 0}
          >
            <Trash2 size={18} />
            <span>Delete All</span>
          </button>
        </div>
      </header>

      <section className="flex-1 overflow-y-auto p-6">
        {groups.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {groups.map((group) => (
              <ReviewPhotoCard key={group.id} group={group} onRescue={onRescue} />
            ))}
          </div>
        ) : keptCount > 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <p className="text-zinc-500">
              No deletions are pending. Start a new pass on your kept photos.
            </p>
            <button
              type="button"
              className="mt-4 flex items-center gap-2 rounded-lg bg-zinc-800 px-4 py-2 text-sm transition-colors hover:bg-zinc-700"
              onClick={onStartNewPass}
            >
              <RotateCcw size={16} />
              <span>Sort Kept Again</span>
            </button>
          </div>
        ) : (
          <div className="flex h-full items-center justify-center">
            <p className="text-zinc-500">Nothing marked for deletion.</p>
          </div>
        )}
      </section>

      {isConfirmOpen ? (
        <ConfirmDialog
          description={`Permanently delete ${groups.length} photos (${fileCount} files including RAW)? This cannot be undone.`}
          onCancel={() => setIsConfirmOpen(false)}
          onConfirm={async () => {
            await onDeleteAll();
            setIsConfirmOpen(false);
          }}
        />
      ) : null}
    </main>
  );
}
