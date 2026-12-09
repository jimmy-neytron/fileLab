import { toRaw } from 'vue';
import type { Options, Result, ToolId } from './types';

type WorkerPayload =
  | { file: File; options: Options }
  | { files: File[]; tool: ToolId; options: Options };

function runWorker(
  worker: Worker,
  payload: WorkerPayload,
  signal: AbortSignal,
  progress: (p: number, message: string) => void,
): Promise<Result> {
  return new Promise((resolve, reject) => {
    const clean = () => {
      worker.terminate();
      signal.removeEventListener('abort', abort);
    };
    const fail = (error: unknown) => {
      clean();
      reject(error);
    };
    const abort = () => fail(new DOMException('Отменено', 'AbortError'));

    signal.addEventListener('abort', abort, { once: true });
    if (signal.aborted) return abort();

    worker.onerror = event => fail(new Error(event.message || 'Ошибка Web Worker'));
    worker.onmessageerror = () => fail(new Error('Не удалось прочитать ответ Web Worker'));
    worker.onmessage = ({ data }) => {
      if (data.type === 'progress') {
        progress(data.progress, data.message);
        return;
      }
      if (data.type === 'error') {
        fail(new Error(data.message));
        return;
      }
      clean();
      resolve(data.result);
    };

    try {
      worker.postMessage(payload);
    } catch (error) {
      fail(error);
    }
  });
}

export function imageWorker(
  file: File,
  options: Options,
  signal: AbortSignal,
  progress: (p: number, message: string) => void,
): Promise<Result> {
  // Options содержит только примитивы: копия не содержит Vue Proxy.
  const payload = { file, options: { ...toRaw(options) } };
  const worker = new Worker(new URL('./image.worker.ts', import.meta.url), { type: 'module' });
  return runWorker(worker, payload, signal, progress);
}

export function otherWorker(
  files: File[],
  tool: ToolId,
  options: Options,
  signal: AbortSignal,
  progress: (p: number, message: string) => void,
): Promise<Result> {
  const payload = { files: [...files], tool, options: { ...toRaw(options) } };
  const worker = new Worker(new URL('./other.worker.ts', import.meta.url), { type: 'module' });
  return runWorker(worker, payload, signal, progress);
}
