import { useEffect } from "react";
import { LandingScreen } from "./components/LandingScreen";
import { LoadingScreen } from "./components/LoadingScreen";
import { ReviewScreen } from "./components/ReviewScreen";
import { SortingScreen } from "./components/SortingScreen";
import { UnsupportedBrowser } from "./components/UnsupportedBrowser";
import { isFileSystemAccessSupported } from "./lib/fs";
import {
  selectDeletedGroups,
  selectKeptGroups,
  selectUnsortedGroups,
  useStore
} from "./store/useStore";

export default function App() {
  const mode = useStore((state) => state.mode);
  const folderName = useStore((state) => state.folderName);
  const groups = useStore((state) => state.groups);
  const decisions = useStore((state) => state.decisions);
  const currentGroupId = useStore((state) => state.currentGroupId);
  const toastMessage = useStore((state) => state.toastMessage);
  const pickFolder = useStore((state) => state.pickFolder);
  const goToSorting = useStore((state) => state.goToSorting);
  const goToReview = useStore((state) => state.goToReview);
  const goToPrevious = useStore((state) => state.goToPrevious);
  const goToNext = useStore((state) => state.goToNext);
  const markCurrent = useStore((state) => state.markCurrent);
  const setDecision = useStore((state) => state.setDecision);
  const startNewPass = useStore((state) => state.startNewPass);
  const deleteMarkedGroups = useStore((state) => state.deleteMarkedGroups);
  const clearToast = useStore((state) => state.clearToast);
  const unsortedGroups = selectUnsortedGroups(groups, decisions);
  const deletedGroups = selectDeletedGroups(groups, decisions);
  const keptGroups = selectKeptGroups(groups, decisions);

  useEffect(() => {
    if (!toastMessage) {
      return;
    }

    const timeout = window.setTimeout(() => {
      clearToast();
    }, 3000);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [clearToast, toastMessage]);

  if (!isFileSystemAccessSupported()) {
    return <UnsupportedBrowser />;
  }

  return (
    <>
      {mode === "landing" ? <LandingScreen onSelectFolder={pickFolder} /> : null}
      {mode === "loading" ? <LoadingScreen /> : null}
      {mode === "sorting" ? (
        <SortingScreen
          folderName={folderName}
          groups={unsortedGroups}
          currentGroupId={currentGroupId}
          deletedCount={deletedGroups.length}
          sortedCount={groups.length - unsortedGroups.length}
          totalCount={groups.length}
          onPrev={goToPrevious}
          onNext={goToNext}
          onKeep={() => markCurrent("keep")}
          onDelete={() => markCurrent("delete")}
          onReview={goToReview}
        />
      ) : null}
      {mode === "review" ? (
        <ReviewScreen
          groups={deletedGroups}
          keptCount={keptGroups.length}
          onBack={goToSorting}
          onStartNewPass={startNewPass}
          onDeleteAll={deleteMarkedGroups}
          onRescue={(groupId) => setDecision(groupId, "keep")}
        />
      ) : null}

      {toastMessage ? (
        <div className="fixed left-1/2 top-4 z-[60] -translate-x-1/2 rounded-lg bg-zinc-800 px-4 py-2 text-sm text-zinc-100 shadow-lg">
          {toastMessage}
        </div>
      ) : null}
    </>
  );
}
