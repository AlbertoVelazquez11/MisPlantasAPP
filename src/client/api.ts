import type { Change } from '../domain/sync';
import type { ApiSync } from './syncClient';

export interface MediaResponse {
  ruta: string;
  rutaThumb: string;
  sizeBytes?: number;
  sha256?: string;
}

export interface PushSubscriptionBody {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  dispositivo?: string;
}

/**
 * Thin REST client for the MisPlantas Fastify API.
 * Images are always uploaded as multipart files; the persisted value is the
 * route returned by the server, never base64.
 */
export class ApiClient implements ApiSync {
  constructor(private readonly baseUrl = '/api') {}

  async subirImagen(file: File): Promise<MediaResponse> {
    const form = new FormData();
    form.append('archivo', file);
    const res = await fetch(`${this.baseUrl}/media`, { method: 'POST', body: form });
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      const message = (body as { error?: { message?: string } } | null)?.error?.message;
      throw new Error(message ?? `Error subiendo imagen (${res.status})`);
    }
    return (await res.json()) as MediaResponse;
  }

  async sync(req: { dispositivoId: string; lastSync: string | null; changes: Change[] }): Promise<{
    serverTime: string;
    changes: Change[];
    imagenes?: unknown[];
  }> {
    const res = await fetch(`${this.baseUrl}/sync`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(req),
    });
    if (!res.ok) throw new Error(`Sync falló (${res.status})`);
    return res.json();
  }

  async obtenerVapidPublicKey(): Promise<{ publicKey: string }> {
    const res = await fetch(`${this.baseUrl}/push/vapid-public-key`);
    if (!res.ok) throw new Error(`No se pudo obtener la clave VAPID (${res.status})`);
    return res.json();
  }

  async suscribirPush(body: PushSubscriptionBody): Promise<unknown> {
    const res = await fetch(`${this.baseUrl}/push/subscribe`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`Suscripción push falló (${res.status})`);
    return res.json();
  }
}
