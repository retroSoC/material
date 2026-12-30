import { cacheBuildAssets } from '../../tools/release/preview-assets';
import { preview } from 'astro';
import type { FullConfig } from '@playwright/test';

// Own the server in this process so teardown never depends on killing a
// shell's child processes, or on the CLI's per-workspace preview lock.
export default async function serveBuild(config: FullConfig) {
  const url = new URL(config.projects[0].use.baseURL!);
  const server = await preview({
    server: { host: url.hostname, port: Number(url.port) },
    logLevel: 'error',
  });
  if (server.port !== Number(url.port)) {
    await server.stop();
    throw new Error('Test port is already in use: ' + url.port);
  }
  const verifyAssets = cacheBuildAssets(server, 'dist', url.pathname);
  return async () => {
    await server.stop();
    verifyAssets();
  };
}
