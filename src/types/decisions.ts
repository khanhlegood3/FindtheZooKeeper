export type QuestionType = 'noul' | 'choice' | 'score';

export interface NoulQuestion {
  type: 'noul';
  instructions: string;
  criteria?: {
    true_description: string;
    false_description: string;
  };
}

export interface ChoiceQuestion {
  type: 'choice';
  instructions: string;
  criteria: Record<string, string | null>;
}

export interface ScoreQuestion {
  type: 'score';
  instructions: string;
  criteria: string[];
}

export type DecisionQuestion = NoulQuestion | ChoiceQuestion | ScoreQuestion;

export type DecisionInputBlock =
  | { type: 'text'; text: string }
  | {
      type: 'image';
      data: string;
      mime_type: string;
      resolution?: 'low' | 'medium' | 'high' | 'ultra_high';
    };

export interface DecisionRequest {
  model?: string;
  input: string | DecisionInputBlock[];
  questions: Record<string, DecisionQuestion>;
}

export type DecisionAnswer =
  | { type: 'noul'; noul: number; confidence: number }
  | {
      type: 'choice';
      choice: string;
      probabilities: Record<string, number>;
      confidence: number;
    }
  | {
      type: 'score';
      score: number;
      legend: Record<string, string>;
      probabilities: Record<string, number>;
      confidence: number;
    };

export interface DecisionResponse {
  answers: Record<string, DecisionAnswer>;
  usage: {
    total_input_tokens: number;
    total_output_tokens: 0;
    total_tokens: number;
  };
  telemetry: {
    latency_ms: number;
    source: 'live';
    model: string;
  };
}

export interface ReadoutQuestionMeta {
  key: string;
  label: string;
  optionLabels?: Record<string, string>;
}

export interface DecisionSnapshot {
  request: DecisionRequest;
  response: DecisionResponse | null;
  questionOrder: ReadoutQuestionMeta[];
  isPending?: boolean;
  error?: string | null;
  onRetry?: () => void;
}

export interface GameStageProps {
  onDecisionUpdate: (snapshot: DecisionSnapshot) => void;
  autostart?: boolean;
  portraitSizePx?: 60 | 80;
}

export type GameId = 'zookeeper';

export interface ZooRaceWindowState {
  actualSector: string;
  phase: 'title' | 'playing' | 'gameover';
  winner: 'player' | 'gemini' | null;
  playerScore: number;
  geminiScore: number;
}

declare global {
  interface Window {
    __ZOO_RACE_STATE__?: ZooRaceWindowState;
  }
}
