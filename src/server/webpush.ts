import * as webpush from 'web-push';
import type { Sender } from './push';

export function crearSenderWebPush(vapid?: {
  publicKey: string;
  privateKey: string;
  subject?: string;
}): Sender {
  const publicKey = vapid?.publicKey ?? process.env.VAPID_PUBLIC_KEY ?? '';
  const privateKey = vapid?.privateKey ?? process.env.VAPID_PRIVATE_KEY ?? '';
  const subject = vapid?.subject ?? process.env.VAPID_SUBJECT ?? 'mailto:owner@misplantas.local';

  if (publicKey && privateKey) {
    webpush.setVapidDetails(subject, publicKey, privateKey);
  }

  return async (sub, payload) => {
    await webpush.sendNotification(
      {
        endpoint: sub.endpoint,
        keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth },
      },
      JSON.stringify(payload),
    );
  };
}
