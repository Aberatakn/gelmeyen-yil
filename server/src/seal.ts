/**
 * Mühürlü yedek: diski kalıcı olmayan ücretsiz sunucularda oda kaybolursa oyuncunun tarayıcısındaki kopyadan geri açılır.
 * AES-256-GCM: istemci içeriği okuyamaz (başkalarının ipuçları ve anahtarları var) ve değiştiremez.
 */
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { gunzipSync, gzipSync } from 'node:zlib';
export class Seal {
  private key: Buffer | null;
  constructor(secret: string | undefined) { this.key = secret ? createHash('sha256').update(secret).digest() : null; }
  get on() { return !!this.key; }
  close(data: unknown): string {
    const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', this.key!, iv), body = Buffer.concat([c.update(gzipSync(JSON.stringify(data))), c.final()]);
    return Buffer.concat([iv, c.getAuthTag(), body]).toString('base64');
  }
  open(blob: unknown): any | null {
    if (!this.key || typeof blob !== 'string' || blob.length > 60_000) return null;
    try {
      const b = Buffer.from(blob, 'base64'), d = createDecipheriv('aes-256-gcm', this.key, b.subarray(0, 12), { authTagLength: 16 }); d.setAuthTag(b.subarray(12, 28));
      return JSON.parse(gunzipSync(Buffer.concat([d.update(b.subarray(28)), d.final()]), { maxOutputLength: 1_000_000 }).toString());
    } catch { return null; }
  }
}
