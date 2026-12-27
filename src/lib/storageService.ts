import {
  ref,
  uploadBytes,
  uploadBytesResumable,
  getDownloadURL,
  getMetadata,
  deleteObject,
  listAll,
} from 'firebase/storage';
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

export interface UploadProgress {
  bytesTransferred: number;
  totalBytes: number;
  percent: number;
  percentage?: number;
  phase: string;
  stage?: 'initializing' | 'uploading' | 'verifying' | 'processing' | 'done';
  chunkIndex?: number;
  totalChunks?: number;
}

export interface StorageAssetItem {
  name: string;
  fullPath: string;
  folder: 'covers' | 'banners' | 'games' | 'other';
  size: number;
  contentType: string;
  updated: string;
  downloadUrl: string;
  customMetadata?: Record<string, string>;
}

export interface ExclusiveStorageAnalysis {
  exclusive: Array<{ url: string; path: string }>;
  shared: Array<{ url: string; path: string }>;
}

export interface SafeStorageDeleteSummary {
  deletedPaths: string[];
  skippedSharedPaths: string[];
  notFoundPaths: string[];
  failedPaths: Array<{ path: string; error: string }>;
}

export const MAX_IMAGE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB
export const MAX_INLINE_IMAGE_BYTES = 700 * 1024; // 700 KB for emergency inline fallback
export const INITIAL_MAX_ZIP_SIZE_BYTES = 500 * 1024 * 1024; // 500 MB initial limit
export const MAX_ZIP_SIZE_BYTES = 1024 * 1024 * 1024; // 1 GB architectural capacity
export const ACTIVE_MAX_ZIP_SIZE_BYTES = 500 * 1024 * 1024; // 500 MB active initial limit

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
 * Inspects a game ZIP package in the browser using low-memory Central Directory slicing.
 * Reads only the ZIP directory tail (~65KB) in 2ms without loading 500MB into browser RAM.
 */
export async function inspectGameZipInBrowser(file: File): Promise<ZipVerificationResult> {
  const fileSize = file.size;
  if (fileSize > MAX_ZIP_SIZE_BYTES) {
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
      size: fileSize,
      isApto: false,
      errorMessage: `O arquivo ZIP excede o limite arquitetural máximo de ${Math.round(MAX_ZIP_SIZE_BYTES / 1024 / 1024)} MB (1 GB).`,
    };
  }

  try {
    // Read last 65KB or whole file if smaller
    const tailReadLen = Math.min(fileSize, 65536);
    const tailBlob = file.slice(fileSize - tailReadLen, fileSize);
    const tailBuf = new Uint8Array(await tailBlob.arrayBuffer());

    // Search for End of Central Directory signature: 0x06054b50 (PK\x05\x06)
    let eocdPos = -1;
    for (let i = tailBuf.length - 22; i >= 0; i--) {
      if (tailBuf[i] === 0x50 && tailBuf[i + 1] === 0x4b && tailBuf[i + 2] === 0x05 && tailBuf[i + 3] === 0x06) {
        eocdPos = i;
        break;
      }
    }

    if (eocdPos === -1) {
      if (fileSize <= 50 * 1024 * 1024) {
        return inspectGameZipWithJSZipFallback(file);
      }
      return {
        hasIndex: false,
        projectType: 'invalid',
        projectTypeLabel: 'Formato Inválido',
        detectedRoot: null,
        requiresBuild: false,
        buildScript: null,
        missingAssets: [],
        dangerousFiles: [],
        totalFiles: 0,
        size: fileSize,
        isApto: false,
        errorMessage: 'Registro central do arquivo ZIP não localizado ou arquivo corrompido.',
      };
    }

    const view = new DataView(tailBuf.buffer, tailBuf.byteOffset, tailBuf.byteLength);
    const totalEntries = view.getUint16(eocdPos + 10, true);
    const cdSize = view.getUint32(eocdPos + 12, true);
    const cdOffset = view.getUint32(eocdPos + 16, true);

    if (cdSize > 35 * 1024 * 1024 || cdOffset > fileSize) {
      throw new Error('Diretório central do ZIP fora dos limites de segurança.');
    }

    // Read only the Central Directory bytes (typically ~10KB - 500KB)
    const cdBlob = file.slice(cdOffset, cdOffset + cdSize);
    const cdBuf = new Uint8Array(await cdBlob.arrayBuffer());
    const cdView = new DataView(cdBuf.buffer, cdBuf.byteOffset, cdBuf.byteLength);
    const decoder = new TextDecoder('utf-8');

    const dangerousFiles: string[] = [];
    const allFiles: string[] = [];
    let hasIndex = false;
    let hasPackageJson = false;
    let pos = 0;

    while (pos < cdSize - 46) {
      if (cdView.getUint32(pos, true) !== 0x02014b50) break;
      const fnLen = cdView.getUint16(pos + 28, true);
      const extraLen = cdView.getUint16(pos + 30, true);
      const commentLen = cdView.getUint16(pos + 32, true);

      const fnBytes = cdBuf.subarray(pos + 46, pos + 46 + fnLen);
      const rawFileName = decoder.decode(fnBytes).replace(/\\/g, '/');

      if (!rawFileName.endsWith('/')) {
        allFiles.push(rawFileName);
        const lower = rawFileName.toLowerCase();
        const ext = lower.substring(lower.lastIndexOf('.'));
        if (DANGEROUS_EXTENSIONS.includes(ext)) {
          dangerousFiles.push(rawFileName);
        }
        const basename = lower.substring(lower.lastIndexOf('/') + 1);
        if (basename === 'index.html') {
          hasIndex = true;
        }
        if (basename === 'package.json') {
          hasPackageJson = true;
        }
      }

      pos += 46 + fnLen + extraLen + commentLen;
    }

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
      totalFiles: allFiles.length || totalEntries,
      size: fileSize,
      isApto,
      errorMessage: !isApto ? (warnings[0] || 'Pacote ZIP inválido') : undefined,
      warnings,
    };
  } catch (err: any) {
    if (fileSize <= 50 * 1024 * 1024) {
      return inspectGameZipWithJSZipFallback(file);
    }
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
      size: fileSize,
      isApto: false,
      errorMessage: `Falha ao inspecionar o arquivo ZIP: ${err?.message || 'Arquivo corrompido ou formato não suportado.'}`,
    };
  }
}

async function inspectGameZipWithJSZipFallback(file: File): Promise<ZipVerificationResult> {
  try {
    const zip = await JSZip.loadAsync(file);
    const dangerousFiles: string[] = [];
    const allFiles: string[] = [];
    let hasIndex = false;
    let hasPackageJson = false;

    zip.forEach((relativePath, zipEntry) => {
      const normalized = relativePath.replace(/\\/g, '/');
      if (zipEntry.dir) return;

      allFiles.push(normalized);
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
 * Resumable upload of a game ZIP package directly to Firebase Storage with real-time progress.
 */
export async function uploadGameZipResumableToStorage(
  file: File,
  title: string,
  onProgress?: (progress: UploadProgress) => void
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

    const uploadTask = uploadBytesResumable(storageRef, file, metadata);

    return new Promise((resolve, reject) => {
      uploadTask.on(
        'state_changed',
        (snapshot) => {
          const percent = snapshot.totalBytes > 0
            ? Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100)
            : 0;
          onProgress?.({
            bytesTransferred: snapshot.bytesTransferred,
            totalBytes: snapshot.totalBytes,
            percent,
            percentage: percent,
            stage: 'uploading',
            phase: `Enviando para Firebase Storage (${percent}%)...`,
          });
        },
        (error) => {
          reject(error);
        },
        async () => {
          try {
            const downloadUrl = await getDownloadURL(uploadTask.snapshot.ref);
            resolve({
              success: true,
              downloadUrl,
              slug,
              path: destination,
              storage: 'firebase',
              bucket: targetBucket,
            });
          } catch (urlErr) {
            reject(urlErr);
          }
        }
      );
    });
  } catch (err: any) {
    const isBucketMissing = isBucketUnavailableError(err);
    const consoleUrl = getConsoleStorageUrl();
    if (isBucketMissing) {
      throw new Error(
        `O bucket do Firebase Storage (${targetBucket}) não foi encontrado no projeto "${firebaseConfig.projectId}". Para ativar o Cloud Storage, acesse: ${consoleUrl}`
      );
    }
    if (isStoragePermissionError(err)) {
      throw new Error('Permissão negada no Firebase Storage. Verifique seu login administrativo.');
    }
    throw new Error(`Falha no upload para o Firebase Storage: ${err?.message || err}`);
  }
}

/**
 * Resumable chunked upload to the Express backend (5MB slices) with retry and progress tracking.
 * Avoids loading large files in server RAM and completely bypasses single-request timeouts.
 */
export async function uploadGameZipResumableToBackend(
  file: File,
  title: string,
  idToken: string,
  onProgress?: (progress: UploadProgress) => void
): Promise<{
  success: boolean;
  publishId?: string;
  slug: string;
  iframeUrl: string;
  projectType?: string;
  projectTypeLabel?: string;
  storageSynced?: boolean;
  storageWarning?: string;
  error?: string;
}> {
  const initUrl = buildPublisherApiUrl('/api/upload/resumable/init');
  const chunkSize = 5 * 1024 * 1024; // 5 MB chunks

  onProgress?.({
    bytesTransferred: 0,
    totalBytes: file.size,
    percent: 0,
    percentage: 0,
    stage: 'initializing',
    phase: 'Inicializando upload em partes...',
  });

  const initRes = await fetch(initUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${idToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      fileName: file.name,
      fileSize: file.size,
      title,
      chunkSize,
    }),
  });

  if (!initRes.ok) {
    const errJson = await initRes.json().catch(() => ({}));
    throw new Error(errJson.error || `Falha ao iniciar upload (HTTP ${initRes.status}).`);
  }

  const { uploadId, totalChunks } = await initRes.json();
  const chunkUrl = buildPublisherApiUrl('/api/upload/resumable/chunk');

  let bytesUploaded = 0;

  for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
    const start = chunkIndex * chunkSize;
    const end = Math.min(start + chunkSize, file.size);
    const chunkBlob = file.slice(start, end);

    const formData = new FormData();
    formData.append('uploadId', uploadId);
    formData.append('chunkIndex', String(chunkIndex));
    formData.append('offset', String(start));
    formData.append('chunk', chunkBlob, `part_${chunkIndex}.bin`);

    let attempts = 0;
    let chunkSuccess = false;
    let lastError: any = null;

    while (attempts < 3 && !chunkSuccess) {
      attempts++;
      try {
        const chunkRes = await fetch(chunkUrl, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${idToken}`,
          },
          body: formData,
        });

        if (chunkRes.ok) {
          chunkSuccess = true;
          bytesUploaded += (end - start);
          const percent = Math.min(99, Math.round((bytesUploaded / file.size) * 100));
          onProgress?.({
            bytesTransferred: bytesUploaded,
            totalBytes: file.size,
            percent,
            percentage: percent,
            stage: 'uploading',
            chunkIndex,
            totalChunks,
            phase: `Enviando parte ${chunkIndex + 1} de ${totalChunks} (${percent}%)...`,
          });
        } else {
          const errData = await chunkRes.json().catch(() => ({}));
          lastError = new Error(errData.error || `Erro HTTP ${chunkRes.status} no envio da parte ${chunkIndex + 1}.`);
          await new Promise((r) => setTimeout(r, 800 * attempts));
        }
      } catch (networkErr: any) {
        lastError = networkErr;
        await new Promise((r) => setTimeout(r, 800 * attempts));
      }
    }

    if (!chunkSuccess) {
      throw new Error(`Falha ao enviar parte ${chunkIndex + 1}/${totalChunks}: ${lastError?.message || 'Erro de conexão.'}`);
    }
  }

  onProgress?.({
    bytesTransferred: file.size,
    totalBytes: file.size,
    percent: 99,
    percentage: 99,
    stage: 'processing',
    phase: 'Processando e extraindo jogo no servidor...',
  });

  const completeUrl = buildPublisherApiUrl('/api/upload/resumable/complete');
  const compRes = await fetch(completeUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${idToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ uploadId, title }),
  });

  const compData = await compRes.json().catch(() => ({}));
  if (!compRes.ok || !compData.success) {
    throw new Error(compData.error || `Falha na finalização e extração do jogo (HTTP ${compRes.status}).`);
  }

  onProgress?.({
    bytesTransferred: file.size,
    totalBytes: file.size,
    percent: 100,
    percentage: 100,
    stage: 'done',
    phase: 'Publicado com sucesso!',
  });

  return compData;
}

/**
 * High-level unified resumable upload:
 * Attempts direct Firebase Storage resumable upload when available, or smoothly uses
 * Backend Resumable Chunked Upload (5MB slices) when bucket is uninitialized or in fullstack mode.
 */
export async function uploadGameZipUnified(
  file: File,
  title: string,
  idToken: string,
  onProgress?: (progress: UploadProgress) => void
): Promise<{
  success: boolean;
  publishId?: string;
  slug: string;
  iframeUrl: string;
  projectType?: string;
  projectTypeLabel?: string;
  storageSynced?: boolean;
  storageWarning?: string;
  error?: string;
}> {
  // Check if Firebase Storage is actively healthy
  const health = await checkStorageHealth();

  if (health.available) {
    try {
      const storageResult = await uploadGameZipResumableToStorage(file, title, onProgress);
      onProgress?.({
        bytesTransferred: file.size,
        totalBytes: file.size,
        percent: 99,
        percentage: 99,
        stage: 'processing',
        phase: 'Processando e extraindo jogo no servidor...',
      });

      // Notify backend to extract and publish from storage
      const processUrl = buildPublisherApiUrl('/api/games/process-storage-package');
      const processRes = await fetch(processUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${idToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          storagePath: storageResult.path,
          title,
          slug: storageResult.slug,
          downloadUrl: storageResult.downloadUrl,
        }),
      });

      if (processRes.ok) {
        const processData = await processRes.json();
        onProgress?.({
          bytesTransferred: file.size,
          totalBytes: file.size,
          percent: 100,
          percentage: 100,
          stage: 'done',
          phase: 'Publicado com sucesso via Firebase Storage!',
        });
        return processData;
      }
    } catch (storageErr) {
      console.warn('[StorageUpload] Fallback para envio em partes via backend:', storageErr);
    }
  }

  // Fallback to streaming chunked backend upload (5MB slices)
  return uploadGameZipResumableToBackend(file, title, idToken, onProgress);
}

/**
 * Legacy single-request upload for backwards compatibility
 */
export async function uploadGameZipToStorage(
  file: File,
  title: string
): Promise<GameZipUploadResult> {
  return uploadGameZipResumableToStorage(file, title);
}

/**
 * Extracts a Firebase Storage object path (e.g. "covers/game-123.webp") from a download URL,
 * gs:// URI, or direct Storage path belonging to this project's bucket.
 * Returns null for external URLs, data: URLs, or local public assets (/assets/...).
 */
export function extractStoragePathFromUrl(urlOrPath: string | undefined | null): string | null {
  const raw = String(urlOrPath || '').trim();
  if (!raw || raw.startsWith('data:') || raw.startsWith('blob:')) {
    return null;
  }

  const configuredBucket = (
    storage.app.options.storageBucket ||
    firebaseConfig.storageBucket ||
    `${firebaseConfig.projectId}.firebasestorage.app`
  ).toLowerCase();

  const knownBuckets = new Set<string>([
    configuredBucket,
    `${firebaseConfig.projectId}.firebasestorage.app`.toLowerCase(),
    `${firebaseConfig.projectId}.appspot.com`.toLowerCase(),
  ]);

  // Direct relative storage paths (never starting with '/')
  if (/^(covers|banners|games|uploads)\/[^\s]+$/i.test(raw)) {
    return raw.replace(/^\/+/, '');
  }

  // gs://bucket/path
  const gsMatch = raw.match(/^gs:\/\/([^/]+)\/(.+)$/i);
  if (gsMatch) {
    const bucket = gsMatch[1].toLowerCase();
    if (knownBuckets.has(bucket)) {
      return decodeURIComponent(gsMatch[2]).replace(/^\/+/, '');
    }
    return null;
  }

  try {
    const parsed = new URL(raw);

    // https://firebasestorage.googleapis.com/v0/b/<bucket>/o/<encodedPath>?alt=media...
    if (parsed.hostname.toLowerCase() === 'firebasestorage.googleapis.com') {
      const match = parsed.pathname.match(/^\/v0\/b\/([^/]+)\/o\/(.+)$/);
      if (match) {
        const bucket = decodeURIComponent(match[1]).toLowerCase();
        if (knownBuckets.has(bucket)) {
          return decodeURIComponent(match[2]).replace(/^\/+/, '');
        }
      }
      return null;
    }

    // https://storage.googleapis.com/<bucket>/<path>
    if (parsed.hostname.toLowerCase() === 'storage.googleapis.com') {
      const parts = parsed.pathname.replace(/^\/+/, '').split('/');
      if (parts.length >= 2 && knownBuckets.has(parts[0].toLowerCase())) {
        return decodeURIComponent(parts.slice(1).join('/')).replace(/^\/+/, '');
      }
      return null;
    }

    // https://<bucket>.storage.googleapis.com/<path>
    const subBucket = parsed.hostname.toLowerCase().replace(/\.storage\.googleapis\.com$/, '');
    if (parsed.hostname.toLowerCase().endsWith('.storage.googleapis.com') && knownBuckets.has(subBucket)) {
      const path = decodeURIComponent(parsed.pathname.replace(/^\/+/, ''));
      return path || null;
    }
  } catch {
    return null;
  }

  return null;
}

/**
 * Analyzes candidate Storage URLs from an item being deleted against ALL other items
 * (other games, banners, etc.) to guarantee that shared Storage files are NEVER deleted.
 */
export function findExclusiveStoragePaths(
  candidateUrls: string[],
  otherUsedUrls: string[]
): ExclusiveStorageAnalysis {
  const otherPathSet = new Set<string>();
  const otherRawUrlSet = new Set<string>();

  for (const url of otherUsedUrls) {
    const clean = String(url || '').trim();
    if (!clean) continue;
    otherRawUrlSet.add(clean);
    const extracted = extractStoragePathFromUrl(clean);
    if (extracted) {
      otherPathSet.add(extracted);
    }
  }

  const seenPaths = new Set<string>();
  const exclusive: Array<{ url: string; path: string }> = [];
  const shared: Array<{ url: string; path: string }> = [];

  for (const url of candidateUrls) {
    const clean = String(url || '').trim();
    if (!clean) continue;
    const path = extractStoragePathFromUrl(clean);
    if (!path || seenPaths.has(path)) continue;
    seenPaths.add(path);

    if (otherPathSet.has(path) || otherRawUrlSet.has(clean)) {
      shared.push({ url: clean, path });
    } else {
      exclusive.push({ url: clean, path });
    }
  }

  return { exclusive, shared };
}

/**
 * Deletes a single Firebase Storage object by its storage path.
 */
export async function deleteStorageObjectByPath(
  storagePath: string
): Promise<{ deleted: boolean; notFound?: boolean; error?: string }> {
  const cleanPath = String(storagePath || '').replace(/^\/+/, '').trim();
  if (!cleanPath) {
    return { deleted: false, error: 'Caminho de arquivo inválido.' };
  }

  try {
    const objectRef = ref(storage, cleanPath);
    await deleteObject(objectRef);
    return { deleted: true };
  } catch (err: any) {
    if (err?.code === 'storage/object-not-found') {
      return { deleted: false, notFound: true };
    }
    return {
      deleted: false,
      error: err?.message || 'Erro ao excluir arquivo no Firebase Storage.',
    };
  }
}

/**
 * Safely deletes ONLY Firebase Storage files that belong exclusively to the deleted game/banner.
 * Shared files referenced by any other game or banner are preserved automatically.
 */
export async function deleteExclusiveGameStorageFiles(
  candidateUrls: string[],
  otherUsedUrls: string[]
): Promise<SafeStorageDeleteSummary> {
  const analysis = findExclusiveStoragePaths(candidateUrls, otherUsedUrls);
  const summary: SafeStorageDeleteSummary = {
    deletedPaths: [],
    skippedSharedPaths: analysis.shared.map((item) => item.path),
    notFoundPaths: [],
    failedPaths: [],
  };

  for (const item of analysis.exclusive) {
    const result = await deleteStorageObjectByPath(item.path);
    if (result.deleted) {
      summary.deletedPaths.push(item.path);
    } else if (result.notFound) {
      summary.notFoundPaths.push(item.path);
    } else if (result.error) {
      summary.failedPaths.push({ path: item.path, error: result.error });
    }
  }

  return summary;
}

/**
 * Lists stored media and game package assets across Firebase Storage folders (covers, banners, games).
 */
export async function listStorageAssets(
  folders: Array<'covers' | 'banners' | 'games'> = ['covers', 'banners', 'games']
): Promise<{
  items: StorageAssetItem[];
  unavailable: boolean;
  error?: string;
}> {
  const results: StorageAssetItem[] = [];

  try {
    for (const folder of folders) {
      const folderRef = ref(storage, folder);
      try {
        const listed = await listAll(folderRef);
        const batch = await Promise.all(
          listed.items.slice(0, 120).map(async (itemRef) => {
            try {
              const [meta, downloadUrl] = await Promise.all([
                getMetadata(itemRef),
                getDownloadURL(itemRef),
              ]);
              return {
                name: itemRef.name,
                fullPath: itemRef.fullPath,
                folder,
                size: meta.size || 0,
                contentType: meta.contentType || 'application/octet-stream',
                updated: meta.updated || meta.timeCreated || '',
                downloadUrl,
                customMetadata: meta.customMetadata,
              } as StorageAssetItem;
            } catch {
              return null;
            }
          })
        );
        for (const entry of batch) {
          if (entry) results.push(entry);
        }
      } catch (folderErr: any) {
        if (isBucketUnavailableError(folderErr)) {
          return {
            items: [],
            unavailable: true,
            error: 'Bucket do Firebase Storage indisponível ou não ativado no projeto.',
          };
        }
        if (isStoragePermissionError(folderErr)) {
          return {
            items: [],
            unavailable: false,
            error: 'Sem permissão para listar arquivos no Firebase Storage.',
          };
        }
      }
    }

    results.sort((a, b) => (b.updated || '').localeCompare(a.updated || ''));
    return { items: results, unavailable: false };
  } catch (err: any) {
    return {
      items: [],
      unavailable: isBucketUnavailableError(err),
      error: err?.message || 'Erro ao listar arquivos do Firebase Storage.',
    };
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
