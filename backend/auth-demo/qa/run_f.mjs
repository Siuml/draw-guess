// Scenario group F: 终局后状态锁定 + 真实服务器端到端冒烟
import { rec, dump, finish, openGame, roomOf, playersOf, aliveOf, endDiscussion, vote, kill, guess, advance, POST } from "./lib.mjs";
const SC = "F";
// F1 正常结束(白板猜错)后的状态锁定
{
  const g = await openGame({ wolf: 1, civ: 2, angel: 1, blank: 1 }, ["房主", "小明", "小红", "小刚", "小美"]);
  const c = g.code, w = g.byRole("wolf")[0], blank = g.byRole("blank")[0];
  await endDiscussion(c, g.host);
  for (const n of aliveOf(c)) await vote(c, n, w);
  await advance(c);                                    // → endgame
  await kill(c, g.byRole("angel")[0], blank); await advance(c);  // → blank_guess
  await guess(c, blank, "错", "错");                     // → finished, civilian
  const ph1 = roomOf(c).phase, wn1 = roomOf(c).winner;
  const a = await advance(c);
  const k = await kill(c, g.byRole("angel")[0], g.byRole("civilian")[0]);
  const v = await vote(c, g.byRole("civilian")[0], g.byRole("angel")[0]);
  rec(SC, "F1 游戏结束后应锁定：不可再推进阶段/行动/投票", { advance: 400, kill: 400, vote: 400 },
    { phase: ph1, winner: wn1, advance: a.status, kill: k.status, vote: v.status },
    a.status === 400 && k.status === 400 && v.status === 400, "werewolf-routes.js:434");
}
console.log(JSON.stringify(dump(), null, 1));
finish();
process.exit(0);
