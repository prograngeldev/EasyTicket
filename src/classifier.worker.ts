import { env, pipeline } from '@huggingface/transformers';
import type { ZeroShotClassificationPipeline } from '@huggingface/transformers';
import type { ClassifyRequest, ClassificationPhase, WorkerMessage } from './protocol';
import { classificationCandidates as candidates } from './ticket';
import { DraftError, draftDescription } from './drafter';

env.allowLocalModels = false;
// Works on static hosts without requiring cross-origin isolation.
env.backends.onnx.wasm!.numThreads = 1;
const MODEL = 'iagovar/zeroshot_selectra_medium_onnx';
const REVISION = '027ca70aeb047dd7a0fd01f276ee240c1f1de9d2';
let instance: Promise<ZeroShotClassificationPipeline> | null = null;
let busy = false;
function send(message: WorkerMessage) { self.postMessage(message); }

self.addEventListener('message', async ({ data }: MessageEvent<ClassifyRequest>) => {
  if (busy) return;
  busy = true;
  let phase: ClassificationPhase = 'loading-model';
  try {
    if (!instance) {
      send({ id: data.id, type: 'status', phase });
      instance = pipeline('zero-shot-classification', MODEL, {
        revision: REVISION, dtype: 'q8', device: 'wasm',
      }).catch((error: unknown) => { instance = null; throw error; });
    }
    const classifier = await instance;
    phase = 'classifying';
    send({ id: data.id, type: 'status', phase });
    const classificationReport = [data.report, ...data.clarifications.filter(item => item.answer !== null).map(item => `${item.question} ${item.answer}`)].join('\n');
    const output = await classifier(classificationReport, Object.keys(candidates), {
      hypothesis_template: 'Este texto trata sobre {}.', multi_label: false,
    });
    if (Array.isArray(output) || !output.labels.length || output.scores.length !== output.labels.length ||
        !output.scores.every((score) => Number.isFinite(score))) throw new Error('Invalid output');
    const category = candidates[output.labels[0]];
    if (!category) throw new Error('Unknown category');
    phase = 'writing-description';
    send({ id: data.id, type: 'status', phase });
    const description = await draftDescription(data.report, data.clarifications);
    send({ id: data.id, type: 'result', category, description });
  } catch (error) { send({ id: data.id, type: 'error', phase, code: error instanceof DraftError ? error.code : undefined }); }
  finally { busy = false; }
});
