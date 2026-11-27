/// <reference lib="webworker" />
/**
 * VEIL detection worker. All processing in-browser. No network. No persistence.
 */
import type { WorkerRequest } from '../contracts/index.js';
import { handleRequest } from './handleRequest.js';

self.addEventListener('message', (event: MessageEvent<WorkerRequest>) => {
  const response = handleRequest(event.data);
  (self as DedicatedWorkerGlobalScope).postMessage(response);
});
