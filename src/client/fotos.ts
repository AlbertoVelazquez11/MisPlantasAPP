import type { MisPlantasDB } from './store';

/**
 * Offline-first media. A picked photo is stored in IndexedDB at once under a
 * `local:` reference; sync uploads it later and swaps in the server route.
 */

export const PREFIJO_LOCAL = 'local:';
const LADO_MAXIMO = 1600;
const CALIDAD_JPEG = 0.82;

let db: MisPlantasDB | null = null;

export function usarFotosDB(instancia: MisPlantasDB): void {
  db = instancia;
}

export function esLocal(ref: string): boolean {
  return ref.startsWith(PREFIJO_LOCAL);
}

/** A logo value is either a photo reference or an emoji. */
export function esFoto(valor: string | null | undefined): boolean {
  return !!valor && (valor.startsWith('/') || esLocal(valor));
}

/** Downscales to a JPEG. Keeps the original when the browser cannot decode it. */
async function comprimir(file: File): Promise<Blob> {
  if (typeof createImageBitmap !== 'function') return file;
  try {
    const bitmap = await createImageBitmap(file);
    const escala = Math.min(1, LADO_MAXIMO / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * escala);
    canvas.height = Math.round(bitmap.height * escala);
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/jpeg', CALIDAD_JPEG));
    return blob && blob.size < file.size ? blob : file;
  } catch {
    return file;
  }
}

export async function guardarFoto(file: File): Promise<string> {
  if (!db) throw new Error('El almacenamiento local no está disponible.');
  const blob = await comprimir(file);
  const ref = `${PREFIJO_LOCAL}${crypto.randomUUID()}`;
  await db.fotos.put({ ref, bytes: await blob.arrayBuffer(), tipo: blob.type || file.type, remota: '' });
  return ref;
}

/** Object URL for a cached photo (by local ref or server route), or null. */
export async function urlEnCache(ref: string): Promise<string | null> {
  if (!db) return null;
  const fila = (await db.fotos.get(ref)) ?? (await db.fotos.where('remota').equals(ref).first());
  if (!fila) return null;
  return URL.createObjectURL(new Blob([fila.bytes], { type: fila.tipo }));
}

/** Best effort: keeps a copy of every referenced server photo for offline use. */
export async function cachearRemotas(base: MisPlantasDB): Promise<void> {
  const refs = [
    ...(await base.plantas.toArray()).filter((p) => !p.deletedAt).map((p) => p.fotoPortada),
    ...(await base.atenciones.toArray()).filter((a) => !a.deletedAt).map((a) => a.foto),
    ...(await base.config.toArray()).map((c) => c.logo),
  ];
  for (const ref of new Set(refs)) {
    if (!ref?.startsWith('/media/')) continue;
    if ((await base.fotos.get(ref)) || (await base.fotos.where('remota').equals(ref).count())) continue;
    try {
      const res = await fetch(ref);
      if (!res.ok) continue;
      const tipo = res.headers.get('content-type') ?? 'image/jpeg';
      await base.fotos.put({ ref, bytes: await res.arrayBuffer(), tipo, remota: ref });
    } catch {
      return; // no network: try again on the next sync
    }
  }
}
