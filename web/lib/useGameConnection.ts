"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { config } from "./config";
import { hostHeaders } from "./host";
import {
  AnswerAcceptedPayload,
  GameFinishedPayload,
  GameState,
  JoinedPayload,
  PlayerJoinedPayload,
  QuestionRevealedPayload,
  QuestionStartedPayload,
  RoomStatePayload,
  ServerMessage,
  initialGameState,
} from "./gameTypes";

function tokenKey(code: string) {
  return `quizmocha:token:${code}`;
}

function applyMessage(state: GameState, msg: ServerMessage): GameState {
  switch (msg.type) {
    case "joined": {
      const p = msg.payload as JoinedPayload;
      return {
        ...state,
        connected: true,
        selfId: p.player_id,
        phase: state.phase === "connecting" ? "lobby" : state.phase,
      };
    }
    case "player_joined": {
      const p = msg.payload as PlayerJoinedPayload;
      if (state.roster.some((r) => r.id === p.player_id)) return state;
      return {
        ...state,
        roster: [...state.roster, { id: p.player_id, name: p.name, avatar: p.avatar }],
      };
    }
    case "question_started": {
      const p = msg.payload as QuestionStartedPayload;
      return {
        ...state,
        phase: "question",
        question: p,
        answeredIds: [],
        myAnswerChoice: null,
        myAnswerCorrect: null,
        correctChoice: null,
        pointsAwarded: {},
        explanation: null,
        stats: {},
      };
    }
    case "answer_accepted": {
      // The server confirms only *that* an answer was recorded — never
      // whether it was right. Every client hears about every lock-in so the
      // room can show how many players are done, while correctness stays
      // hidden until question_revealed arrives for everyone at once.
      const p = msg.payload as AnswerAcceptedPayload;
      if (state.answeredIds.includes(p.player_id)) return state;
      return { ...state, answeredIds: [...state.answeredIds, p.player_id] };
    }
    case "question_revealed": {
      const p = msg.payload as QuestionRevealedPayload;
      return {
        ...state,
        phase: "reveal",
        correctChoice: p.correct_choice,
        pointsAwarded: p.points_awarded,
        scores: p.scores,
        explanation: p.explanation ?? null,
        myAnswerCorrect:
          state.myAnswerChoice === null ? null : state.myAnswerChoice === p.correct_choice,
      };
    }
    case "game_finished": {
      const p = msg.payload as GameFinishedPayload;
      return {
        ...state,
        phase: "finished",
        scores: p.final_scores,
        hasFastestPlayer: p.has_fastest_player,
        fastestPlayerId: p.fastest_player_id ?? null,
        stats: p.stats ?? {},
      };
    }
    case "game_reset": {
      return {
        ...state,
        phase: "lobby",
        question: null,
        answeredIds: [],
        myAnswerChoice: null,
        myAnswerCorrect: null,
        correctChoice: null,
        pointsAwarded: {},
        scores: {},
        hasFastestPlayer: false,
        fastestPlayerId: null,
        stats: {},
        explanation: null,
      };
    }
    case "room_state": {
      const p = msg.payload as RoomStatePayload;
      const correctChoice = p.correct_choice ?? null;
      const myAnswerChoice = p.my_answer_choice ?? null;
      return {
        ...state,
        connected: true,
        phase: p.phase,
        question: p.question ?? null,
        answeredIds: p.answered_ids ?? [],
        myAnswerChoice,
        myAnswerCorrect:
          correctChoice !== null && myAnswerChoice !== null
            ? myAnswerChoice === correctChoice
            : null,
        correctChoice,
        pointsAwarded: p.points_awarded ?? {},
        scores: p.scores ?? {},
        hasFastestPlayer: p.has_fastest_player ?? false,
        fastestPlayerId: p.fastest_player_id ?? null,
        stats: p.stats ?? {},
        explanation: p.explanation ?? null,
      };
    }
    default:
      return state;
  }
}

export function useGameConnection(code: string, name: string, avatar: string) {
  const [state, setState] = useState<GameState>(initialGameState);
  const [connectFailed, setConnectFailed] = useState(false);
  const [retryTick, setRetryTick] = useState(0);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!code) return;
    let cancelled = false;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    // A dropped connection after joining retries forever (the player is in a
    // live game). A socket that never managed to join is retried a few times
    // and then reported, so a stale or mistyped room code doesn't spin on
    // "Connecting..." for good.
    let everJoined = false;
    let failedAttempts = 0;

    function connect() {
      if (cancelled) return;
      const token = sessionStorage.getItem(tokenKey(code)) ?? "";
      const params = new URLSearchParams({ code, name, avatar });
      if (token) params.set("token", token);
      const ws = new WebSocket(`${config.wsBase}/ws?${params.toString()}`);
      wsRef.current = ws;

      ws.onmessage = (evt) => {
        const msg = JSON.parse(evt.data) as ServerMessage;

        if (msg.type === "joined") {
          // The server never echoes our own join as a player_joined
          // broadcast (it only notifies other, already-connected clients),
          // so we add ourselves to the roster here using the name we
          // already know from this connection's own parameters.
          const p = msg.payload as JoinedPayload;
          everJoined = true;
          failedAttempts = 0;
          setConnectFailed(false);
          sessionStorage.setItem(tokenKey(code), p.token);
          setState((prev) => {
            const next = applyMessage(prev, msg);
            if (next.roster.some((r) => r.id === p.player_id)) return next;
            return { ...next, roster: [...next.roster, { id: p.player_id, name, avatar }] };
          });
          return;
        }

        setState((prev) => applyMessage(prev, msg));
      };
      ws.onclose = () => {
        if (cancelled) return;
        setState((prev) => ({ ...prev, connected: false }));
        if (!everJoined) {
          failedAttempts += 1;
          if (failedAttempts >= 3) {
            setConnectFailed(true);
            return;
          }
        }
        retryTimer = setTimeout(connect, 1200);
      };
      ws.onerror = () => {
        ws.close();
      };
    }

    // Deferred rather than called synchronously: React's development-mode
    // Strict Mode mounts every effect, cleans it up, then mounts it again in
    // the same tick to catch missing cleanup logic. Calling `new
    // WebSocket(...)` synchronously here would open a real connection (and
    // let the server register a real player) for that throwaway first
    // mount. Deferring by a tick means the throwaway mount's cleanup sets
    // `cancelled` before this ever runs, so only the real, final mount
    // actually opens a socket.
    const initialConnectTimer = setTimeout(connect, 0);

    return () => {
      cancelled = true;
      clearTimeout(initialConnectTimer);
      if (retryTimer) clearTimeout(retryTimer);
      wsRef.current?.close();
    };
  }, [code, name, avatar, retryTick]);

  const reconnect = useCallback(() => {
    setConnectFailed(false);
    setState((prev) => ({ ...prev, phase: "connecting", connected: false }));
    setRetryTick((n) => n + 1);
  }, []);

  const submitAnswer = useCallback((choice: number) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    setState((prev) => ({ ...prev, myAnswerChoice: choice }));
    ws.send(JSON.stringify({ type: "submit_answer", choice }));
  }, []);

  const rematch = useCallback(async () => {
    const res = await fetch(`${config.apiBase}/rooms/${code}/rematch`, {
      method: "POST",
      headers: hostHeaders(code),
    });
    if (!res.ok) throw new Error(`rematch failed: ${res.status}`);
  }, [code]);

  return { state, submitAnswer, rematch, connectFailed, reconnect };
}
