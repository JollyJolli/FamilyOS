export type Destination = { kind: 'all' } | { kind: 'person' | 'family'; id: string };

type Navigation = {
  history: Destination[];
  index: number;
  revision: number;
  profileClosed: boolean;
};

type Action = { type: 'reset' | 'back' | 'forward' | 'close' } | { type: 'go'; to: Destination };

export const startNavigation: Navigation = { history: [{ kind: 'all' }], index: 0, revision: 0, profileClosed: false };

export function navigateTree(state: Navigation, action: Action): Navigation {
  if (action.type === 'reset') return startNavigation;
  if (action.type === 'close') return { ...state, profileClosed: true };
  if (action.type === 'go') {
    const current = state.history[state.index];
    const same = current.kind === action.to.kind && ('id' in current ? current.id : undefined)
      === ('id' in action.to ? action.to.id : undefined);
    if (same) return { ...state, revision: state.revision + 1, profileClosed: false };
    const history = [...state.history.slice(0, state.index + 1), action.to].slice(-101);
    return { history, index: history.length - 1, revision: state.revision + 1, profileClosed: false };
  }
  const index = state.index + (action.type === 'back' ? -1 : 1);
  if (index < 0 || index >= state.history.length) return state;
  return { ...state, index, revision: state.revision + 1, profileClosed: false };
}
