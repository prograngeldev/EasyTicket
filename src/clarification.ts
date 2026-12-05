import { DraftError, requestJson } from './drafter';

export const questionTopics = ['subject', 'symptom', 'since', 'scope', 'impact', 'changes'] as const;
export type QuestionTopic = typeof questionTopics[number];
export type Question = { id: QuestionTopic; prompt: string };
export type Clarification = { id: QuestionTopic; question: string; answer: string | null };
type Assessment = { ready: true; question: null } | { ready: false; question: Question };

export async function clarifyReport(report: string, clarifications: Clarification[]): Promise<Assessment> {
  const result = await requestJson('/api/clarify', { report, clarifications }) as Partial<Assessment> | null;
  if (result?.ready === true && result.question === null) return { ready: true, question: null };
  const question = result?.question;
  if (result?.ready !== false || !question || !questionTopics.includes(question.id) ||
      clarifications.some(item => item.id === question.id) || typeof question.prompt !== 'string' || !question.prompt.trim() || question.prompt.length > 220) {
    throw new DraftError('INVALID_RESPONSE');
  }
  return { ready: false, question };
}
