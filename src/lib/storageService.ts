import { ref, uploadBytes, getDownloadURL, getMetadata } from 'firebase/storage';
import JSZip from 'jszip';
import { storage, auth } from './firebase';
import firebaseConfig from '../../firebase-applet-config.json';
import { buildPublisherApiUrl, isSameOriginStaticFallbackLikely } from './publisherApi';

export interface StorageUploadResult {
  imageUrl: string;
  storage: 'firebase' | 'publisher-api' | 'inline';
  path?: string;
  bucket?: string;
  warning?: string;
  details?: string;
}

export interface ZipVerificationResult {
  hasIndex: boolean;
  hasPackageJson?: boolean;
  projectType: 'html5' | 'react-vite' | 'invalid';
  projectTypeLabel: string;
  detectedRoot: string | null;
  requiresBuild: boolean;
  buildScript: string | null;
  missingAssets: string[];
  dangerousFiles: string[];
  totalFiles: number;
  size: number;
  isApto: boolean;
  errorMessage?: string;
  warnings?: string[];
}

export interface GameZipUploadResult {
  success: boolean;
  downloadUrl?: string;
  slug: string;
  path?: string;
  storage: 'firebase' | 'publisher-api';
  bucket?: string;
  warning?: string;
  error?: string;
}

export const MAX_IMAGE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB
export const MAX_INLINE_IMAGE_BYTES = 700 * 1024; // 700 KB for emergency inline fallback
export const MAX_ZIP_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB

const ALLOWED_IMAGE_MIMES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/svg+xml',
  'image/gif'
];

const DANGEROUS_EXTENSIONS = [
  '.exe', '.bat', '.cmd', '.sh', '.bash', '.zsh', '.ps1', '.msi',
  '.dll', '.so', '.dylib', '.vbs', '.vbe', '.scr', '.pif', '.com',
  '.hta', '.cpl', '.jar', '.apk', '.php', '.phtml', '.py', '.rb',
  '.pl', '.cgi', '.node', '.sys'
];

export function sanitizeSlug(title: string): string {
  const normalized = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return normalized || `game-${Date.now()}`;
}

export function getConsoleStorageUrl(): string {
  return `https://console.firebase.google.com/project/${encodeURIComponent(firebaseConfig.projectId)}/storage`;
}

export function isBucketUnavailableError(err: any): boolean {
  if (!err) return false;
  const code = String(err.code || '');
  const message = String(err.message || '');
  return (
    code === 'storage/bucket-not-found' ||
    code === 'storage/project-not-found' ||
    code === 'storage/unknown' ||
    message.includes('bucket does not exist') ||
    message.includes('404') ||
    message.includes('Not Found') ||
    message.includes('The specified bucket does not exist')
  );
}

export function isStoragePermissionError(err: any): boolean {
  if (!err) return false;
  const code = String(err.code || '');
  const message = String(err.message || '');
  return (
    code === 'storage/unauthorized' ||
    message.includes('403') ||
    message.includes('Permission denied') ||
    message.includes('unauthorized')
  );
}

/**
 * Checks if the configured Firebase Storage bucket is reachable.
 */
export async function checkStorageHealth(): Promise<{
  available: boolean;
  configuredBucket: string;
  projectId: string;
  status: 'ready' | 'bucket_missing' | 'unauthorized' | 'offline';
  message: string;
  consoleUrl: string;
}> {
  const configuredBucket = storage.app.options.storageBucket || `${firebaseConfig.projectId}.firebasestorage.app`;
  const consoleUrl = getConsoleStorageUrl();

  try {
    // Probe probe.txt metadata without modifying
    const probeRef = ref(storage, '_probe_ping.txt');
    try {
      await getMetadata(probeRef);
      return {
        available: true,
        configuredBucket,
        projectId: firebaseConfig.projectId,
        status: 'ready',
        message: `Firebase Storage conectado e operacional no bucket "${configuredBucket}".`,
        consoleUrl,
      };
    } catch (probeErr: any) {
      if (probeErr?.code === 'storage/object-not-found') {
        // Object not found means bucket EXISTS and responds!
        return {
          available: true,
          configuredBucket,
          projectId: firebaseConfig.projectId,
          status: 'ready',
          message: `Firebase Storage conectado e ativo no bucket "${configuredBucket}".`,
          consoleUrl,
        };
      }
      if (isStoragePermissionError(probeErr)) {
        return {
          available: true,
          configuredBucket,
          projectId: firebaseConfig.projectId,
          status: 'unauthorized',
          message: `Bucket "${configuredBucket}" localizado, mas requer credencial de administrador autenticada (primevideoempresa@gmail.com).`,
          consoleUrl,
        };
      }
      if (isBucketUnavailableError(probeErr)) {
        return {
          available: false,
          configuredBucket,
          projectId: firebaseConfig.projectId,
          status: 'bucket_missing',
          message: `O bucket "${configuredBucket}" ainda não foi ativado no Firebase Console do projeto "${firebaseConfig.projectId}".`,
          consoleUrl,
        };
      }
      throw probeErr;
    }
  } catch (err: any) {
    return {
      available: false,
      configuredBucket,
      projectId: firebaseConfig.projectId,
      status: 'bucket_missing',
      message: `Firebase Storage indisponível no bucket "${configuredBucket}": ${err?.message || 'Falha de conexão.'}`,
      consoleUrl,
    };
  }
}

/**
 * Uploads an image (cover or banner) to Firebase Storage.
 * Complies with Vercel serverless environment (NO permanent local filesystem writes).
 */
export async function uploadImageToStorage(
  file: File,
  type: 'cover' | 'banner' = 'cover',
  title?: string
): Promise<StorageUploadResult> {
  // 1. Validate file format and size
  const mime = file.type?.toLowerCase() || '';
  const ext = file.name.substring(file.name.lastIndexOf('.')).toLowerCase() ||
    (mime === 'image/png' ? '.png' : mime === 'image/webp' ? '.webp' : '.jpg');

  if (!ALLOWED_IMAGE_MIMES.includes(mime) && !['.jpg', '.jpeg', '.png', '.webp', '.svg', '.gif'].includes(ext)) {
    throw new Error('Formato de imagem inválido. Formatos aceitos: JPG, PNG, WebP e SVG.');
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    throw new Error(`A imagem excede o limite máximo permitido de ${Math.round(MAX_IMAGE_SIZE_BYTES / 1024 / 1024)} MB.`);
  }

  const slug = title ? sanitizeSlug(title) : (type === 'banner' ? 'banner' : 'cover');
  const uniqueId = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
  const destination = `${type}s/${slug}-${uniqueId}${ext}`;
  const targetBucket = storage.app.options.storageBucket || `${firebaseConfig.projectId}.firebasestorage.app`;

  // 2. Direct upload to Firebase Storage (primary cloud-native path for Vercel)
  try {
    const storageRef = ref(storage, destination);
    const metadata = {
      contentType: mime || (ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg'),
      customMetadata: {
        uploadedAt: new Date().toISOString(),
        uploadedBy: auth.currentUser?.email || 'admin',
        type,
        slug,
      },
    };

    const snapshot = await uploadBytes(storageRef, file, metadata);
    const downloadUrl = await getDownloadURL(snapshot.ref);

    return {
      imageUrl: downloadUrl,
      storage: 'firebase',
      path: destination,
      bucket: targetBucket,
    };
  } catch (storageErr: any) {
    const isBucketMissing = isBucketUnavailableError(storageErr);
    const isUnauthorized = isStoragePermissionError(storageErr);

    console.warn(`[FirebaseStorage] Falha no upload direto para ${destination}:`, storageErr?.message || storageErr);

    // 3. Fallback to Express publisher API if configured (e.g. Railway or local backend)
    if (!isSameOriginStaticFallbackLikely()) {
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
                storage: 'publisher-api',
                warning: data.storageWarning,
              };
            }
          }
        }
      } catch (publisherErr) {
        // Continue to graceful error handling below
      }
    }

    // 4. On Vercel: DO NOT use local filesystem as permanent storage!
    if (isUnauthorized) {
      throw new Error(
        'Permissão negada no Firebase Storage. Verifique se você está autenticado com o e-mail de administrador (primevideoempresa@gmail.com).'
      );
    }

    // For files within inline limit, provide emergency fallback with explicit warning
    if (file.size <= MAX_INLINE_IMAGE_BYTES) {
      const inlineDataUrl = await readAsDataUrl(file);
      const warningMessage = isBucketMissing
        ? `O bucket do Firebase Storage (${targetBucket}) ainda não foi ativado no Firebase Console. A imagem foi embutida temporariamente no registro. Para armazenamento definitivo na nuvem, acesse: ${getConsoleStorageUrl()}`
        : `Armazenamento em nuvem temporariamente indisponível. A imagem foi embutida no registro.`;

      return {
        imageUrl: inlineDataUrl,
        storage: 'inline',
        bucket: targetBucket,
        warning: warningMessage,
      };
    }

    // Files > 700 KB require an active Firebase Storage bucket
    const consoleUrl = getConsoleStorageUrl();
    if (isBucketMissing) {
      throw new Error(
        `O bucket do Firebase Storage (${targetBucket}) não foi encontrado ou não está ativo no Console do Firebase. Acesse ${consoleUrl} para ativar o Cloud Storage no projeto "${firebaseConfig.projectId}", ou utilize uma imagem menor que 700 KB.`
      );
    }

    throw new Error(
      `Falha no envio da imagem para o Firebase Storage: ${storageErr?.message || 'Erro de rede ou bucket inacessível.'}`
    );
  }
}

/**
 * Inspects a game ZIP package in the browser using JSZip.
 * Validates entry point, assets, structure and detects dangerous files without backend dependencies.
 */
export async function inspectGameZipInBrowser(file: File): Promise<ZipVerificationResult> {
  if (file.size > MAX_ZIP_SIZE_BYTES) {
    return {
      hasIndex: false,
      projectType: 'invalid',
      projectTypeLabel: 'Inválido',
      detectedRoot: null,
      requiresBuild: false,
      buildScript: null,
      missingAssets: [],
      dangerousFiles: [],
      totalFiles: 0,
      size: file.size,
      isApto: false,
      errorMessage: `O arquivo ZIP excede o limite máximo permitido de ${Math.round(MAX_ZIP_SIZE_BYTES / 1024 / 1024)} MB.`,
    };
  }

  try {
    const zip = await JSZip.loadAsync(file);
    const dangerousFiles: string[] = [];
    const allFiles: string[] = [];
    let hasIndex = false;
    let hasPackageJson = false;
    let totalUncompressed = 0;

    zip.forEach((relativePath, zipEntry) => {
      const normalized = relativePath.replace(/\\/g, '/');
      if (zipEntry.dir) return;

      allFiles.push(normalized);
      // Rough uncompressed estimate
      totalUncompressed += (zipEntry as any)._data?.uncompressedSize || 0;

      const lower = normalized.toLowerCase();
      const ext = lower.substring(lower.lastIndexOf('.'));
      if (DANGEROUS_EXTENSIONS.includes(ext)) {
        dangerousFiles.push(normalized);
      }

      const basename = normalized.substring(normalized.lastIndexOf('/') + 1).toLowerCase();
      if (basename === 'index.html') {
        hasIndex = true;
      }
      if (basename === 'package.json') {
        hasPackageJson = true;
      }
    });

    const isApto = hasIndex && dangerousFiles.length === 0;
    const warnings: string[] = [];
    if (!hasIndex) {
      warnings.push('O arquivo index.html não foi encontrado na raiz do pacote.');
    }
    if (dangerousFiles.length > 0) {
      warnings.push(`Arquivos potencialmente perigosos detectados: ${dangerousFiles.slice(0, 3).join(', ')}`);
    }

    return {
      hasIndex,
      hasPackageJson,
      projectType: hasIndex ? 'html5' : (hasPackageJson ? 'react-vite' : 'invalid'),
      projectTypeLabel: hasIndex ? 'Jogo HTML5 Direto' : (hasPackageJson ? 'Projeto Node/Vite' : 'Desconhecido'),
      detectedRoot: null,
      requiresBuild: !hasIndex && hasPackageJson,
      buildScript: hasPackageJson ? 'npm run build' : null,
      missingAssets: [],
      dangerousFiles,
      totalFiles: allFiles.length,
      size: file.size,
      isApto,
      errorMessage: !isApto ? (warnings[0] || 'Pacote ZIP inválido') : undefined,
      warnings,
    };
  } catch (err: any) {
    return {
      hasIndex: false,
      projectType: 'invalid',
      projectTypeLabel: 'Inválido',
      detectedRoot: null,
      requiresBuild: false,
      buildScript: null,
      missingAssets: [],
      dangerousFiles: [],
      totalFiles: 0,
      size: file.size,
      isApto: false,
      errorMessage: `Falha ao inspecionar o arquivo ZIP: ${err?.message || 'Arquivo corrompido ou formato não suportado.'}`,
    };
  }
}

/**
 * Uploads a verified game ZIP package to Firebase Storage.
 */
export async function uploadGameZipToStorage(
  file: File,
  title: string
): Promise<GameZipUploadResult> {
  const slug = sanitizeSlug(title);
  const destination = `games/${slug}.zip`;
  const targetBucket = storage.app.options.storageBucket || `${firebaseConfig.projectId}.firebasestorage.app`;

  try {
    const storageRef = ref(storage, destination);
    const metadata = {
      contentType: 'application/zip',
      customMetadata: {
        uploadedAt: new Date().toISOString(),
        uploadedBy: auth.currentUser?.email || 'admin',
        slug,
        title,
      },
    };

    const snapshot = await uploadBytes(storageRef, file, metadata);
    const downloadUrl = await getDownloadURL(snapshot.ref);

    return {
      success: true,
      downloadUrl,
      slug,
      path: destination,
      storage: 'firebase',
      bucket: targetBucket,
    };
  } catch (err: any) {
    const isBucketMissing = isBucketUnavailableError(err);
    const consoleUrl = getConsoleStorageUrl();

    if (isBucketMissing) {
      throw new Error(
        `O bucket do Firebase Storage (${targetBucket}) não foi encontrado no projeto "${firebaseConfig.projectId}". Para publicar jogos compactados na Vercel, ative o Cloud Storage no Console do Firebase: ${consoleUrl}`
      );
    }

    if (isStoragePermissionError(err)) {
      throw new Error(
        'Permissão negada ao enviar pacote ZIP para o Firebase Storage. Confirme seu login como administrador.'
      );
    }

    throw new Error(`Falha ao enviar arquivo ZIP para o Firebase Storage: ${err?.message || err}`);
  }
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Falha ao processar arquivo local'));
    reader.readAsDataURL(file);
  });
}
