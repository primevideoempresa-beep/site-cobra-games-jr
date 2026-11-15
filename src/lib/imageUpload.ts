import { uploadImageToStorage, StorageUploadResult } from './storageService';

export interface ImageUploadResult {
  imageUrl: string;
  storage: 'firebase' | 'local' | 'inline';
  warning?: string;
  details?: string;
  bucket?: string;
  path?: string;
}

/**
 * Uploads an image file directly to Firebase Storage with full Vercel compatibility
 * (never writes to ephemeral local disk as permanent storage).
 */
export async function uploadImageFile(
  file: File,
  type: 'cover' | 'banner' = 'cover',
  title?: string
): Promise<ImageUploadResult> {
  const result: StorageUploadResult = await uploadImageToStorage(file, type, title);

  return {
    imageUrl: result.imageUrl,
    storage: result.storage === 'publisher-api' ? 'local' : result.storage,
    warning: result.warning,
    details: result.details,
    bucket: result.bucket,
    path: result.path,
  };
}
