// Scenario group E: 收尾边界复测
import { rec, dump, finish, openGame, roomOf, playersOf, aliveOf, endDiscussion, vote, kill, guess, advance, POST } from "./lib.mjs";
const SC = "E";

// E1 人数已满 (3人房, 第4人应被拒)
{
  const cr = await POST("/api/werewolf/rooms", { host_name: "H", wolf_count: 0, civilian_count: 2, angel_count: 0, blank_count: 1 });
  const c = cr.data.room.code;
  const r1 = await POST(`/api/werewolf/rooms/${c}/join`, { name: "X" });
  const r2 = await POST(`/api/werewolf/rooms/${c}/join`, { name: "Y" });
  const r3 = await POST(`/api/werewolf/rooms/${c}/join`, { name: "Z" });
  rec(SC, "E1 waiting 阶段人数已满时不可再加入(3人房)", { X: 200, Y: 200, Z: 400, msg: "房间人数已满" },
    { X: r1.status, Y: r2.status, Z: r3.status, msg: r3.data?.message },
    r1.status === 200 && r2.status === 200 && r3.status === 400, "werewolf-routes.js:160-162");
}
// E2 blank_guess 超时 → 白板死 + 平民胜
{
  const g = await openGame({ wolf: 1, civ: 2, angel: 1, blank: 1 }, ["房主", "小明", "小红", "小刚", "小美"]);
  const c = g.code, w = g.byRole("wolf")[0], blank = g.byRole("blank")[0];
  await endDiscussion(c, g.host); await advance(c); await advance(c);   // → night
  await kill(c, w, g.byRole("civilian")[0]); await advance(c);           // 狼杀1民 → discussion
  await endDiscussion(c, g.host);
  for (const n of aliveOf(c)) await vote(c, n, blank);                   // 投出白板
  await advance(c);
  const ph = roomOf(c).phase;
  await advance(c);                                                      // 猜词超时
  const rm = roomOf(c);
  const bl = playersOf(c).find(p => p.name === blank);
  rec(SC, "E2 白板被投票出局 → 触发猜词；猜词超时 → 白板死亡、平民阵营获胜",
    { voteOutPhase: "blank_guess", finalPhase: "finished", winner: "civilian", blankAlive: 0 },
    { voteOutPhase: ph, finalPhase: rm.phase, winner: rm.winner, blankAlive: bl.alive },
    ph === "blank_guess" && rm.phase === "finished" && rm.winner === "civilian" && bl.alive === 0, "文档§7.1+§7.2 / werewolf-routes.js:508-510,486-490");
}
// E3 被投票出局的白板猜对 → 白板独赢
{
  const g = await openGame({ wolf: 1, civ: 2, angel: 1, blank: 1 }, ["房主", "小明", "小红", "小刚", "小美"]);
  const c = g.code, w = g.byRole("wolf")[0], blank = g.byRole("blank")[0];
  await endDiscussion(c, g.host); await advance(c); await advance(c);
  await kill(c, w, g.byRole("civilian")[0]); await advance(c);
  await endDiscussion(c, g.host);
  for (const n of aliveOf(c)) await vote(c, n, blank);
  await advance(c);
  const r = await guess(c, blank, "苹果", "香蕉");
  const rm = roomOf(c);
  rec(SC, "E3 白板被投出时猜对两个词 → 白板独赢", { winner: "blank", result: "blank_win" },
    { status: r.status, winner: rm.winner, result: r.data?.result }, rm.winner === "blank", "文档§8优先级2 / werewolf-routes.js:508-510,415-418");
}
// E4 结束后不可再推进/行动
{
  const g = await openGame({ wolf: 1, civ: 2, angel: 1, blank: 1 }, ["房主", "小明", "小红", "小刚", "小美"]);
  const c = g.code, w = g.byRole("wolf")[0];
  await endDiscussion(c, g.host);
  for (const n of aliveOf(c)) await vote(c, n, w);
  await advance(c);                                   // → endgame
  const r = await advance(c); await advance(c);        // 终局空转
  const a1 = await advance(c);                         // finished 后
  const k1 = await kill(c, g.byRole("angel")[0], g.byRole("civilian")[0]);
  rec(SC, "E4 游戏结束后不可再推进阶段或行动", "400 当前阶段无法推进", { advance: a1.status, kill: k1.status },
    a1.status === 400, "werewolf-routes.js:434");
}
// E5 白板猜词一次性
{
  const g = await openGame({ wolf: 1, civ: 2, angel: 1, blank: 1 }, ["房主", "小明", "小红", "小刚", "小美"]);
  const r1 = await guess(g.code, g.byRole("blank")[0], "错A", "错B");
  const r2 = await guess(g.code, g.byRole("blank")[0], "苹果", "香蕉");
  rec(SC, "E5 猜词一次性：猜错后不可再猜", "第2次应被拒",
    { first: r1.data?.result, second: r2.status, secondResult: r2.data?.result, winner: roomOf(g.code).winner },
    r2.status !== 200, "文档§7.2「猜词是一次性的」/ werewolf-routes.js:403-424");
}
// E6 行动人数无上限 (多人同时操作)
{
  const g = await openGame({ wolf: 2, civ: 4, angel: 1, blank: 1 }, ["房主", "A", "B", "C", "D", "E", "F", "G"]);
  const c = g.code;
  await endDiscussion(c, g.host); await advance(c); await advance(c);  // → night
  const alive = aliveOf(c);
  const codes = [];
  for (const n of alive) codes.push((await kill(c, n, alive[(alive.indexOf(n) + 1) % alive.length])).status);
  rec(SC, "E6 黑夜无行动人数上限(所有人均可行动)", "全部 200", { statuses: codes }, codes.every(s => s === 200), "文档§5.1 / werewolf-routes.js:381-399");
}
console.log(JSON.stringify(dump(), null, 1));
finish();
process.exit(0);
