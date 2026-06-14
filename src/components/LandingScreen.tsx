import { FolderOpen, Images } from "lucide-react";

type LandingScreenProps = {
  onSelectFolder: () => Promise<void>;
};

export function LandingScreen({ onSelectFolder }: LandingScreenProps) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-950 px-6 text-white">
      <div className="w-full max-w-md rounded-2xl bg-zinc-900 p-10 text-center shadow-xl">
        <Images className="mx-auto mb-6 text-indigo-400" size={48} />
        <h1 className="mb-2 text-3xl font-bold">Photo Culler</h1>
        <p className="mb-8 text-zinc-400">Pick a folder to start sorting your photos.</p>
        <button
          type="button"
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 font-medium text-white transition-colors hover:bg-indigo-500"
          onClick={() => void onSelectFolder()}
        >
          <FolderOpen size={20} />
          <span>Select Folder</span>
        </button>
        <p className="mt-4 text-sm text-zinc-500">Works in Chrome &amp; Edge only.</p>
      </div>
    </main>
  );
}
