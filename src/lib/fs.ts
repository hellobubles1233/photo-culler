import { PhotoFile, PhotoGroup } from "../types";

const PREVIEW_EXTENSIONS = new Set(["jpg", "jpeg", "png"]);
const RAW_EXTENSIONS = new Set(["arw", "cr2", "nef", "dng"]);
const PREVIEW_PRIORITY = ["jpg", "jpeg", "png"];

type SupportedFile = {
  basename: string;
  normalizedBasename: string;
  extension: string;
  kind: PhotoFile["kind"];
};

type MutablePhotoGroup = {
  id: string;
  basename: string;
  previewCandidates: PhotoFile[];
  rawFiles: PhotoFile[];
  files: PhotoFile[];
};

export const isFileSystemAccessSupported = () =>
  typeof window !== "undefined" && "showDirectoryPicker" in window;

export const pickDirectory = () => window.showDirectoryPicker({ mode: "readwrite" });

export const isPickerAbort = (error: unknown) =>
  error instanceof DOMException && error.name === "AbortError";

const parseSupportedFile = (name: string): SupportedFile | null => {
  const extensionIndex = name.lastIndexOf(".");

  if (extensionIndex <= 0) {
    return null;
  }

  const basename = name.slice(0, extensionIndex);
  const extension = name.slice(extensionIndex + 1).toLowerCase();

  if (PREVIEW_EXTENSIONS.has(extension)) {
    return {
      basename,
      normalizedBasename: basename.toLowerCase(),
      extension,
      kind: "preview"
    };
  }

  if (RAW_EXTENSIONS.has(extension)) {
    return {
      basename,
      normalizedBasename: basename.toLowerCase(),
      extension,
      kind: "raw"
    };
  }

  return null;
};

const pickPreviewFile = (previewCandidates: PhotoFile[]) =>
  [...previewCandidates].sort((left, right) => {
    const leftPriority = PREVIEW_PRIORITY.indexOf(left.extension);
    const rightPriority = PREVIEW_PRIORITY.indexOf(right.extension);

    if (leftPriority !== rightPriority) {
      return leftPriority - rightPriority;
    }

    return left.name.localeCompare(right.name, undefined, { sensitivity: "base" });
  })[0] ?? null;

export const scanDirectory = async (directoryHandle: FileSystemDirectoryHandle): Promise<PhotoGroup[]> => {
  const groups = new Map<string, MutablePhotoGroup>();

  // Group previewable images and RAW sidecars by a shared, case-insensitive basename.
  for await (const entry of directoryHandle.values()) {
    if (entry.kind !== "file") {
      continue;
    }

    const parsed = parseSupportedFile(entry.name);

    if (!parsed) {
      continue;
    }

    const fileHandle = entry as FileSystemFileHandle;

    const existingGroup = groups.get(parsed.normalizedBasename);
    const group =
      existingGroup ??
      {
        id: parsed.normalizedBasename,
        basename: parsed.basename,
        previewCandidates: [],
        rawFiles: [],
        files: []
      };

    const file: PhotoFile = {
      name: fileHandle.name,
      extension: parsed.extension,
      kind: parsed.kind,
      handle: fileHandle
    };

    if (parsed.kind === "preview") {
      group.previewCandidates.push(file);
      group.basename = parsed.basename;
    } else {
      group.rawFiles.push(file);
    }

    group.files.push(file);
    groups.set(parsed.normalizedBasename, group);
  }

  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

  return [...groups.values()]
    .map((group) => ({
      id: group.id,
      basename: group.basename,
      previewFile: pickPreviewFile(group.previewCandidates),
      rawFiles: group.rawFiles,
      files: [...group.files].sort((left, right) => collator.compare(left.name, right.name))
    }))
    .sort((left, right) => collator.compare(left.basename, right.basename));
};

export const deletePhotoGroups = async (
  directoryHandle: FileSystemDirectoryHandle,
  groups: PhotoGroup[]
) => {
  let filesDeleted = 0;

  for (const group of groups) {
    for (const file of group.files) {
      await directoryHandle.removeEntry(file.name);
      filesDeleted += 1;
    }
  }

  return {
    photosDeleted: groups.length,
    filesDeleted
  };
};
