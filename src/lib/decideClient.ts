import { ALL_SECTORS, sectorToHabitat, type ZooHabitatId } from '../game/zooEngine';
import type {
  DecisionInputBlock,
  DecisionQuestion,
  DecisionRequest,
  DecisionResponse,
} from '../types/decisions';

const DEFAULT_MODEL = 'gemini-decision-1';

export const ZOOKEEPER_VISION_PROMPT =
  'A 4x4 grid (columns 1-4 left-to-right, rows A-D top-to-bottom: A1..D4, with each sector ID badge drawn in the top-left corner of its cell) over a four-habitat pixel-art zoo scene (Golden Savanna top-left, Bamboo Jungle top-right, Polar Penguin Cove bottom-left, Flamingo Lagoon bottom-right). Find the single true zookeeper wearing ALL of these traits: a wide-brim tan safari hat with a dark forest-green band, a forest-green utility vest over a light khaki shirt, and holding a silver metal feeding bucket with an orange carrot. Ignore lookalike decoys such as safari tourists in coral-red shirts with cameras, park botanists in baseball caps with blue watering cans, junior scouts in orange neckerchiefs, or snack vendors in red-and-white striped caps.';

export function buildZookeeperQuestions(): Record<string, DecisionQuestion> {
  const rowNames: Record<string, string> = {
    A: 'top row A',
    B: 'second row B',
    C: 'third row C',
    D: 'bottom row D',
  };
  const colNames: Record<string, string> = {
    '1': 'leftmost column 1',
    '2': 'second column 2',
    '3': 'third column 3',
    '4': 'rightmost column 4',
  };
  const habitatNames: Record<ZooHabitatId, string> = {
    savanna: 'Golden Savanna top-left quadrant',
    jungle: 'Bamboo Jungle top-right quadrant',
    polar: 'Polar Penguin Cove bottom-left quadrant',
    lagoon: 'Flamingo Lagoon bottom-right quadrant',
  };

  const sectorCriteria: Record<string, string | null> = {};
  for (const sector of ALL_SECTORS) {
    const hab = sectorToHabitat(sector);
    sectorCriteria[sector] =
      `Grid sector ${sector} (${rowNames[sector[0]]}, ${colNames[sector[1]]}, ${habitatNames[hab]}, labeled "${sector}" in its top-left corner)`;
  }

  return {
    zookeeper_sector: {
      type: 'choice',
      instructions:
        'Which grid sector (A1 through D4) contains the zookeeper wearing a wide-brim tan safari hat with green band, forest-green utility vest over khaki shirt, holding a silver feeding bucket with an orange carrot?',
      criteria: sectorCriteria,
    },
  };
}

export const ZOOKEEPER_QUESTIONS = buildZookeeperQuestions();

async function extractDecisionHttpErrorMessage(response: Response): Promise<string> {
  try {
    const text = await response.text();
    if (text) {
      const parsed = JSON.parse(text) as {
        error?: string | { message?: string };
      };
      if (
        typeof parsed?.error === 'object' &&
        parsed.error &&
        typeof parsed.error.message === 'string' &&
        parsed.error.message.trim()
      ) {
        return parsed.error.message.trim();
      }
      if (typeof parsed?.error === 'string' && parsed.error.trim()) {
        return parsed.error.trim();
      }
    }
  } catch {
    // Ignore non-JSON body
  }
  return `Gemini Decision scan failed (HTTP ${response.status}).`;
}

export async function createDecision(
  req: DecisionRequest,
  signal?: AbortSignal,
): Promise<DecisionResponse> {
  let response: Response;
  try {
    response = await fetch('/api/decide', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(req),
      signal,
    });
  } catch (err) {
    if (signal?.aborted || (err instanceof Error && err.name === 'AbortError')) {
      throw err;
    }
    throw new Error(
      'Could not connect to the Gemini evaluation server. Check your connection and retry.',
    );
  }

  if (!response.ok) {
    throw new Error(await extractDecisionHttpErrorMessage(response));
  }

  const data = (await response.json()) as DecisionResponse;
  if (!data || typeof data !== 'object' || !data.answers) {
    throw new Error('Gemini Decision returned an invalid response payload.');
  }
  return data;
}

function redactBase64Block(block: DecisionInputBlock): DecisionInputBlock {
  if (block.type === 'image') {
    if (block.data.startsWith('<') && block.data.endsWith('>')) {
      return block;
    }
    const rawLen = block.data ? block.data.length : 0;
    const approxKb = Math.max(1, Math.round((rawLen * 3) / 4 / 1024));
    return {
      ...block,
      data: `<base64 image (${block.mime_type}, ~${approxKb} KB)>`,
    };
  }
  return block;
}

export function sanitizeRequestForDisplay(req: DecisionRequest): {
  model: string;
  input: string | DecisionInputBlock[];
  questions: DecisionRequest['questions'];
} {
  const model = req.model || DEFAULT_MODEL;
  const input = Array.isArray(req.input)
    ? req.input.map(redactBase64Block)
    : req.input;

  return {
    model,
    input,
    questions: req.questions,
  };
}

export function buildSdkSnippet(
  req: DecisionRequest,
  res: DecisionResponse | null,
): string {
  const wire = sanitizeRequestForDisplay(req);
  const formattedPayload = JSON.stringify(wire, null, 2);
  const apiKeyExpr = ['process', 'env', 'GEMINI_API_KEY'].join('.');

  const telemetryComment = res
    ? `// Live: ${Math.round(res.telemetry.latency_ms)} ms\n`
    : '';

  return `${telemetryComment}import { GoogleGenAI } from '@google/genai';\n\nconst ai = new GoogleGenAI({ apiKey: ${apiKeyExpr} });\n\nconst result = await ai.decisions.create(${formattedPayload});\nconst sector = result.answers.zookeeper_sector;\nif (sector?.type === 'choice') {\n  console.log(sector.choice, sector.probabilities);\n}\n`;
}
