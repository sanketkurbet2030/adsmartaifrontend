import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from './config';

export interface StorageUploadResult {
  storagePath: string;
  downloadUrl: string | null;
  uploadedToStorage: boolean;
}

export async function uploadCampaignFileToStorage(
  uid: string,
  brandId: string,
  file: File,
): Promise<StorageUploadResult> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
  const storagePath = `users/${uid}/uploads/${brandId}/${Date.now()}_${safeName}`;
  try {
    const fileRef = ref(storage, storagePath);
    await uploadBytes(fileRef, file, {
      contentType: file.type || 'application/octet-stream',
    });
    const downloadUrl = await getDownloadURL(fileRef);
    return {
      storagePath,
      downloadUrl,
      uploadedToStorage: true,
    };
  } catch (error) {
    console.warn('Firebase Storage upload fallback (storage bucket may not be enabled yet):', error);
    return {
      storagePath,
      downloadUrl: null,
      uploadedToStorage: false,
    };
  }
}
