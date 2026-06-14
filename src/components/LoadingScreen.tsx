import { Loader2 } from "lucide-react";

export function LoadingScreen() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-zinc-950 text-white">
      <Loader2 className="animate-spin text-indigo-400" size={40} />
      <p className="mt-4 text-zinc-400">Scanning folder…</p>
    </main>
  );
}
