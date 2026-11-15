import { auth } from './firebase';
import { buildPublisherApiUrl } from './publisherApi';

export interface ImageUploadResult {
  imageUrl: string;
  storage: 'firebase' | 'local' | 'inline';
  warning?: string;
}

const MAX_INLINE_BYTES = 700 * 1024; // 700 KB raw for safe Firestore doc limit

/**
 * Uploads an image file through the Express backend to Firebase Storage,
 * with graceful fallback to local public directory or inline base64 data URL.
 */
export async function uploadImageFile(
  file: File,
  type: 'cover' | 'banner' = 'cover',
  title?: string
): Promise<ImageUploadResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Selecione um arquivo de imagem válido (PNG, JPG, WebP, SVG).');
  }

  // 1. Try server publisher API endpoint (/api/upload/image?type=...)
  try {
    const idToken = await auth.currentUser?.getIdToken();
    if (idToken) {
      const formData = new FormData();
      formData.append('image', file);
      if (title) formData.append('title', title);

      const targetUrl = buildPublisherApiUrl(`/api/upload/image?type=${type}`);
      const response = await fetch(targetUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${idToken}`,
        },
        body: formData,
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.imageUrl) {
          return {
            imageUrl: data.imageUrl,
            storage: data.storage || 'firebase',
            warning: data.storageWarning,
          };
        }
      }
    }
  } catch (serverErr) {
    console.warn('[ImageUpload] Falha na rota do servidor, utilizando fallback local...', serverErr);
  }

  // 2. Fallback to inline Base64 data URL if file <= 700 KB
  if (file.size > MAX_INLINE_BYTES) {
    throw new Error(
      'A imagem excede 700 KB e o servidor de upload não está acessível. Reduza o tamanho ou informe uma URL externa.'
    );
  }

  return new Promise<ImageUploadResult>((resolve, reject) => {
    if (typeof FileReader !== 'undefined') {
      const reader = new FileReader();
      reader.onloadend = () => {
        resolve({
          imageUrl: reader.result as string,
          storage: 'inline',
        });
      };
      reader.onerror = () => reject(new Error('Falha ao processar arquivo de imagem local.'));
      reader.readAsDataURL(file);
    } else {
      file.arrayBuffer()
        .then((buf) => {
          const b64 = Buffer.from(buf).toString('base64');
          resolve({
            imageUrl: `data:${file.type};base64,${b64}`,
            storage: 'inline',
          });
        })
        .catch(() => reject(new Error('Falha ao processar arquivo de imagem local.')));
    }
  });
}
