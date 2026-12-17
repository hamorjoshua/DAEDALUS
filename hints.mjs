import {tip,opening} from './tips.mjs';
import {targets} from './tools/balance/game.mjs';

const cistern=i=>'.cistern:nth-child('+(i+1)+')';
const short=s=>s.towns.findIndex(t=>t.goods && t.head<t.headNeeded && t.head+t.goods>=t.headNeeded);
const tank=s=>s.towns.findIndex((t,i)=>!s.state.capacity[i] && (s.state.cash>=3 || t.head>t.headNeeded));
const missed=s=>s.state.miss.findIndex(n=>n>=2);
const calendar='#demand-tab';
const [services,funds]=targets.standard;
export const hints=[
  opening('valley','The valley','Follow three releases down the valley. What you release today reaches the towns two days from now.','#valley'),
  opening('sluice','The sluice','Split today’s six carriers between the banks. Each carrier leaves with two head of water.','.gate'),
  opening('feed','Wool and flax','Feed raw wool and flax to make up to two bales per bank. Each bale uses one carrier and spends one head.','.bins'),
  opening('towns','The towns','Each town starts out needing one cloth and three head a day. Four misses in a row at either town end the season.','.cistern'),
  opening('sign','One daily change','Change one setting, buy a tank or hold, then sign the release. Your settings stay in place until you change them.','#sign'),
  tip('crossing','The crossing','Follow the bales across the bridge to the opposite loom. Weaving each cloth spends another head there.',
    '.bridge',s=>s.turn===2),
  tip('water','Cloth or water','Weaving cloth leaves less water for this cistern. Balance the two before you sign the next release.',
    s=>cistern(short(s)),s=>s.turn>1 && short(s)>=0),
  tip('funds','Spare cloth','Each cloth beyond a town’s need earns one fund. You earn it even on a day the town misses.',
    '#cash',s=>s.state.gross>0),
  tip('tank','Add tanks','For 3 funds a town can store up to two spare head. Buy a tank in time to save today’s surplus for a dry day.',
    s=>cistern(tank(s))+' button',s=>s.turn>1 && tank(s)>=0),
  tip('miss','Missed days','Each lit lamp marks a missed day in this streak. Serve the town before all four light up or the season ends.',
    s=>cistern(missed(s))+' .lamps',s=>missed(s)>=0),
  tip('cloth','More cloth','After six services a town needs two cloth on its listed day in every four. Check the calendar before setting the feed.',
    calendar,s=>Math.max(...s.state.served)>=5),
  tip('head','More water','After twelve services a town needs four head on its listed day. Check the calendar and leave enough water after weaving.',
    calendar,s=>Math.max(...s.state.served)>=11),
  tip('final','The last days',`Serve each town ${services} times and finish with ${funds} funds. After day 24 the last two deliveries settle by themselves.`,
    '#clock',s=>s.turn>=20)
];
