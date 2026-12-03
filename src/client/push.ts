export interface PushSubscriptionLike {
  endpoint: string;
  getKey(name: 'p256dh' | 'auth'): ArrayBuffer | null;
}

export interface PushManagerLike {
  subscribe(options: {
    userVisibleOnly: boolean;
    applicationServerKey: Uint8Array;
  }): Promise<PushSubscriptionLike>;
}

export interface ServiceWorkerRegistrationLike {
  pushManager: PushManagerLike;
}

export interface PushApi {
  subscribe(body: {
    endpoint: string;
    keys: { p256dh: string; auth: string };
    dispositivo?: string;
  }): Promise<unknown>;
}

export function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    output[i] = raw.charCodeAt(i);
  }
  return output;
}

function arrayBufferToBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (const b of bytes) {
    binary += String.fromCharCode(b);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Subscribes the service worker to web push and registers the subscription
 * against POST /api/push/subscribe. Never persists keys locally beyond the
 * registration call.
 */
export async function suscribirPush(
  api: PushApi,
  registration: ServiceWorkerRegistrationLike,
  applicationServerKey: string,
  dispositivo?: string,
): Promise<{ endpoint: string }> {
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(applicationServerKey.trim()),
  });

  const p256dh = subscription.getKey('p256dh');
  const auth = subscription.getKey('auth');
  if (!p256dh || !auth) {
    throw new Error('La suscripción push no devolvió las claves esperadas');
  }

  const keys = {
    p256dh: arrayBufferToBase64Url(p256dh),
    auth: arrayBufferToBase64Url(auth),
  };

  await api.subscribe({ endpoint: subscription.endpoint, keys, dispositivo });

  return { endpoint: subscription.endpoint };
}
