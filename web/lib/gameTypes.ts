export type PlayerId = string;

export interface ServerMessage<T = unknown> {
  type: string;
  payload: T;
}

export interface JoinedPayload {
  player_id: PlayerId;
  token: string;
}

export interface PlayerJoinedPayload {
  player_id: PlayerId;
  name: string;
  avatar?: string;
}

export interface QuestionStartedPayload {
  question_id: string;
  text: string;
  image?: string; // e.g. "flag:TR"
  choices: string[];
  deadline: string; // RFC3339
  index: number;
  total: number;
}

export interface AnswerAcceptedPayload {
  player_id: PlayerId;
}

export interface QuestionRevealedPayload {
  correct_choice: number;
  points_awarded: Record<PlayerId, number>;
  scores: Record<PlayerId, number>;
  /** Optional author-written note; only sent with the reveal. */
  explanation?: string;
}

export interface PlayerStats {
  correct: number;
  wrong: number;
  unanswered: number;
  longest_streak: number;
  avg_response_ms: number;
}

export interface GameFinishedPayload {
  final_scores: Record<PlayerId, number>;
  has_fastest_player: boolean;
  fastest_player_id?: PlayerId;
  /** Server-computed per-player summary; absent on older backends. */
  stats?: Record<PlayerId, PlayerStats>;
}

export type GamePhase = "connecting" | "lobby" | "question" | "reveal" | "finished";

export interface Player {
  id: PlayerId;
  name: string;
  avatar?: string;
}

export interface GameState {
  phase: GamePhase;
  connected: boolean;
  selfId: PlayerId | null;
  roster: Player[];
  answeredIds: PlayerId[];
  question: QuestionStartedPayload | null;
  myAnswerChoice: number | null;
  myAnswerCorrect: boolean | null;
  correctChoice: number | null;
  pointsAwarded: Record<PlayerId, number>;
  scores: Record<PlayerId, number>;
  hasFastestPlayer: boolean;
  fastestPlayerId: PlayerId | null;
  stats: Record<PlayerId, PlayerStats>;
  explanation: string | null;
  error: string | null;
}

export const initialGameState: GameState = {
  phase: "connecting",
  connected: false,
  selfId: null,
  roster: [],
  answeredIds: [],
  question: null,
  myAnswerChoice: null,
  myAnswerCorrect: null,
  correctChoice: null,
  pointsAwarded: {},
  scores: {},
  hasFastestPlayer: false,
  fastestPlayerId: null,
  stats: {},
  explanation: null,
  error: null,
};
