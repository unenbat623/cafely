/**
 * Cloudflare bindings. worker/index.ts publishes them on globalThis, so this code
 * still loads under Node (next dev, tests), where they are simply absent.
 */
type D1Result = { results?: Record<string, unknown>[] };
type D1Statement = { bind(...args: unknown[]): D1Statement; all(): Promise<D1Result> };

export type CloudflareBindings = {
  DB: { prepare(sql: string): D1Statement; batch(statements: D1Statement[]): Promise<D1Result[]> };
  MEDIA: {
    put(key: string, value: Uint8Array, options: { httpMetadata: { contentType: string } }): Promise<unknown>;
    get(key: string): Promise<{ body: ReadableStream; httpEtag: string; uploaded: Date; httpMetadata?: { contentType?: string } } | null>;
    delete(keys: string | string[]): Promise<void>;
  };
  EMAIL?: { send(message: { from: { email: string; name: string }; to: string; subject: string; text: string }): Promise<unknown> };
  IMAGES: {
    input(stream: ReadableStream): {
      transform(options: { width: number; height: number; fit: "scale-down" }): {
        output(options: { format: "image/webp"; quality: number }): Promise<{ response(): Response }>;
      };
    };
  };
};

declare global {
  var __cafelyBindings: CloudflareBindings | undefined;
}

export const cloudflare = () => globalThis.__cafelyBindings;
