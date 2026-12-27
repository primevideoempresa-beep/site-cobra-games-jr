import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  inMemoryPersistence
} from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import { isSupported, getMessaging, getToken, onMessage } from 'firebase/messaging';
import { getStorage } from 'firebase/storage';

import firebaseConfig from '../../firebase-applet-config.json';

if (!firebaseConfig.apiKey || !firebaseConfig.authDomain || !firebaseConfig.projectId) {
  console.error('[Firebase] Configuração incompleta em firebase-applet-config.json (apiKey, authDomain ou projectId ausente).');
}

// Metadata pública segura (sem expor chaves/credenciais) para diagnósticos de domínio/autenticação
export const firebaseAuthMeta = Object.freeze({
  projectId: firebaseConfig.projectId || '',
  authDomain: firebaseConfig.authDomain || '',
  firestoreDatabaseId: firebaseConfig.firestoreDatabaseId || '(default)',
  storageBucket: firebaseConfig.storageBucket || '',
});

// Garante instância única do Firebase App (evita múltiplas inicializações)
export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Initialize Firestore with secured connection to named database
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

// Non-blocking startup connectivity verification
async function testConnection() {
  if (typeof window === 'undefined') return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('[Firebase] Não foi possível conectar ao Firestore (cliente offline ou configuração incorreta).');
    }
  }
}
testConnection();

// Initialize Firebase Storage safely with configured storageBucket
export const storage = getStorage(app);

// Initialize single Auth instance with Portuguese UI language and deterministic persistence chain
export const auth = getAuth(app);
auth.languageCode = 'pt-BR';

export const authPersistenceReady: Promise<void> = (async () => {
  if (typeof window === 'undefined') return;
  try {
    await setPersistence(auth, browserLocalPersistence);
  } catch {
    try {
      await setPersistence(auth, browserSessionPersistence);
    } catch {
      try {
        await setPersistence(auth, inMemoryPersistence);
      } catch {
        // Silent fallback
      }
    }
  }
})();

export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('email');
googleProvider.addScope('profile');
googleProvider.setCustomParameters({
  prompt: 'select_account'
});

// Initialize Messaging safely
export let messaging: any = null;

export const getMessagingInstance = async () => {
  if (typeof window === 'undefined') return null;
  try {
    const supported = await isSupported();
    if (supported) {
      if (!messaging) {
        messaging = getMessaging(app);
      }
      return messaging;
    }
    return null;
  } catch {
    return null;
  }
};

export const requestForToken = async () => {
  try {
    const msg = await getMessagingInstance();
    if (!msg) return null;

    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'default') {
        const permission = await Notification.requestPermission();
        if (permission !== 'granted') {
          return null;
        }
      } else if (Notification.permission !== 'granted') {
        return null;
      }
    }

    const currentToken = await getToken(msg).catch(() => null);
    // Token is returned for internal persistence without logging to console
    return currentToken || null;
  } catch {
    return null;
  }
};

export const onMessageListener = () =>
  new Promise(async (resolve) => {
    try {
      const msg = await getMessagingInstance();
      if (!msg) {
        resolve(null);
        return;
      }
      onMessage(msg, (payload) => {
        resolve(payload);
      });
    } catch {
      resolve(null);
    }
  });

// Consent helper (avoids circular dependency with legalService)
const hasExplicitAnalyticsConsent = (): boolean => {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem('cobra_games_cookie_consent_v2');
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    return parsed?.analytics === true;
  } catch {
    return false;
  }
};

// Initialize Analytics safely ONLY when explicit analytics consent has been granted
export let analytics: any = null;

export const getAnalyticsInstance = async () => {
  if (typeof window === 'undefined') return null;
  if (!hasExplicitAnalyticsConsent()) return null;
  try {
    const { getAnalytics, isSupported } = await import('firebase/analytics');
    const supported = await isSupported().catch(() => false);
    if (supported && firebaseConfig.measurementId) {
      if (!analytics) {
        analytics = getAnalytics(app);
      }
      return analytics;
    }
    return null;
  } catch {
    return null;
  }
};

export const logFirebaseEvent = async (eventName: string, params?: Record<string, any>) => {
  if (!hasExplicitAnalyticsConsent()) return;
  try {
    const instance = await getAnalyticsInstance();
    if (instance) {
      const { logEvent } = await import('firebase/analytics');
      logEvent(instance, eventName, params);
    }
  } catch {
    // Silent catch
  }
};

if (typeof window !== 'undefined' && firebaseConfig.measurementId && hasExplicitAnalyticsConsent()) {
  getAnalyticsInstance();
}
