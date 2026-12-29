import type { Options, Result, ToolId } from './types';
import { ImageCompatibilityError, processImageInWindow } from './image';
import { snapshotOptions } from './processing-options';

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
    let finished = false;
    let timeout: ReturnType<typeof setTimeout>;
    const armTimeout = (ms: number) => {clearTimeout(timeout);timeout=setTimeout(()=>fail(new Error('Обработка не отвечает. Повторите попытку с файлом меньшего размера.')),ms);};
    const clean = () => {
      finished = true;
      clearTimeout(timeout);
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

    worker.onerror = event => fail(new ImageCompatibilityError(event.message || 'Не удалось запустить обработчик.'));
    worker.onmessageerror = () => fail(new Error('Не удалось прочитать ответ Web Worker'));
    worker.onmessage = ({ data }) => {
      if (finished) return;
      if (data.type === 'progress') {
        armTimeout(180_000);
        progress(data.progress, data.message);
        return;
      }
      if (data.type === 'error') {
        fail(data.compatible ? new ImageCompatibilityError(data.message) : new Error(data.message));
        return;
      }
      if (data.type !== 'result' || !(data.result?.blob instanceof Blob) || !data.result.blob.size) return fail(new Error('Не удалось получить результат обработки.'));
      clean();
      resolve(data.result);
    };

    try {
      armTimeout(180_000);
      worker.postMessage(payload);
    } catch (error) {
      fail(error);
    }
  });
}

export async function imageWorker(
  file: File,
  options: Options,
  signal: AbortSignal,
  progress: (p: number, message: string) => void,
): Promise<Result> {
  // Options содержит только примитивы: копия не содержит Vue Proxy.
  const payload = { file, options: snapshotOptions(options) };
  signal.throwIfAborted();
  try {
    let worker: Worker;
    try { worker = new Worker(new URL('./image.worker.ts', import.meta.url), { type: 'module' }); } catch { throw new ImageCompatibilityError(); }
    return await runWorker(worker, payload, signal, progress);
  } catch (error) {
    signal.throwIfAborted();
    if (!(error instanceof ImageCompatibilityError) && !(error instanceof DOMException && ['NotSupportedError','InvalidStateError','EncodingError'].includes(error.name))) throw error;
    return processImageInWindow(file, payload.options, progress, signal);
  }
}

export function otherWorker(
  files: File[],
  tool: ToolId,
  options: Options,
  signal: AbortSignal,
  progress: (p: number, message: string) => void,
): Promise<Result> {
  const payload = { files: [...files], tool, options: snapshotOptions(options) };
  const worker = tool === 'fonts'
    ? new Worker(new URL('./font.worker.ts', import.meta.url), { type: 'module' })
    : new Worker(new URL('./other.worker.ts', import.meta.url), { type: 'module' });
  return runWorker(worker, payload, signal, progress);
}
