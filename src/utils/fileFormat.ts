const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'heic', 'heif', 'svg'];
const PDF_EXTENSION = 'pdf';

const MIME_TO_EXTENSION: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/bmp': 'bmp',
  'image/webp': 'webp',
  'image/heic': 'heic',
  'image/heif': 'heif',
  'image/svg+xml': 'svg',
  'video/mp4': 'mp4',
  'video/quicktime': 'mov',
  'video/webm': 'webm',
  'video/x-matroska': 'mkv',
  'video/x-msvideo': 'avi',
  'video/3gpp': '3gp',
  'video/x-m4v': 'm4v',
  'application/pdf': 'pdf',
};

const EXTENSION_TO_MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  bmp: 'image/bmp',
  webp: 'image/webp',
  heic: 'image/heic',
  heif: 'image/heif',
  svg: 'image/svg+xml',
  'mp4': 'video/mp4',
  'mov': 'video/quicktime',
  'webm': 'video/webm',
  'mkv': 'video/x-matroska',
  'avi': 'video/x-msvideo',
  '3gp': 'video/3gpp',
  'm4v': 'video/x-m4v',
  pdf: 'application/pdf',
};

const extractExtension = (value: string) => {
  const normalized = value.trim().toLowerCase();
  const match = normalized.match(/\.([a-z0-9]{2,8})(?:$|[?#;&\s])/);
  return match ? match[1] : '';
};

export const getFileExtension = (
  mimeType: string | null | undefined,
  fileName: string | null | undefined,
  filePath: string | null | undefined
) => {
  const normalizedMime = (mimeType?.split(';')[0]?.trim().toLowerCase()) ?? '';
  const nameExt = fileName ? extractExtension(fileName) : '';
  const pathExt = filePath ? extractExtension(filePath) : '';

  const inferred = nameExt || pathExt;
  if (inferred) {
    return inferred;
  }

  return MIME_TO_EXTENSION[normalizedMime] ?? 'bin';
};

export const getFileMimeType = (extension: string) => {
  const normalized = extension.trim().toLowerCase();
  return EXTENSION_TO_MIME[normalized] ?? 'application/octet-stream';
};

export const isImageMimeType = (mimeType: string | null | undefined) => {
  const normalized = (mimeType?.split(';')[0]?.trim().toLowerCase()) ?? '';
  return normalized.startsWith('image/');
};

export const isPdfMimeType = (mimeType: string | null | undefined) => {
  const normalized = (mimeType?.split(';')[0]?.trim().toLowerCase()) ?? '';
  return normalized === 'application/pdf';
};

export const isImageFile = (mimeType: string | null | undefined, name: string, path: string) => {
  if (isImageMimeType(mimeType)) {
    return true;
  }
  const nameExt = extractExtension(name);
  const pathExt = extractExtension(path);
  return IMAGE_EXTENSIONS.includes(nameExt) || IMAGE_EXTENSIONS.includes(pathExt);
};

export const isPdfFile = (mimeType: string | null | undefined, name: string, path: string) => {
  if (isPdfMimeType(mimeType)) {
    return true;
  }
  const nameExt = extractExtension(name);
  const pathExt = extractExtension(path);
  return nameExt === PDF_EXTENSION || pathExt === PDF_EXTENSION;
};

export const isProbablyFileSource = (mimeType: string | null | undefined, name: string, path: string) => {
  return isImageFile(mimeType, name, path) || isPdfFile(mimeType, name, path);
};

export const getFileIcon = (mimeType: string) => {
  if (isImageMimeType(mimeType)) {
    return 'file-image-outline';
  }
  if (mimeType.toLowerCase().startsWith('video/')) return 'video-outline';
  if (mimeType === 'application/pdf') {
    return 'file-pdf-box';
  }
  return 'file-outline';
};
