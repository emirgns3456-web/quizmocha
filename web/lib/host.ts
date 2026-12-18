// The room creator receives a secret host token from POST /rooms. It lives in
// sessionStorage for that browser tab only, is never put in the shareable URL,
// and must be sent as X-Host-Token to start or restart the game.

const HOST_KEY_PREFIX = "quizmocha:host:";

export function hostTokenKey(code: string): string {
  return `${HOST_KEY_PREFIX}${code.toUpperCase()}`;
}

export function storeHostToken(code: string, token: string): void {
  try {
    sessionStorage.setItem(hostTokenKey(code), token);
  } catch {
    // Storage can be unavailable in private modes; the server still guards
    // start/rematch, the creator just won't be recognised on this tab.
  }
}

export function readHostToken(code: string): string | null {
  try {
    return sessionStorage.getItem(hostTokenKey(code));
  } catch {
    return null;
  }
}

export function hostHeaders(code: string): Record<string, string> {
  const token = readHostToken(code);
  return token ? { "X-Host-Token": token } : {};
}
