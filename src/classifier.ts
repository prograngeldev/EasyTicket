import type { ClassificationPhase, WorkerMessage } from './protocol';
import { isCategory, type Category } from './ticket';
import { draftErrors } from './drafter';
import type { Clarification } from './clarification';
const messages: Record<ClassificationPhase, string> = {
  'loading-model': 'No pudimos cargar el modelo. Comprueba tu conexión y vuelve a generar el ticket.',
  classifying: 'No pudimos clasificar el reporte. Vuelve a generar el ticket para reintentar.',
  'writing-description': 'No pudimos obtener una descripción completa. Vuelve a generar el ticket para reintentar.',
};
type ClassificationResult = { category: Category; description: string };
export class Classifier {
  private worker: Worker | null = null;
  private nextId = 0;
  private pending: { id: number; resolve: (result: ClassificationResult) => void; reject: (error: Error) => void;
    onPhase: (phase: ClassificationPhase) => void } | null = null;
  classify(report: string, onPhase: (phase: ClassificationPhase) => void, clarifications: Clarification[] = []): Promise<ClassificationResult> {
    if (this.pending) return Promise.reject(new Error('Ya hay una solicitud en curso.'));
    return new Promise((resolve, reject) => {
      const id = ++this.nextId;
      this.pending = { id, resolve, reject, onPhase };
      try {
        if (!this.worker) {
          onPhase('loading-model');
          this.worker = new Worker(new URL('./classifier.worker.ts', import.meta.url), { type: 'module' });
          this.worker.onmessage = ({ data }: MessageEvent<WorkerMessage>) => {
            const pending = this.pending;
            if (!pending || data.id !== pending.id) return;
            if (data.type === 'status') pending.onPhase(data.phase);
            else if (data.type === 'result' && isCategory(data.category) && typeof data.description === 'string' && data.description.trim()) {
              this.pending = null; pending.resolve({ category: data.category, description: data.description });
            } else {
              this.pending = null;
              pending.reject(new Error(data.type === 'error' ? (data.code ? draftErrors[data.code] : messages[data.phase]) : messages.classifying));
            }
          };
          this.worker.onerror = (event) => { event.preventDefault(); this.failWorker(); };
          this.worker.onmessageerror = () => this.failWorker();
        }
        this.worker.postMessage({ id, report, clarifications });
      } catch { this.failWorker(); }
    });
  }
  private failWorker() {
    const pending = this.pending;
    this.pending = null;
    this.worker?.terminate(); this.worker = null;
    pending?.reject(new Error('No pudimos iniciar el clasificador. Vuelve a generar el ticket para reintentar.'));
  }
  dispose() { this.failWorker(); }
}
