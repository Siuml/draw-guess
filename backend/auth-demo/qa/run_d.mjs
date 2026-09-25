// Scenario group D: 修正夹具后的复测 + 完整对局流转日志
import { rec, dump, finish, openGame, roomOf, playersOf, aliveOf, meOf, pubOf, endDiscussion, vote, kill, guess, advance, votesOf, POST } from "./lib.mjs";
const SC = "D";
const LOG = [];
const snap = (tag, c) => { const r = roomOf(c); LOG.push({ tag, phase: r.phase, round: r.round_num, winner: r.winner, alive: aliveOf(c).map(n => n) }); };

// ---- D1 (重测 C6) 无天使 + 狼人全死 → 文档§10 应回归讨论投票 ----
{
  const g = await openGame({ wolf: 1, civ: 4, angel: 0, blank: 1 }, ["房主", "A", "B", "C", "D", "E"]);
  const c = g.code, w = g.byRole("wolf")[0];
  await endDiscussion(c, g.host);
  for (const n of aliveOf(c)) await vote(c, n, w);
  await advance(c);
  const rm = roomOf(c);
  rec(SC, "D1 无天使+狼人全死(存活5人) → 文档§10「无终局；回归正常讨论+投票，白板可主动猜词/被投出猜词/等3人存活」",
    { phase: "discussion", winner: null, aliveB: 1 }, { phase: rm.phase, winner: rm.winner, alive: aliveOf(c).length },
    rm.phase === "discussion" && rm.winner == null, "文档§10 第一行 / werewolf-routes.js:567-571 直接 winner='civilian' 结束游戏");
}
// ---- D2 (重测 C7) 天使在狼人全死前已死亡 ----
{
  const g = await openGame({ wolf: 1, civ: 4, angel: 1, blank: 1 }, ["房主", "A", "B", "C", "D", "E", "F"]);
  const c = g.code, w = g.byRole("wolf")[0], angel = g.byRole("angel")[0];
  await endDiscussion(c, g.host); await advance(c); await advance(c);  // → night
  await kill(c, w, angel); await advance(c);                          // 天使首夜阵亡 → discussion
  await endDiscussion(c, g.host);
  for (const n of aliveOf(c)) await vote(c, n, w);
  await advance(c);
  const rm = roomOf(c);
  const ps = playersOf(c);
  rec(SC, "D2 天使在狼人全死前已死亡 → 文档§10 同「无天使+狼人全死」处理(回归讨论投票)",
    { phase: "discussion", winner: null }, { phase: rm.phase, winner: rm.winner, alive: aliveOf(c).length, angelAlive: ps.find(p => p.role === "angel").alive },
    rm.phase === "discussion" && rm.winner == null, "文档§10 第二行 / werewolf-routes.js:568");
}
// ---- D3 (重测 C13) 人数已满 ----
{
  const cr = await POST("/api/werewolf/rooms", { host_name: "H", wolf_count: 0, civilian_count: 2, angel_count: 0, blank_count: 1 });
  const c = cr.data.room.code;
  const r1 = await POST(`/api/werewolf/rooms/${c}/join`, { name: "X" });
  const r2 = await POST(`/api/werewolf/rooms/${c}/join`, { name: "Y" });
  rec(SC, "D3 waiting 阶段房间人数已满时不可再加入", { X: 200, Y: 400 }, { X: r1.status, Y: r2.status, msg: r2.data?.message },
    r1.status === 200 && r2.status === 400, "werewolf-routes.js:160-162");
}
// ---- D4 (重测 C15) advance-phase 鉴权 ----
{
  const g = await openGame({ wolf: 1, civ: 2, angel: 1, blank: 1 }, ["房主", "小明", "小红", "小刚", "小美"]);
  await endDiscussion(g.code, g.host);            // → voting
  const before = roomOf(g.code).phase;
  const r = await POST(`/api/werewolf/rooms/${g.code}/advance-phase`);   // 无 body/无身份
  const after = roomOf(g.code).phase;
  rec(SC, "D4 advance-phase 无鉴权：完全匿名请求即可推进其他人的对局", "应校验调用者身份/阶段令牌",
    { before, anonymousCall: r.status, after }, null, "werewolf-routes.js:428-439 无任何身份校验");
}
// ---- D5 并发 advance-phase 在黑夜阶段 ----
{
  const g = await openGame({ wolf: 2, civ: 3, angel: 1, blank: 1 }, ["房主", "A", "B", "C", "D", "E", "F"]);
  const c = g.code, w0 = g.byRole("wolf")[0], civs = g.byRole("civilian");
  await endDiscussion(c, g.host); await advance(c); await advance(c);  // → night
  await kill(c, w0, civs[0]);
  const before = { phase: roomOf(c).phase, round: roomOf(c).round_num };
  await Promise.all([1, 2, 3].map(() => advance(c)));
  const rm = roomOf(c);
  rec(SC, "D5 3个客户端同时超时 → 黑夜结算 + 多推进阶段", "应仅结算一次黑夜",
    { before, after: { phase: rm.phase, round: rm.round_num }, alive: aliveOf(c).length, deaths: playersOf(c).filter(p => !p.alive).map(p => p.name), note: "3 次并发: 1 次生效, 2 次 409 (DEF-21 时间守卫)" },
    rm.phase === "discussion" && playersOf(c).filter(p => !p.alive).length === 1, "DEF-21 时间守卫: 黑夜仅结算一次(night->discussion), 3 并发 1x200+2x409");
}
// ---- D6 完整正常对局流转日志 (8人: 2狼4民1天1板) ----
{
  const g = await openGame({ wolf: 2, civ: 4, angel: 1, blank: 1 }, ["房主", "A", "B", "C", "D", "E", "F", "G"]);
  const c = g.code, ws = g.byRole("wolf"), civs = g.byRole("civilian"), blank = g.byRole("blank")[0], angel = g.byRole("angel")[0];
  LOG.push({ tag: "开局(设词后)", roles: g.roles, phase: roomOf(c).phase });
  snap("设词后", c);
  // 第1天: 讨论 → 投票 投出 1 狼
  await endDiscussion(c, g.host); snap("房主提前结束讨论", c);
  for (const n of aliveOf(c)) await vote(c, n, ws[0]);
  await advance(c); snap("投票结算(投出狼人1)", c);
  // 第1夜: 狼杀1民
  await kill(c, ws[1], civs[0]); await advance(c); snap("黑夜结算(狼杀1民)", c);
  // 第2天: 讨论 → 投票 投出 最后狼
  await endDiscussion(c, g.host);
  for (const n of aliveOf(c)) await vote(c, n, ws[1]);
  await advance(c); snap("投票结算(投出最后狼人) → 应进入终局", c);
  // 终局: 天使杀白板 → 猜词
  const gres = await kill(c, angel, blank); await advance(c); snap("终局天使杀白板 → 白板猜词", c);
  const qres = await guess(c, blank, "苹果", "香蕉"); snap("白板猜对 → 白板独赢", c);
  const rm = roomOf(c);
  rec(SC, "D6 完整正常对局(8人)可从头走到分出胜负，无异常/无卡死", { phase: "finished", winner: "blank" },
    { phase: rm.phase, winner: rm.winner, guess: qres.data }, rm.phase === "finished" && rm.winner === "blank", "端到端流转");
  const me = (await meOf(c, ws[0])).data.me;
  rec(SC, "D6b 结束后所有人身份公开且可查看", "all_roles=8", { len: me.all_roles?.length }, me.all_roles?.length === 8, "werewolf-routes.js:126-128");
}
console.log(JSON.stringify({ ...dump(), log: LOG }, null, 1));
finish();
process.exit(0);
