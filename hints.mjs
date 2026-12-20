import {tip,opening} from './tips.mjs';
import {targets} from './tools/balance/game.mjs';

const cistern=i=>'.cistern:nth-child('+(i+1)+')';
const short=s=>s.towns.findIndex(t=>t.goods && t.head<t.headNeeded && t.head+t.goods>=t.headNeeded);
const tank=s=>s.towns.findIndex((t,i)=>!s.state.capacity[i] && (s.state.cash>=3 || t.head>t.headNeeded));
const missed=s=>s.state.miss.findIndex(n=>n>=2);
const calendar='#demand-title';
export function hintsFor(level){
  const [services,funds]=targets[level];
  // Teaching order: the goal first, then one idea per tip. Three opening tips
  // run before the first move; after that the game shows at most one a turn.
  return [
    opening('goal','Your goal',`Supply two towns with cloth and water. Serve each ${services} times across 26 deliveries and finish with ${funds} funds. Four consecutive misses end the season.`,'#clock'),
    opening('valley','Down the valley','Look for water behind glass and goods under the roof beside it. Today’s order starts at the top and reaches town on day 3.','#valley'),
    opening('sign','One change a day','Each day, change one setting at the top, or hold. Settings stay until you change them. Then sign.','#sign'),
    tip('towns','What towns need','Each town needs 1 cloth and 3 head of water every day. The gauge shows what will arrive.',
      '.cistern',s=>s.turn>=2),
    tip('miss','Missed days','A lit lamp is a missed day. If all four light up in a row, the season ends.',
      s=>cistern(missed(s))+' .lamps',s=>missed(s)>=0),
    tip('sluice','The carriers','Drag the lever to split today’s carriers between the banks. Each carrier brings 2 head of water down its bank.',
      '.dial',s=>s.turn>=3),
    tip('feed','Raw fibre','Choose raw fibre for each shed, west on the left. The count above each row shows reserves. Making a bale costs 1 head of water.',
      '.bins',s=>s.turn>=4),
    tip('crossing','The crossing','Each loom weaves yesterday’s bales from the opposite bank. Each cloth costs one head of local water.',
      '.loom',s=>s.turn>=5),
    tip('water','Cloth or water','This town will get its cloth but not enough water. Weave less, or send more carriers its way.',
      s=>cistern(short(s)),s=>s.turn>1 && short(s)>=0),
    tip('funds','Spare cloth sells','Cloth beyond what a town needs earns 1 fund each, even on a day it misses.',
      '#cash',s=>s.state.gross>0),
    tip('tank','Storage tanks','For 3 funds a town can store 2 spare head of water for a dry day.',
      s=>'#tanks button[data-order="'+'EF'[tank(s)]+'"]',s=>s.turn>1 && tank(s)>=0),
    tip('cloth','Demand grows','After six services, a town needs 2 cloth one day in every four. The calendar shows which days.',
      calendar,s=>Math.max(...s.state.served)>=5),
    tip('head','More water','After twelve services, a town needs 4 head of water on its listed days. Check the calendar.',
      calendar,s=>Math.max(...s.state.served)>=11),
    tip('final','The finish',`Serve each town ${services} times and finish with ${funds} funds. The last two deliveries arrive on their own after day 24.`,
      '#clock',s=>s.turn>=20)
  ];
}
export const hints=hintsFor('standard');
