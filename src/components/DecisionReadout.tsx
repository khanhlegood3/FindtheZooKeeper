import { useState } from 'react';
import type {
  ChoiceQuestion,
  DecisionAnswer,
  DecisionQuestion,
  DecisionSnapshot,
  NoulQuestion,
  ReadoutQuestionMeta,
  ScoreQuestion,
} from '../types/decisions';

export interface DecisionReadoutProps {
  snapshot: DecisionSnapshot | null;
  onRetry?: () => void;
}

export function getDefaultZookeeperSnapshot(): DecisionSnapshot {
  const sectors = [
    'A1', 'A2', 'A3', 'A4',
    'B1', 'B2', 'B3', 'B4',
    'C1', 'C2', 'C3', 'C4',
    'D1', 'D2', 'D3', 'D4',
  ];
  const criteria: Record<string, string | null> = {};
  const probabilities: Record<string, number> = {};
  const optionLabels: Record<string, string> = {};
  for (const s of sectors) {
    criteria[s] = `Grid sector ${s}`;
    probabilities[s] = 0.0625;
    optionLabels[s] = s;
  }
  return {
    isPending: false,
    request: {
      model: 'gemini-decision-1',
      input: [
        {
          type: 'text',
          text: '4x4 grid over four-habitat pixel-art zoo scene.',
        },
      ],
      questions: {
        zookeeper_sector: {
          type: 'choice',
          instructions:
            'Which grid sector (A1 through D4) contains the zookeeper wearing a wide-brim tan safari hat with green band, forest-green utility vest over khaki shirt, holding a silver feeding bucket with an orange carrot?',
          criteria,
        },
      },
    },
    response: {
      answers: {
        zookeeper_sector: {
          type: 'choice',
          choice: 'A1',
          probabilities,
          confidence: 0.0625,
        },
      },
      usage: {
        total_input_tokens: 392,
        total_output_tokens: 0,
        total_tokens: 392,
      },
      telemetry: {
        latency_ms: 0,
        source: 'live',
        model: 'gemini-decision-1',
      },
    },
    questionOrder: [
      {
        key: 'zookeeper_sector',
        label: 'Which grid sector contains the zookeeper?',
        optionLabels,
      },
    ],
  };
}

function humanizeKey(raw: string): string {
  if (/^[A-D][1-4]$/.test(raw)) {
    return raw;
  }
  const spaced = raw.replace(/[_-]+/g, ' ').trim();
  if (!spaced) return raw;
  return spaced.charAt(0).toUpperCase() + spaced.slice(1).toLowerCase();
}

function ChoiceBlock({
  meta,
  question,
  answer,
}: {
  meta: ReadoutQuestionMeta;
  question: ChoiceQuestion;
  answer: Extract<DecisionAnswer, { type: 'choice' }> | undefined;
}) {
  const [expandedAll, setExpandedAll] = useState(false);
  const criteriaKeys = Object.keys(question.criteria);
  const probs = answer?.probabilities ?? {};
  const allKeys = criteriaKeys.length > 0 ? criteriaKeys : Object.keys(probs);
  const isLargeGrid = allKeys.length > 6;

  const orderedKeys = isLargeGrid
    ? [...allKeys].sort((a, b) => {
        const diff = (probs[b] ?? 0) - (probs[a] ?? 0);
        return Math.abs(diff) > 1e-6 ? diff : a.localeCompare(b);
      })
    : allKeys;

  const visibleKeys = isLargeGrid && !expandedAll ? orderedKeys.slice(0, 5) : orderedKeys;

  const hasAnswer = Boolean(answer);
  let winningKey = answer?.choice ?? '';
  if (hasAnswer && !winningKey && orderedKeys.length > 0) {
    winningKey = [...allKeys].sort(
      (a, b) => (probs[b] ?? 0) - (probs[a] ?? 0) || a.localeCompare(b),
    )[0];
  }

  return (
    <div className="choice-list" data-testid={`readout-choice-${meta.key}`}>
      {visibleKeys.map((optKey) => {
        const p = hasAnswer ? Math.max(0, Math.min(1, probs[optKey] ?? 0)) : 0;
        const isWinner = hasAnswer && optKey === winningKey;
        const label = meta.optionLabels?.[optKey] ?? humanizeKey(optKey);
        const pctWidth = hasAnswer ? `${Math.max(1.5, p * 100).toFixed(1)}%` : '0%';

        return (
          <div
            key={optKey}
            className={`prob-row${isLargeGrid ? ' compact-sector' : ''}${isWinner ? ' is-winner' : ''}`}
          >
            <span className="prob-option-name" title={label}>
              <span>{label}</span>
            </span>
            <div className="prob-bar-track" aria-hidden="true">
              <div className="prob-bar-fill" style={{ width: pctWidth }} />
            </div>
            <span className="prob-value tabular-nums">
              {hasAnswer ? p.toFixed(2) : '—'}
            </span>
          </div>
        );
      })}

      {isLargeGrid && (
        <div>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => setExpandedAll((prev) => !prev)}
          >
            <span>{expandedAll ? 'Top 5' : `All ${allKeys.length} sectors`}</span>
          </button>
        </div>
      )}
    </div>
  );
}

function NoulBlock({
  meta,
  answer,
}: {
  meta: ReadoutQuestionMeta;
  question: NoulQuestion;
  answer: Extract<DecisionAnswer, { type: 'noul' }> | undefined;
}) {
  const pYes = Math.max(0, Math.min(1, answer?.noul ?? 0));
  const pNo = Math.max(0, 1 - pYes);
  const isYes = pYes >= 0.5;
  const yesLabel = meta.optionLabels?.yes ?? 'Yes';
  const noLabel = meta.optionLabels?.no ?? 'No';

  return (
    <div className="choice-list" data-testid={`readout-noul-${meta.key}`}>
      <div className={`prob-row${isYes ? ' is-winner' : ''}`}>
        <span className="prob-option-name">{yesLabel}</span>
        <div className="prob-bar-track" aria-hidden="true">
          <div
            className="prob-bar-fill"
            style={{ width: `${Math.max(1.5, pYes * 100).toFixed(1)}%` }}
          />
        </div>
        <span className="prob-value tabular-nums">{pYes.toFixed(2)}</span>
      </div>
      <div className={`prob-row${!isYes ? ' is-winner' : ''}`}>
        <span className="prob-option-name">{noLabel}</span>
        <div className="prob-bar-track" aria-hidden="true">
          <div
            className="prob-bar-fill"
            style={{ width: `${Math.max(1.5, pNo * 100).toFixed(1)}%` }}
          />
        </div>
        <span className="prob-value tabular-nums">{pNo.toFixed(2)}</span>
      </div>
    </div>
  );
}

function ScoreBlock({
  meta,
  question,
  answer,
}: {
  meta: ReadoutQuestionMeta;
  question: ScoreQuestion;
  answer: Extract<DecisionAnswer, { type: 'score' }> | undefined;
}) {
  const levels = question.criteria;
  const probs = answer?.probabilities ?? {};

  let peakIdx = 0;
  let peakProb = -1;
  levels.forEach((_, idx) => {
    const p = probs[String(idx)] ?? 0;
    if (p > peakProb) {
      peakProb = p;
      peakIdx = idx;
    }
  });

  return (
    <div className="choice-list" data-testid={`readout-score-${meta.key}`}>
      {levels.map((levelDesc, idx) => {
        const p = Math.max(0, Math.min(1, probs[String(idx)] ?? 0));
        const isWinner = idx === peakIdx && peakProb > 0;
        return (
          <div
            key={idx}
            className={`prob-row${isWinner ? ' is-winner' : ''}`}
          >
            <span className="prob-option-name" title={levelDesc}>
              <span>{levelDesc}</span>
            </span>
            <div className="prob-bar-track" aria-hidden="true">
              <div
                className="prob-bar-fill"
                style={{ width: `${Math.max(1.5, p * 100).toFixed(1)}%` }}
              />
            </div>
            <span className="prob-value tabular-nums">{p.toFixed(2)}</span>
          </div>
        );
      })}
    </div>
  );
}

export function DecisionReadout({ snapshot, onRetry }: DecisionReadoutProps) {
  const effective = snapshot ?? getDefaultZookeeperSnapshot();
  const { request, response, isPending, error } = effective;
  const retryHandler = onRetry ?? effective.onRetry;

  const orderedMetas: ReadoutQuestionMeta[] =
    effective.questionOrder && effective.questionOrder.length > 0
      ? effective.questionOrder
      : Object.keys(request.questions).map((key) => ({
          key,
          label: request.questions[key]?.instructions ?? humanizeKey(key),
        }));

  const latencyMs = response?.telemetry.latency_ms ?? 0;

  return (
    <>
      {error && (
        <div
          className="readout-error-card"
          role="alert"
          data-testid="readout-error-card"
        >
          <span className="readout-error-icon" aria-hidden="true">
            <span className="material-symbols-outlined">error</span>
          </span>
          <div className="readout-error-copy">
            <p className="readout-error-title">Gemini Decision scan failed</p>
            <p className="readout-error-message">{error}</p>
          </div>
          {retryHandler && !isPending && (
            <button
              type="button"
              className="btn-error-retry"
              onClick={retryHandler}
              data-testid="readout-retry-btn"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                refresh
              </span>
              <span>Retry scan</span>
            </button>
          )}
        </div>
      )}

      <div className="readout-questions">
        {orderedMetas.map((meta, idx) => {
          const question: DecisionQuestion | undefined = request.questions[meta.key];
          if (!question) return null;
          const answer: DecisionAnswer | undefined = response?.answers?.[meta.key];

          return (
            <div key={meta.key} className="question-block">
              {idx > 0 && <hr className="readout-divider" />}
              <div className="question-header">
                <h2 className="question-label">{meta.label}</h2>
                {question.type === 'score' && answer?.type === 'score' && (
                  <span className="question-meta-tag tabular-nums">
                    {answer.score.toFixed(2)} / {Math.max(1, question.criteria.length - 1)}
                  </span>
                )}
              </div>

              {question.type === 'choice' && (
                <ChoiceBlock
                  meta={meta}
                  question={question}
                  answer={answer?.type === 'choice' ? answer : undefined}
                />
              )}

              {question.type === 'noul' && (
                <NoulBlock
                  meta={meta}
                  question={question}
                  answer={answer?.type === 'noul' ? answer : undefined}
                />
              )}

              {question.type === 'score' && (
                <ScoreBlock
                  meta={meta}
                  question={question}
                  answer={answer?.type === 'score' ? answer : undefined}
                />
              )}
            </div>
          );
        })}
      </div>

      <hr className="readout-divider" />

      <div className="readout-footer tabular-nums" data-testid="telemetry-strip">
        <span className="status-dot-inline">
          <span
            className={`status-dot ${
              isPending
                ? 'blue pulse'
                : error && !response
                  ? 'red'
                  : !response
                    ? 'neutral'
                    : 'green'
            }`}
            aria-hidden="true"
          />
          <span>
            {isPending && !response
              ? 'Scanning…'
              : error && !response
                ? 'Scan failed'
                : latencyMs > 0
                  ? `${Math.round(latencyMs)} ms`
                  : 'Ready'}
          </span>
        </span>
      </div>
    </>
  );
}
