import { create } from "zustand";
import { deletePhotoGroups, pickDirectory, scanDirectory, isPickerAbort } from "../lib/fs";
import { AppMode, PhotoGroup, SortDecision } from "../types";

const STORAGE_KEY = "photo-culler:decisions";

type DecisionMap = Record<string, SortDecision>;

type PhotoCullerState = {
  mode: AppMode;
  folderHandle: FileSystemDirectoryHandle | null;
  folderName: string;
  groups: PhotoGroup[];
  decisions: DecisionMap;
  currentGroupId: string | null;
  toastMessage: string | null;
  pickFolder: () => Promise<void>;
  loadFolder: (directoryHandle: FileSystemDirectoryHandle) => Promise<void>;
  goToSorting: () => void;
  goToReview: () => void;
  goToPrevious: () => void;
  goToNext: () => void;
  markCurrent: (decision: SortDecision) => void;
  setDecision: (groupId: string, decision: SortDecision) => void;
  startNewPass: () => void;
  deleteMarkedGroups: () => Promise<void>;
  clearToast: () => void;
};

const buildDecisionStorageKey = (folderName: string, groupId: string) =>
  `${folderName.toLowerCase()}::${groupId.toLowerCase()}`;

const readPersistedDecisions = (): DecisionMap => {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored ? (JSON.parse(stored) as DecisionMap) : {};
  } catch {
    return {};
  }
};

const writePersistedDecisions = (decisions: DecisionMap) => {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(decisions));
};

const clearPersistedDecisions = (folderName: string, groupIds: string[]) => {
  if (groupIds.length === 0) {
    return;
  }

  const decisions = readPersistedDecisions();

  for (const groupId of groupIds) {
    delete decisions[buildDecisionStorageKey(folderName, groupId)];
  }

  writePersistedDecisions(decisions);
};

const persistDecision = (folderName: string, groupId: string, decision: SortDecision | null) => {
  const decisions = readPersistedDecisions();
  const storageKey = buildDecisionStorageKey(folderName, groupId);

  if (decision) {
    decisions[storageKey] = decision;
  } else {
    delete decisions[storageKey];
  }

  writePersistedDecisions(decisions);
};

const readFolderDecisions = (folderName: string, groups: PhotoGroup[]) => {
  const persisted = readPersistedDecisions();

  return groups.reduce<DecisionMap>((result, group) => {
    const decision = persisted[buildDecisionStorageKey(folderName, group.id)];

    if (decision) {
      result[group.id] = decision;
    }

    return result;
  }, {});
};

const getUnsortedGroups = (groups: PhotoGroup[], decisions: DecisionMap) =>
  groups.filter((group) => !decisions[group.id]);

const getDeletedGroups = (groups: PhotoGroup[], decisions: DecisionMap) =>
  groups.filter((group) => decisions[group.id] === "delete");

const getKeptGroups = (groups: PhotoGroup[], decisions: DecisionMap) =>
  groups.filter((group) => decisions[group.id] === "keep");

const chooseCurrentGroupId = (groups: PhotoGroup[], decisions: DecisionMap) =>
  getUnsortedGroups(groups, decisions)[0]?.id ?? null;

export const useStore = create<PhotoCullerState>((set, get) => ({
  mode: "landing",
  folderHandle: null,
  folderName: "",
  groups: [],
  decisions: {},
  currentGroupId: null,
  toastMessage: null,
  pickFolder: async () => {
    try {
      const directoryHandle = await pickDirectory();
      await get().loadFolder(directoryHandle);
    } catch (error) {
      if (!isPickerAbort(error)) {
        console.error(error);
      }
    }
  },
  loadFolder: async (directoryHandle) => {
    set({
      mode: "loading",
      folderHandle: directoryHandle,
      folderName: directoryHandle.name,
      groups: [],
      decisions: {},
      currentGroupId: null,
      toastMessage: null
    });

    const groups = await scanDirectory(directoryHandle);
    const decisions = readFolderDecisions(directoryHandle.name, groups);
    const currentGroupId = chooseCurrentGroupId(groups, decisions);
    const deletedGroups = getDeletedGroups(groups, decisions);

    // When a folder only contains previously kept photos, reopen it as a fresh pass.
    if (groups.length > 0 && !currentGroupId && deletedGroups.length === 0) {
      const keptGroups = getKeptGroups(groups, decisions);
      clearPersistedDecisions(
        directoryHandle.name,
        keptGroups.map((group) => group.id)
      );

      set({
        mode: "sorting",
        folderHandle: directoryHandle,
        folderName: directoryHandle.name,
        groups,
        decisions: {},
        currentGroupId: groups[0]?.id ?? null,
        toastMessage: `Started a new pass with ${groups.length} photos.`
      });

      return;
    }

    set({
      mode: groups.length > 0 && !currentGroupId ? "review" : "sorting",
      folderHandle: directoryHandle,
      folderName: directoryHandle.name,
      groups,
      decisions,
      currentGroupId
    });
  },
  goToSorting: () => {
    const { groups, decisions, currentGroupId } = get();
    const unsortedGroups = getUnsortedGroups(groups, decisions);

    set({
      mode: "sorting",
      currentGroupId: currentGroupId ?? unsortedGroups[0]?.id ?? null
    });
  },
  goToReview: () => {
    set({ mode: "review" });
  },
  goToPrevious: () => {
    const { groups, decisions, currentGroupId } = get();
    const unsortedGroups = getUnsortedGroups(groups, decisions);

    if (unsortedGroups.length === 0) {
      return;
    }

    const currentIndex = unsortedGroups.findIndex((group) => group.id === currentGroupId);
    const previousIndex = currentIndex <= 0 ? 0 : currentIndex - 1;

    set({ currentGroupId: unsortedGroups[previousIndex]?.id ?? null });
  },
  goToNext: () => {
    const { groups, decisions, currentGroupId } = get();
    const unsortedGroups = getUnsortedGroups(groups, decisions);

    if (unsortedGroups.length === 0) {
      return;
    }

    const currentIndex = unsortedGroups.findIndex((group) => group.id === currentGroupId);
    const nextIndex =
      currentIndex < 0 ? 0 : Math.min(currentIndex + 1, unsortedGroups.length - 1);

    set({ currentGroupId: unsortedGroups[nextIndex]?.id ?? null });
  },
  markCurrent: (decision) => {
    const { folderName, groups, decisions, currentGroupId } = get();
    const unsortedGroups = getUnsortedGroups(groups, decisions);
    const currentIndex = unsortedGroups.findIndex((group) => group.id === currentGroupId);

    if (currentIndex < 0) {
      return;
    }

    const currentGroup = unsortedGroups[currentIndex];
    const nextDecisions = {
      ...decisions,
      [currentGroup.id]: decision
    };

    persistDecision(folderName, currentGroup.id, decision);

    const nextUnsortedGroups = getUnsortedGroups(groups, nextDecisions);

    if (nextUnsortedGroups.length === 0) {
      set({
        mode: "review",
        decisions: nextDecisions,
        currentGroupId: null
      });
      return;
    }

    const nextIndex = Math.min(currentIndex, nextUnsortedGroups.length - 1);

    set({
      mode: "sorting",
      decisions: nextDecisions,
      currentGroupId: nextUnsortedGroups[nextIndex]?.id ?? null
    });
  },
  setDecision: (groupId, decision) => {
    const { folderName, groups, decisions, currentGroupId } = get();
    const nextDecisions = {
      ...decisions,
      [groupId]: decision
    };

    persistDecision(folderName, groupId, decision);

    const unsortedGroups = getUnsortedGroups(groups, nextDecisions);

    set({
      decisions: nextDecisions,
      currentGroupId: currentGroupId ?? unsortedGroups[0]?.id ?? null
    });
  },
  startNewPass: () => {
    const { folderName, groups, decisions } = get();
    const keptGroups = getKeptGroups(groups, decisions);

    if (keptGroups.length === 0) {
      return;
    }

    const keptIds = new Set(keptGroups.map((group) => group.id));
    clearPersistedDecisions(folderName, [...keptIds]);

    const nextDecisions = Object.fromEntries(
      Object.entries(decisions).filter(([, decision]) => decision !== "keep")
    );

    set({
      mode: "sorting",
      decisions: nextDecisions,
      currentGroupId: chooseCurrentGroupId(groups, nextDecisions),
      toastMessage: `Started a new pass with ${keptGroups.length} photos.`
    });
  },
  deleteMarkedGroups: async () => {
    const { folderHandle, folderName, groups, decisions } = get();

    if (!folderHandle) {
      return;
    }

    const groupsToDelete = getDeletedGroups(groups, decisions);

    if (groupsToDelete.length === 0) {
      return;
    }

    const deletedIds = new Set(groupsToDelete.map((group) => group.id));
    const { photosDeleted } = await deletePhotoGroups(folderHandle, groupsToDelete);

    for (const group of groupsToDelete) {
      persistDecision(folderName, group.id, null);
    }

    const nextGroups = groups.filter((group) => !deletedIds.has(group.id));
    const nextDecisions = Object.fromEntries(
      Object.entries(decisions).filter(([groupId]) => !deletedIds.has(groupId))
    );

    set({
      mode: "review",
      groups: nextGroups,
      decisions: nextDecisions,
      currentGroupId: chooseCurrentGroupId(nextGroups, nextDecisions),
      toastMessage: `Deleted ${photosDeleted} photos.`
    });
  },
  clearToast: () => {
    set({ toastMessage: null });
  }
}));

export const selectUnsortedGroups = (groups: PhotoGroup[], decisions: DecisionMap) =>
  getUnsortedGroups(groups, decisions);

export const selectDeletedGroups = (groups: PhotoGroup[], decisions: DecisionMap) =>
  getDeletedGroups(groups, decisions);

export const selectKeptGroups = (groups: PhotoGroup[], decisions: DecisionMap) =>
  getKeptGroups(groups, decisions);
