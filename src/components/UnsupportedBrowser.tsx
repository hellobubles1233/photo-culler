import { AlertTriangle } from "lucide-react";

export function UnsupportedBrowser() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-950 px-6 text-white">
      <div className="w-full max-w-md rounded-2xl bg-zinc-900 p-10 text-center shadow-xl">
        <AlertTriangle className="mx-auto mb-6 text-amber-400" size={48} />
        <h1 className="mb-2 text-3xl font-bold">Unsupported Browser</h1>
        <p className="text-zinc-400">
          This app requires the File System Access API. Open it in Chrome or Edge on
          desktop to continue.
        </p>
      </div>
    </main>
  );
}
