import type { FardKey } from '@good-heart/core';

/**
 * Holds the latest voice transcript between Record / Quick Check and Tally.
 * Kept in memory (not route params) so recap text never lands in the URL,
 * history, or proxy logs on web.
 */
export type RecapDraft = {
  text: string;
  focus?: FardKey;
};

let draft: RecapDraft | null = null;

export function setRecapDraft(next: RecapDraft): void {
  draft = {
    text: next.text,
    ...(next.focus ? { focus: next.focus } : {}),
  };
}

export function getRecapDraft(): RecapDraft | null {
  return draft;
}

export function clearRecapDraft(): void {
  draft = null;
}
