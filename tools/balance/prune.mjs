// One chronological pass through a winning campaign; later standing orders
// can affect the value of earlier ones, so this is not a minimum proof.
import {replay} from './search.mjs';

export function prune(plan, board) {
  const reduced = plan.slice();
  for (const [index, order] of plan.entries()) {
    if (order === '-') continue;
    reduced[index] = '-';
    if (!replay(reduced, board).win) reduced[index] = order;
  }
  return reduced;
}
