import * as g from './game.mjs';

// Historical test inputs never imported by the browser.
export const references=['f21 - - - - F f12 - f21 E s4 f12 s3 f21 - f20 f21 - - f02 f21 s2 f12 s3'.split(' ')];

// Previously published stress plan, retained for comparisons.
export const previousPlan='f21 - - - - F f12 - f21 E s4 f12 s3 f21 - f20 f21 - - f20 f21 s2 f12 s3'.split(' ');

export const benchmarks=[...references,previousPlan];
export const value=g.rank;
export function strategies(sample,bot){
  const wins=allowed=>sample.filter(seed=>bot(g.scenario(seed),
    (after,t,z,m)=>allowed(m)?value(after,t,z):-Infinity).win).length;
  return {noStorage:wins(m=>!['E','F'].includes(m)),fullFeed:wins(m=>!m.startsWith('f'))};
}
