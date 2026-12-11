export type ImportFileKind = 'image' | 'video' | 'text';

export const MAX_IMPORT_FILE_BYTES = 30 * 1024 * 1024;

export const MAX_IMAGE_UPLOAD_BYTES = 4 * 1024 * 1024;

export const IMPORT_FILE_ACCEPT = 'image/jpeg,image/png,image/webp,image/gif,video/mp4,video/quicktime,video/webm,text/plain,text/markdown,.txt,.md';

const TEXT_EXTENSIONS = ['.txt', '.md', '.markdown'];

export const classifyFile = (file: Pick<File, 'type' | 'name'>): ImportFileKind | null => {
  if (file.type.startsWith('image/')) {
    return 'image';
  }
  if (file.type.startsWith('video/')) {
    return 'video';
  }
  const name = file.name.toLowerCase();
  if (file.type.startsWith('text/') || TEXT_EXTENSIONS.some((extension) => name.endsWith(extension))) {
    return 'text';
  }
  return null;
};

export const validateImportFile = (file: Pick<File, 'type' | 'name' | 'size'>): string | null => {
  if (!classifyFile(file)) {
    return 'Choose a picture, a video or a text file.';
  }
  if (file.size > MAX_IMPORT_FILE_BYTES) {
    return 'This file is larger than 30 MB.';
  }
  return null;
};

export const needsResize = (file: Pick<File, 'type' | 'size'>): boolean => file.type.startsWith('image/') && file.size > MAX_IMAGE_UPLOAD_BYTES;
