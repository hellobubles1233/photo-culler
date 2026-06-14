export type AppMode = "landing" | "loading" | "sorting" | "review";
export type SortDecision = "keep" | "delete";
export type FileKind = "preview" | "raw";

export interface PhotoFile {
  name: string;
  extension: string;
  kind: FileKind;
  handle: FileSystemFileHandle;
}

export interface PhotoGroup {
  id: string;
  basename: string;
  previewFile: PhotoFile | null;
  rawFiles: PhotoFile[];
  files: PhotoFile[];
}
