import type { Category } from './ticket';
import type { Clarification } from './clarification';
export type ClassificationPhase = 'loading-model' | 'classifying' | 'writing-description';
export type DraftErrorCode = 'NOT_CONFIGURED' | 'INVALID_API_KEY' | 'RATE_LIMITED' | 'INVALID_REPORT' | 'TIMEOUT' | 'UNAVAILABLE' | 'INVALID_RESPONSE';
export type ClassifyRequest = { id: number; report: string; clarifications: Clarification[] };
export type WorkerMessage =
  | { id: number; type: 'status'; phase: ClassificationPhase }
  | { id: number; type: 'result'; category: Category; description: string }
  | { id: number; type: 'error'; phase: ClassificationPhase; code?: DraftErrorCode };
