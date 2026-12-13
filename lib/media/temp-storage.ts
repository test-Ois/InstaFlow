import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

/**
 * Executes a short-lived processing callback with an isolated temporary directory
 * that is guaranteed to be removed automatically on completion, error, or abort.
 */
export async function withTempProcessingDir<T>(
  prefix: string,
  task: (tempDir: string) => Promise<T>
): Promise<T> {
  const safePrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 24) || "instaflow";
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), `${safePrefix}-`));

  try {
    return await task(dir);
  } finally {
    await fs.rm(dir, { recursive: true, force: true }).catch(() => undefined);
  }
}
