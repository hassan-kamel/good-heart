/** Only the parts of the tab router that the rules below read and change. */
type TabState = {
  index: number;
  routes: readonly { key: string; name: string }[];
  history: readonly { type: string; key: string }[];
};

type StateChange = (...args: never[]) => unknown;

const ROOT = 'today';
/** The voice entry: once saved or left, there is nothing to go back to. */
const ENTRY_FLOW = ['record', 'tally'];

function trim<S extends TabState>(state: S): S {
  const nameOf = (key: string) => state.routes.find((r) => r.key === key)?.name;
  const current = state.routes[state.index]?.name ?? ROOT;
  if (current === ROOT) return { ...state, history: state.history.slice(-1) };
  if (ENTRY_FLOW.includes(current)) return state;
  return {
    ...state,
    history: state.history.filter(
      ({ key }) => !ENTRY_FLOW.includes(nameOf(key) ?? ''),
    ),
  };
}

/**
 * Back follows the screens visited, with two rules on top of the tab router's
 * own history: Today is the root, so back from it leaves the app, and a
 * finished voice entry is not returned to.
 */
export function withBackHistory<R extends { getStateForAction: StateChange }>(
  original: R,
): Pick<R, 'getStateForAction'> {
  const getStateForAction = (...args: never[]) => {
    const next = original.getStateForAction(...args) as TabState | null;
    // A partial state (no history yet) is completed by the router itself.
    return next?.history ? trim(next) : next;
  };
  return { getStateForAction: getStateForAction as R['getStateForAction'] };
}
