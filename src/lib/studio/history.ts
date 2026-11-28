import type { HistoryState } from './types';

export const DEFAULT_MAX_HISTORY_STEPS = 50;

export function createHistoryState<T>(
  initial: T,
  maxSteps: number = DEFAULT_MAX_HISTORY_STEPS
): HistoryState<T> {
  const safeMax = Math.max(30, Math.floor(maxSteps));
  return {
    past: [],
    present: initial,
    future: [],
    maxSteps: safeMax,
  };
}

export function canUndo<T>(history: HistoryState<T>): boolean {
  return history.past.length > 0;
}

export function canRedo<T>(history: HistoryState<T>): boolean {
  return history.future.length > 0;
}

/**
 * Pushes a new committed state onto the history stack.
 * Clears any redo future (branching behavior) and trims oldest entries beyond maxSteps.
 */
export function pushHistoryState<T>(
  history: HistoryState<T>,
  nextPresent: T,
  isEqual?: (a: T, b: T) => boolean
): HistoryState<T> {
  if (isEqual && isEqual(history.present, nextPresent)) {
    return history;
  }
  const nextPast = [...history.past, history.present];
  const overflow = nextPast.length - history.maxSteps;
  const trimmedPast = overflow > 0 ? nextPast.slice(overflow) : nextPast;

  return {
    past: trimmedPast,
    present: nextPresent,
    future: [],
    maxSteps: history.maxSteps,
  };
}

/**
 * Updates the present state WITHOUT creating a history entry.
 * Used during live slider dragging or layer dragging; commit once on pointer-up via commitLivePreview.
 */
export function replacePresentWithoutHistory<T>(
  history: HistoryState<T>,
  nextPresent: T
): HistoryState<T> {
  return {
    ...history,
    present: nextPresent,
  };
}

/**
 * Commits a live-dragged change using the baseline snapshot captured when the drag began.
 */
export function commitDraggedState<T>(
  history: HistoryState<T>,
  dragStartBaseline: T,
  finalPresent: T,
  isEqual?: (a: T, b: T) => boolean
): HistoryState<T> {
  if (isEqual && isEqual(dragStartBaseline, finalPresent)) {
    return {
      ...history,
      present: finalPresent,
    };
  }
  const nextPast = [...history.past, dragStartBaseline];
  const overflow = nextPast.length - history.maxSteps;
  const trimmedPast = overflow > 0 ? nextPast.slice(overflow) : nextPast;
  return {
    past: trimmedPast,
    present: finalPresent,
    future: [],
    maxSteps: history.maxSteps,
  };
}

export function undoHistory<T>(history: HistoryState<T>): HistoryState<T> {
  if (history.past.length === 0) {
    return history;
  }
  const previous = history.past[history.past.length - 1];
  const nextPast = history.past.slice(0, -1);
  return {
    past: nextPast,
    present: previous,
    future: [history.present, ...history.future],
    maxSteps: history.maxSteps,
  };
}

export function redoHistory<T>(history: HistoryState<T>): HistoryState<T> {
  if (history.future.length === 0) {
    return history;
  }
  const [next, ...restFuture] = history.future;
  const nextPast = [...history.past, history.present];
  const overflow = nextPast.length - history.maxSteps;
  return {
    past: overflow > 0 ? nextPast.slice(overflow) : nextPast,
    present: next,
    future: restFuture,
    maxSteps: history.maxSteps,
  };
}

export function resetHistoryToBaseline<T>(
  history: HistoryState<T>,
  baseline: T,
  isEqual?: (a: T, b: T) => boolean
): HistoryState<T> {
  return pushHistoryState(history, baseline, isEqual);
}
