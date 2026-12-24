import { Buffer } from 'node:buffer';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const DECISIONS_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/decisions';
export const DEFAULT_DECISION_MODEL = 'gemini-decision-1';
export const UPSTREAM_TIMEOUT_MS = 4500;
export const UPSTREAM_IMAGE_TIMEOUT_MS = 8000;

const RETRYABLE_UPSTREAM_STATUSES = new Set([429, 503]);
export const MAX_JSON_BODY_BYTES = 2 * 1024 * 1024;
const MAX_ZOO_PNG_BASE64_CHARS = 1_800_000;

export const ZOOKEEPER_VISION_PROMPT =
  'A 4x4 grid (columns 1-4 left-to-right, rows A-D top-to-bottom: A1..D4, with each sector ID badge drawn in the top-left corner of its cell) over a four-habitat pixel-art zoo scene (Golden Savanna top-left, Bamboo Jungle top-right, Polar Penguin Cove bottom-left, Flamingo Lagoon bottom-right). Find the single true zookeeper wearing ALL of these traits: a wide-brim tan safari hat with a dark forest-green band, a forest-green utility vest over a light khaki shirt, and holding a silver metal feeding bucket with an orange carrot. Ignore lookalike decoys such as safari tourists in coral-red shirts with cameras, park botanists in baseball caps with blue watering cans, junior scouts in orange neckerchiefs, or snack vendors in red-and-white striped caps.';

const ZOO_ROWS = [
  ['A', 'top row A'],
  ['B', 'second row B'],
  ['C', 'third row C'],
  ['D', 'bottom row D'],
];
const ZOO_COLS = [
  ['1', 'leftmost column 1'],
  ['2', 'second column 2'],
  ['3', 'third column 3'],
  ['4', 'rightmost column 4'],
];

function sectorHabitatLabel(row, col) {
  const isTop = row === 'A' || row === 'B';
  const isLeft = col === '1' || col === '2';
  if (isTop && isLeft) return 'Golden Savanna top-left quadrant';
  if (isTop && !isLeft) return 'Bamboo Jungle top-right quadrant';
  if (!isTop && isLeft) return 'Polar Penguin Cove bottom-left quadrant';
  return 'Flamingo Lagoon bottom-right quadrant';
}

function buildCanonicalZookeeperQuestions() {
  const sectorCriteria = {};
  for (const [r, rName] of ZOO_ROWS) {
    for (const [c, cName] of ZOO_COLS) {
      const sector = `${r}${c}`;
      sectorCriteria[sector] =
        `Grid sector ${sector} (${rName}, ${cName}, ${sectorHabitatLabel(r, c)}, labeled "${sector}" in its top-left corner)`;
    }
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

export const ZOOKEEPER_QUESTIONS = buildCanonicalZookeeperQuestions();

const EXACT_SHOWCASE_HOST_RE =
  /^(?:[a-z0-9-]+-853813963450|ais-(?:dev|pre)-[a-z0-9-]+-73428471351)\.[a-z0-9-]+\.run\.app$/;
const BASE64_RE = /^[A-Za-z0-9+/]+={0,2}$/;
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 30;
const RATE_MAX_CONCURRENT = 2;
const MAX_RATE_BUCKETS = 4096;
const rateBuckets = new Map();

function isCloudRunRuntime() {
  return (
    typeof process.env.K_SERVICE === 'string' &&
    process.env.K_SERVICE.trim().length > 0
  );
}

export function isAllowedRequestOrigin(req) {
  const rawOrigin = req?.headers?.origin;
  const origin = typeof rawOrigin === 'string' ? rawOrigin.trim() : '';
  const inCloudRun = isCloudRunRuntime();

  if (!origin) {
    const secFetchSite = String(
      req?.headers?.['sec-fetch-site'] || '',
    ).toLowerCase();
    return secFetchSite === 'same-origin';
  }

  if (origin === 'null') {
    return false;
  }

  try {
    const parsed = new URL(origin);
    if (inCloudRun && parsed.protocol !== 'https:') {
      return false;
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }
    const hostname = parsed.hostname.toLowerCase();
    if (
      !inCloudRun &&
      (hostname === 'localhost' ||
        hostname === '127.0.0.1' ||
        hostname.endsWith('.usercontent.goog'))
    ) {
      return true;
    }
    return (
      hostname === 'aistudio.google.com' ||
      hostname === 'ai.studio' ||
      hostname.endsWith('.ai.studio') ||
      EXACT_SHOWCASE_HOST_RE.test(hostname)
    );
  } catch {
    return false;
  }
}

function isInternalOrLoopbackIp(ip) {
  const clean = ip.startsWith('::ffff:') ? ip.slice(7) : ip;
  if (
    clean === '127.0.0.1' ||
    clean === '::1' ||
    clean.startsWith('127.') ||
    clean.startsWith('10.') ||
    clean.startsWith('169.254.') ||
    clean.startsWith('192.168.') ||
    clean.startsWith('fe80:') ||
    clean.startsWith('fc') ||
    clean.startsWith('fd')
  ) {
    return true;
  }
  const m172 = clean.match(/^172\.(\d{1,3})\./);
  if (m172) {
    const second = Number(m172[1]);
    if (second >= 16 && second <= 31) return true;
  }
  return false;
}

function normalizeIpKey(rawIp) {
  const ip = String(rawIp || '').trim().toLowerCase();
  if (!ip) return 'unknown';
  const v4Mapped = ip.startsWith('::ffff:') && ip.includes('.') ? ip.slice(7) : ip;
  if (!v4Mapped.includes(':')) return v4Mapped;
  const noZone = v4Mapped.split('%')[0];
  const parts = noZone.split('::');
  if (parts.length > 2) return noZone;
  const left = parts[0] ? parts[0].split(':').filter(Boolean) : [];
  const right = parts.length === 2 && parts[1] ? parts[1].split(':').filter(Boolean) : [];
  const fill = Math.max(0, 8 - (left.length + right.length));
  const full = [...left, ...Array(fill).fill('0000'), ...right].slice(0, 8);
  return `${full.slice(0, 4).map((h) => h.padStart(4, '0')).join(':')}::/64`;
}

export function extractClientIpKey(req) {
  const xff = req?.headers?.['x-forwarded-for'];
  const rawXff = Array.isArray(xff) ? xff.join(',') : typeof xff === 'string' ? xff : '';
  if (rawXff) {
    const hops = rawXff
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    while (hops.length > 1 && isInternalOrLoopbackIp(hops[hops.length - 1])) {
      hops.pop();
    }
    if (hops.length > 0) {
      return normalizeIpKey(hops[hops.length - 1]);
    }
  }
  return normalizeIpKey(req?.socket?.remoteAddress || 'unknown');
}

export function acquireRateLimitSlot(ipKey, now = Date.now()) {
  let bucket = rateBuckets.get(ipKey);
  if (!bucket) {
    if (rateBuckets.size >= MAX_RATE_BUCKETS) {
      const oldestKey = rateBuckets.keys().next().value;
      if (oldestKey !== undefined) rateBuckets.delete(oldestKey);
    }
    bucket = { timestamps: [], active: 0 };
    rateBuckets.set(ipKey, bucket);
  }

  const cutoff = now - RATE_WINDOW_MS;
  while (bucket.timestamps.length > 0 && bucket.timestamps[0] <= cutoff) {
    bucket.timestamps.shift();
  }

  if (
    bucket.active >= RATE_MAX_CONCURRENT ||
    bucket.timestamps.length >= RATE_MAX_REQUESTS
  ) {
    return null;
  }

  bucket.timestamps.push(now);
  bucket.active += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    bucket.active = Math.max(0, bucket.active - 1);
  };
}

export function resetRateLimitsForTest() {
  rateBuckets.clear();
}

export class DecisionUpstreamError extends Error {
  constructor(statusCode, code, message) {
    super(message);
    this.name = 'DecisionUpstreamError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function formatDecisionUpstreamError(status, rawBodyText = '') {
  let upstreamMessage = '';
  if (typeof rawBodyText === 'string' && rawBodyText.trim()) {
    try {
      const parsed = JSON.parse(rawBodyText);
      if (typeof parsed?.error?.message === 'string') {
        upstreamMessage = parsed.error.message.trim();
      }
    } catch {
      // Ignore non-JSON body
    }
  }

  if (
    status === 400 &&
    /api key not valid|api_key_invalid/i.test(`${upstreamMessage} ${rawBodyText}`)
  ) {
    return new DecisionUpstreamError(
      400,
      'AUTH_ERROR',
      'Gemini Decision rejected the API key (API key not valid). Verify GEMINI_API_KEY in Settings > Secrets or your local .env file.',
    );
  }

  if (status === 401 || status === 403) {
    return new DecisionUpstreamError(
      401,
      'AUTH_ERROR',
      `Gemini Decision rejected the API key (HTTP ${status}). Verify your GEMINI_API_KEY configuration and permissions.`,
    );
  }

  if (status === 429) {
    return new DecisionUpstreamError(
      429,
      'RATE_LIMITED',
      'Gemini Decision hit rate-limit quota (HTTP 429). Wait a moment and retry scan.',
    );
  }

  if (status === 404) {
    return new DecisionUpstreamError(
      404,
      'MODEL_NOT_FOUND',
      'Gemini Decision model endpoint was not found (HTTP 404).',
    );
  }

  if (status >= 500) {
    return new DecisionUpstreamError(
      500,
      'UPSTREAM_UNAVAILABLE',
      `Gemini Decision is temporarily unavailable (HTTP ${status}). Please retry scan.`,
    );
  }

  return new DecisionUpstreamError(
    status >= 400 && status < 500 ? status : 500,
    'UPSTREAM_ERROR',
    upstreamMessage
      ? `Gemini Decision request failed (HTTP ${status}): ${upstreamMessage}`
      : `Gemini Decision request failed (HTTP ${status || 500}).`,
  );
}

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = resolve(__dirname, '..');

export function isPlaceholderApiKey(value) {
  if (!value || typeof value !== 'string') return true;
  const trimmed = value.trim();
  if (!trimmed) return true;
  const upper = trimmed.toUpperCase();
  if (
    upper === 'PLACEHOLDER_API_KEY' ||
    upper === 'YOUR_API_KEY' ||
    upper === 'YOUR_GEMINI_API_KEY' ||
    upper === 'GEMINI_API_KEY' ||
    upper === 'API_KEY' ||
    upper === 'PLACEHOLDER' ||
    upper === 'CHANGEME' ||
    upper.startsWith('MY_') ||
    trimmed.startsWith('<')
  ) {
    return true;
  }
  return false;
}

export function readLiveGeminiKey(customRoot = PROJECT_ROOT) {
  const envCandidates = [process.env.GEMINI_API_KEY, process.env.API_KEY];
  for (const val of envCandidates) {
    if (!isPlaceholderApiKey(val)) {
      return { apiKey: val.trim(), source: 'process.env' };
    }
  }

  if (!isCloudRunRuntime()) {
    const dotEnvPath = resolve(customRoot, '.env');
    if (existsSync(dotEnvPath)) {
      try {
        const content = readFileSync(dotEnvPath, 'utf-8');
        for (const rawLine of content.split('\n')) {
          const line = rawLine.trim();
          if (!line || line.startsWith('#')) continue;
          const eqIdx = line.indexOf('=');
          if (eqIdx === -1) continue;
          const key = line.slice(0, eqIdx).trim();
          const val = line
            .slice(eqIdx + 1)
            .trim()
            .replace(/^['"]|['"]$/g, '');
          if (
            (key === 'GEMINI_API_KEY' || key === 'API_KEY') &&
            !isPlaceholderApiKey(val)
          ) {
            return { apiKey: val, source: '.env' };
          }
        }
      } catch {
        // Ignore unreadable local .env
      }
    }
  }

  return { apiKey: '', source: 'none' };
}

function compareUtf8Keys(a, b) {
  return Buffer.from(a, 'utf-8').compare(Buffer.from(b, 'utf-8'));
}

function asNumber(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

export function normalizeProbabilities(weights, decimals) {
  const sortedKeys = Object.keys(weights || {}).sort(compareUtf8Keys);
  if (sortedKeys.length === 0) return {};

  const precision = decimals ?? (sortedKeys.length > 8 ? 3 : 2);
  const scale = 10 ** precision;

  const cleanWeights = sortedKeys.map((k) => {
    const v = weights[k];
    return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0;
  });
  let total = cleanWeights.reduce((acc, v) => acc + v, 0);

  if (total <= 0) {
    for (let i = 0; i < cleanWeights.length; i++) cleanWeights[i] = 1;
    total = cleanWeights.length;
  }

  const scaled = cleanWeights.map((w) => (w / total) * scale);
  const floors = scaled.map((s) => Math.floor(s));
  let remainder = scale - floors.reduce((acc, f) => acc + f, 0);

  const order = sortedKeys
    .map((key, idx) => ({
      key,
      idx,
      frac: scaled[idx] - floors[idx],
    }))
    .sort((a, b) => {
      if (Math.abs(b.frac - a.frac) > 1e-12) return b.frac - a.frac;
      return compareUtf8Keys(a.key, b.key);
    });

  for (let i = 0; i < order.length && remainder > 0; i++) {
    floors[order[i].idx] += 1;
    remainder -= 1;
  }

  const out = {};
  for (let i = 0; i < sortedKeys.length; i++) {
    out[sortedKeys[i]] = Number((floors[i] / scale).toFixed(precision));
  }
  return out;
}

export function pickWinningChoice(probabilities) {
  const sortedKeys = Object.keys(probabilities || {}).sort(compareUtf8Keys);
  if (sortedKeys.length === 0) {
    return { choice: '', confidence: 0 };
  }

  let bestKey = sortedKeys[0];
  let bestProb = probabilities[bestKey] ?? 0;

  for (let i = 1; i < sortedKeys.length; i++) {
    const key = sortedKeys[i];
    const prob = probabilities[key] ?? 0;
    if (prob > bestProb) {
      bestKey = key;
      bestProb = prob;
    }
  }

  return { choice: bestKey, confidence: bestProb };
}

export function validateZookeeperPngBase64(rawData) {
  if (typeof rawData !== 'string') {
    return { ok: false, message: 'Zoo scene PNG image data is required.' };
  }
  const clean = rawData
    .replace(/^data:image\/png;base64,/i, '')
    .replace(/\s+/g, '');
  if (clean.length < 64) {
    return { ok: false, message: 'Zoo scene PNG image is empty or truncated.' };
  }
  if (clean.length > MAX_ZOO_PNG_BASE64_CHARS) {
    return { ok: false, message: 'Zoo scene PNG image exceeds maximum size.' };
  }
  if (clean.length % 4 !== 0 || !BASE64_RE.test(clean)) {
    return { ok: false, message: 'Zoo scene PNG must be valid base64.' };
  }
  const header = Buffer.from(clean.slice(0, 32), 'base64');
  if (header.length < 24) {
    return { ok: false, message: 'Zoo scene PNG header is truncated.' };
  }
  for (let i = 0; i < PNG_SIGNATURE.length; i += 1) {
    if (header[i] !== PNG_SIGNATURE[i]) {
      return { ok: false, message: 'Zoo scene snapshot must be a PNG image.' };
    }
  }
  if (header.toString('ascii', 12, 16) !== 'IHDR') {
    return { ok: false, message: 'Zoo scene PNG is missing IHDR chunk.' };
  }
  const width = header.readUInt32BE(16);
  const height = header.readUInt32BE(20);
  if (width < 64 || width > 3840 || height < 64 || height > 3840) {
    return { ok: false, message: 'Zoo scene PNG dimensions are out of bounds.' };
  }
  return { ok: true, base64: clean };
}

export function buildVerifiedZookeeperPayload(request) {
  if (!request || typeof request !== 'object' || Array.isArray(request)) {
    return { ok: false, message: 'Request body must be a JSON object.' };
  }

  for (const k of Object.keys(request)) {
    if (k !== 'model' && k !== 'input' && k !== 'questions' && k !== 'imageBase64') {
      return { ok: false, message: `Unsupported request field: ${k}.` };
    }
  }

  if (request.questions !== undefined) {
    if (
      !request.questions ||
      typeof request.questions !== 'object' ||
      Array.isArray(request.questions)
    ) {
      return { ok: false, message: 'Invalid questions object.' };
    }
    const qKeys = Object.keys(request.questions);
    if (qKeys.length !== 1 || qKeys[0] !== 'zookeeper_sector') {
      return {
        ok: false,
        message: 'Only the zookeeper_sector question is permitted on this endpoint.',
      };
    }
  }

  let rawImageData = null;
  if (typeof request.imageBase64 === 'string') {
    rawImageData = request.imageBase64;
  } else if (Array.isArray(request.input)) {
    if (request.input.length === 0 || request.input.length > 2) {
      return {
        ok: false,
        message: 'Input must contain the zoo scene PNG snapshot.',
      };
    }
    let imageCount = 0;
    for (const block of request.input) {
      if (!block || typeof block !== 'object' || Array.isArray(block)) {
        return { ok: false, message: 'Invalid content block in input.' };
      }
      if (
        'uri' in block ||
        'fileData' in block ||
        'file_data' in block ||
        'fileUri' in block ||
        'file_uri' in block
      ) {
        return { ok: false, message: 'External media URIs are not permitted.' };
      }
      if (block.type === 'text') {
        if (
          typeof block.text !== 'string' ||
          block.text !== ZOOKEEPER_VISION_PROMPT
        ) {
          return {
            ok: false,
            message: 'Custom text prompts are not permitted on this endpoint.',
          };
        }
      } else if (block.type === 'image') {
        if (block.mime_type && block.mime_type !== 'image/png') {
          return { ok: false, message: 'Only image/png snapshots are accepted.' };
        }
        imageCount += 1;
        rawImageData = block.data;
      } else {
        return {
          ok: false,
          message: `Unsupported input modality: ${String(block.type)}.`,
        };
      }
    }
    if (imageCount !== 1) {
      return { ok: false, message: 'Exactly one image/png snapshot is required.' };
    }
  } else {
    return { ok: false, message: 'Zoo scene PNG snapshot input is required.' };
  }

  const pngCheck = validateZookeeperPngBase64(rawImageData);
  if (!pngCheck.ok) {
    return pngCheck;
  }

  return {
    ok: true,
    payload: {
      model: DEFAULT_DECISION_MODEL,
      input: [
        { type: 'text', text: ZOOKEEPER_VISION_PROMPT },
        {
          type: 'image',
          data: pngCheck.base64,
          mime_type: 'image/png',
          resolution: 'high',
        },
      ],
      questions: ZOOKEEPER_QUESTIONS,
    },
  };
}

function estimateCanonicalInputTokens() {
  let chars = ZOOKEEPER_VISION_PROMPT.length;
  const q = ZOOKEEPER_QUESTIONS.zookeeper_sector;
  chars += q.instructions.length + 48;
  for (const [k, desc] of Object.entries(q.criteria)) {
    chars += k.length + String(desc).length + 8;
  }
  return Math.max(24, Math.round(chars / 4) + 516);
}

function normalizeUpstreamAnswers(raw, latencyMs, model) {
  if (raw?.prompt_feedback && !raw?.answers) return null;
  if (!raw?.answers || typeof raw.answers !== 'object') return null;

  const ans = raw.answers.zookeeper_sector;
  if (!ans || typeof ans !== 'object') return null;

  const rawProbs =
    ans.probabilities &&
    typeof ans.probabilities === 'object' &&
    !Array.isArray(ans.probabilities)
      ? ans.probabilities
      : ans.choice &&
          typeof ans.choice === 'object' &&
          !Array.isArray(ans.choice)
        ? ans.choice
        : null;
  if (!rawProbs) return null;

  const criteria = ZOOKEEPER_QUESTIONS.zookeeper_sector.criteria;
  const probabilities = {};
  for (const optKey of Object.keys(criteria)) {
    probabilities[optKey] = asNumber(rawProbs[optKey]) ?? 0;
  }
  const picked = pickWinningChoice(probabilities);
  const choice =
    typeof ans.choice === 'string' && ans.choice in probabilities
      ? ans.choice
      : picked.choice;
  const confidence =
    asNumber(ans.confidence) ?? probabilities[choice] ?? picked.confidence;

  const fallbackTokens = estimateCanonicalInputTokens();
  const inputTokens = asNumber(raw.usage?.total_input_tokens) ?? fallbackTokens;
  const totalTokens = asNumber(raw.usage?.total_tokens) ?? inputTokens;

  return {
    answers: {
      zookeeper_sector: {
        type: 'choice',
        choice,
        probabilities,
        confidence,
      },
    },
    usage: {
      total_input_tokens: inputTokens,
      total_output_tokens: 0,
      total_tokens: totalTokens,
    },
    telemetry: {
      latency_ms: Math.max(1, Math.round(latencyMs)),
      source: 'live',
      model,
    },
  };
}

function composeTimeoutSignal(timeoutMs, parentSignal) {
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  if (!parentSignal) return timeoutSignal;
  if (typeof AbortSignal.any === 'function') {
    return AbortSignal.any([parentSignal, timeoutSignal]);
  }
  return parentSignal;
}

function sleepAbortable(ms, signal) {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolvePromise, rejectPromise) => {
    if (signal?.aborted) {
      rejectPromise(signal.reason ?? new Error('Aborted'));
      return;
    }
    const onAbort = () => {
      clearTimeout(timer);
      rejectPromise(signal?.reason ?? new Error('Aborted'));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolvePromise();
    }, ms);
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export async function evaluateDecisions(payload, options = {}) {
  const resolvedKey =
    options.apiKey !== undefined
      ? options.apiKey
      : readLiveGeminiKey().apiKey;
  const hasValidKey = !isPlaceholderApiKey(resolvedKey);

  if (!hasValidKey) {
    throw new DecisionUpstreamError(
      401,
      'MISSING_API_KEY',
      'Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets or your local .env file.',
    );
  }

  const fetchFn = options.fetchImpl ?? fetch;
  const timeoutMs = UPSTREAM_IMAGE_TIMEOUT_MS;
  const bodyStr = JSON.stringify(payload);
  const headers = {
    'Content-Type': 'application/json',
    'x-goog-api-key': resolvedKey.trim(),
    'User-Agent': 'aistudio-build',
  };
  const startedAt = performance.now();

  try {
    let ok = false;
    let status = 0;
    let bodyText = '';

    for (let attempt = 0; attempt < 2; attempt += 1) {
      if (options.signal?.aborted) {
        throw options.signal.reason ?? new Error('Aborted');
      }
      try {
        const response = await fetchFn(DECISIONS_ENDPOINT, {
          method: 'POST',
          redirect: 'error',
          headers,
          body: bodyStr,
          signal: composeTimeoutSignal(timeoutMs, options.signal),
        });

        if (
          attempt === 0 &&
          RETRYABLE_UPSTREAM_STATUSES.has(response.status) &&
          !options.signal?.aborted
        ) {
          await response.body?.cancel?.().catch(() => {});
          const delayMs =
            options.retryDelayMs !== undefined
              ? options.retryDelayMs
              : 250 + Math.floor(Math.random() * 201);
          await sleepAbortable(delayMs, options.signal);
          continue;
        }

        ok = response.ok;
        status = response.status;
        bodyText = await response.text();
        break;
      } catch (fetchErr) {
        if (options.signal?.aborted || attempt === 1) {
          throw fetchErr;
        }
        const delayMs =
          options.retryDelayMs !== undefined ? options.retryDelayMs : 250;
        await sleepAbortable(delayMs, options.signal);
      }
    }

    const elapsedMs = performance.now() - startedAt;
    if (!ok) {
      throw formatDecisionUpstreamError(status, bodyText);
    }

    const rawJson = JSON.parse(bodyText);
    const normalized = normalizeUpstreamAnswers(
      rawJson,
      elapsedMs,
      payload.model,
    );
    if (!normalized) {
      throw new DecisionUpstreamError(
        500,
        'INVALID_RESPONSE',
        'Gemini Decision returned an unexpected response payload.',
      );
    }
    return normalized;
  } catch (err) {
    if (options.signal?.aborted) {
      throw err;
    }
    if (err instanceof DecisionUpstreamError) {
      throw err;
    }
    console.error('Gemini Decision upstream scan failed:', err);
    const isTimeout =
      err &&
      (err.name === 'TimeoutError' ||
        /timeout|deadline/i.test(String(err.message || '')));
    throw new DecisionUpstreamError(
      500,
      isTimeout ? 'TIMEOUT' : 'NETWORK_ERROR',
      isTimeout
        ? 'Gemini Decision scan timed out before completing. Please retry scan.'
        : 'Unable to reach the Gemini Decisions API endpoint.',
    );
  }
}

async function readJsonBody(req, maxBytes = MAX_JSON_BODY_BYTES) {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  const rawLen = Number(req?.headers?.['content-length'] || 0);
  if (Number.isFinite(rawLen) && rawLen > maxBytes) {
    req.pause?.();
    const err = new Error('Request payload exceeds 2 MB limit.');
    err.statusCode = 413;
    throw err;
  }
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > maxBytes) {
      req.pause?.();
      const err = new Error('Request payload exceeds 2 MB limit.');
      err.statusCode = 413;
      throw err;
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf-8').trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

function safeStatusCode(statusCode) {
  if (statusCode === 403) return 401;
  if (statusCode === 502 || statusCode === 503 || statusCode === 504) return 500;
  return statusCode;
}

function sendJson(res, statusCode, data, extraHeaders = {}) {
  if (res.writableEnded) return;
  res.statusCode = safeStatusCode(statusCode);
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  for (const [k, v] of Object.entries(extraHeaders)) {
    res.setHeader(k, v);
  }
  res.end(JSON.stringify(data));
}

export async function handleApiRequest(req, res, options = {}) {
  const url = new URL(req.url || '/', 'http://localhost');
  if (!url.pathname.startsWith('/api/')) {
    return false;
  }

  if (req.method === 'GET' && url.pathname === '/api/health') {
    sendJson(res, 200, { status: 'ok' });
    return true;
  }

  if (req.method === 'POST' && url.pathname === '/api/decide') {
    if (!isAllowedRequestOrigin(req)) {
      sendJson(res, 401, {
        ok: false,
        error: {
          code: 'FORBIDDEN_ORIGIN',
          status: 401,
          message: 'Cross-origin or untrusted request rejected.',
        },
      });
      return true;
    }

    const contentType = String(req?.headers?.['content-type'] || '').toLowerCase();
    if (!contentType.startsWith('application/json')) {
      sendJson(res, 415, {
        ok: false,
        error: {
          code: 'UNSUPPORTED_MEDIA_TYPE',
          status: 415,
          message: 'Expected Content-Type: application/json.',
        },
      });
      return true;
    }

    const ipKey = extractClientIpKey(req);
    const releaseSlot = acquireRateLimitSlot(ipKey);
    if (!releaseSlot) {
      sendJson(
        res,
        429,
        {
          ok: false,
          error: {
            code: 'RATE_LIMITED',
            status: 429,
            message: 'Too many scan requests. Please wait a moment and retry.',
          },
        },
        { 'Retry-After': '10' },
      );
      return true;
    }

    try {
      let body;
      try {
        body = await readJsonBody(req);
      } catch (err) {
        const status =
          err && typeof err.statusCode === 'number' ? err.statusCode : 400;
        if (status === 413) {
          res.once?.('finish', () => req.destroy?.());
        }
        sendJson(
          res,
          status,
          {
          ok: false,
          error: {
            code: status === 413 ? 'PAYLOAD_TOO_LARGE' : 'INVALID_JSON',
            status,
            message:
              err instanceof Error ? err.message : 'Malformed JSON request body.',
          },
          },
          status === 413 ? { Connection: 'close' } : {},
        );
        return true;
      }

      const verified = buildVerifiedZookeeperPayload(body);
      if (!verified.ok) {
        sendJson(res, 400, {
          ok: false,
          error: {
            code: 'BAD_REQUEST',
            status: 400,
            message: verified.message,
          },
        });
        return true;
      }

      const apiKey =
        typeof options.apiKey === 'string'
          ? options.apiKey
          : readLiveGeminiKey().apiKey;
      const abortController = new AbortController();
      res.on('close', () => {
        if (!res.writableEnded) {
          abortController.abort();
        }
      });

      try {
        const decisionResponse = await evaluateDecisions(verified.payload, {
          apiKey,
          fetchImpl: options.fetchImpl,
          retryDelayMs: options.retryDelayMs,
          signal: abortController.signal,
        });
        sendJson(res, 200, decisionResponse);
      } catch (err) {
        if (abortController.signal.aborted || res.writableEnded) {
          return true;
        }
        if (err instanceof DecisionUpstreamError) {
          sendJson(res, err.statusCode, {
            ok: false,
            error: {
              code: err.code,
              status: err.statusCode,
              message: err.message,
            },
          });
          return true;
        }
        console.error('Unexpected zookeeper decision handler error:', err);
        sendJson(res, 500, {
          ok: false,
          error: {
            code: 'INTERNAL_ERROR',
            status: 500,
            message: 'Unexpected decision evaluation error.',
          },
        });
      }
      return true;
    } finally {
      releaseSlot();
    }
  }

  sendJson(res, 404, {
    ok: false,
    error: {
      code: 'NOT_FOUND',
      status: 404,
      message: `Unknown API route: ${req.method} ${url.pathname}`,
    },
  });
  return true;
}
