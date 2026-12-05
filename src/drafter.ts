import type { DraftErrorCode } from './protocol';
import type { Clarification } from './clarification';

export const draftErrors: Record<DraftErrorCode, string> = {
  NOT_CONFIGURED: 'Falta configurar GROQ_API_KEY en backend/.env.local. Añade la clave y reinicia el backend.',
  INVALID_API_KEY: 'Groq rechazó la clave de API. Revisa GROQ_API_KEY en el backend y reinícialo.',
  RATE_LIMITED: 'Se alcanzó la cuota de Groq. Espera un momento y vuelve a generar el ticket.',
  INVALID_REPORT: 'Revisa el reporte (hasta 6.000 caracteres) y las respuestas (hasta 1.000 caracteres cada una).',
  TIMEOUT: 'La respuesta tardó demasiado. Vuelve a intentarlo.',
  UNAVAILABLE: 'No pudimos conectar con el servicio de redacción. Comprueba que el backend esté iniciado y vuelve a intentarlo.',
  INVALID_RESPONSE: 'No pudimos obtener una respuesta completa. Vuelve a intentarlo o genera el ticket con lo que tienes.',
};

export class DraftError extends Error {
  constructor(public code: DraftErrorCode) { super(draftErrors[code]); }
}

export async function requestJson(path: string, body: unknown): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(40_000),
    });
  } catch (error) {
    throw new DraftError(error instanceof Error && error.name === 'TimeoutError' ? 'TIMEOUT' : 'UNAVAILABLE');
  }
  let result: { description?: unknown; code?: unknown };
  try { result = await response.json(); }
  catch { throw new DraftError('UNAVAILABLE'); }
  if (!response.ok) {
    const code = result?.code;
    throw new DraftError(typeof code === 'string' && Object.hasOwn(draftErrors, code) ? code as DraftErrorCode : 'UNAVAILABLE');
  }
  return result;
}

export async function draftDescription(report: string, clarifications: Clarification[] = []): Promise<string> {
  const result = await requestJson('/api/description', { report, clarifications }) as { description?: unknown } | null;
  if (typeof result?.description !== 'string' || !result.description.trim() || result.description.length > 5000) throw new DraftError('INVALID_RESPONSE');
  return result.description;
}
