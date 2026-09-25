// Scenario group C: 胜负结算 / 无狼人 / 无天使 / 异常流 / 并发 / 极小局
import { rec, dump, finish, openGame, roomOf, playersOf, aliveOf, meOf, pubOf, endDiscussion, vote, kill, guess, advance, votesOf, POST, GET } from "./lib.mjs";
const SC = "C";
const N5 = ["房主", "小明", "小红", "小刚", "小美"];

// ---- C1 优先级1: 3人存活含白板 → 白板直接获胜(即使狼人条件同时满足) ----
{
  const g = await openGame({ wolf: 1, civ: 2, angel: 1, blank: 1 }, N5);
  const c = g.code, w = g.byRole("wolf")[0], civs = g.byRole("civilian"), angel = g.byRole("angel")[0];
  await endDiscussion(c, g.host); await advance(c); await advance(c); // → night
  await kill(c, w, civs[0]);           // 狼杀1民
  await kill(c, civs[1], civs[0]);     // 另一民点杀 → 自杀
  await advance(c);
  const rm = roomOf(c);
  const alive = aliveOf(c);
  rec(SC, "C1 优先级1：存活3人(含白板) → 白板直接获胜(优先于狼人条件)", { alive: 3, winner: "blank" },
    { alive: alive.length, winner: rm.winner, phase: rm.phase, note: "此时存活狼1 vs 平民阵营1 也满足狼人条件" },
    rm.winner === "blank", "文档§8优先级1 / werewolf-routes.js:564");
}
// ---- C2 狼人胜利: 存活狼数 >= 存活平民数(天使算平民, 白板不算) ----
{
  const g = await openGame({ wolf: 2, civ: 2, angel: 1, blank: 1 }, ["房主", "A", "B", "C", "D", "E"]);
  const c = g.code, civs = g.byRole("civilian");
  await endDiscussion(c, g.host);
  for (const n of aliveOf(c)) await vote(c, n, civs[0]);
  await advance(c);
  const rm = roomOf(c);
  const ps = playersOf(c);
  rec(SC, "C2 狼人胜利：存活狼数>=存活平民数(天使算平民、白板不算)", { winner: "wolf" },
    { winner: rm.winner, phase: rm.phase, aliveWolf: ps.filter(p => p.role === "wolf" && p.alive).length, aliveCA: ps.filter(p => (p.role === "civilian" || p.role === "angel") && p.alive).length, aliveBlank: ps.filter(p => p.role === "blank" && p.alive).length },
    rm.winner === "wolf", "文档§8优先级3 / werewolf-routes.js:562,566");
}
// ---- C3 无狼人 + 有天使 → 开局即终局 ----
{
  const g = await openGame({ wolf: 0, civ: 2, angel: 1, blank: 1 }, ["房主", "A", "B", "C"]);
  const rm = roomOf(g.code);
  rec(SC, "C3 无狼人+有天使 → 开局即进入终局阶段", { phase: "endgame" }, { phase: rm.phase, duration: rm.phase_duration }, rm.phase === "endgame", "文档§4.1/§10 / werewolf-routes.js:256-258");
}
// ---- C4 无狼人 + 无天使 → 开局即讨论 ----
{
  const g = await openGame({ wolf: 0, civ: 3, angel: 0, blank: 1 }, ["房主", "A", "B", "C"]);
  const rm = roomOf(g.code);
  const bl = g.byRole("blank")[0];
  const meb = (await meOf(g.code, bl)).data.me;
  rec(SC, "C4 无狼人+无天使 → 开局即进入正常讨论投票", { phase: "discussion" }, { phase: rm.phase }, rm.phase === "discussion", "文档§1.2/§4.1 / werewolf-routes.js:257");
  rec(SC, "C4b 无狼人+无天使：白板可随时主动猜词", { can_guess: true }, { can_guess: meb.can_guess }, meb.can_guess === true, "文档§7.1 / werewolf-routes.js:136-137");
}
// ---- C5 无狼人时的黑夜: 任何人杀人 → 自己死亡 ----
{
  const g = await openGame({ wolf: 0, civ: 3, angel: 0, blank: 1 }, ["房主", "A", "B", "C"]);
  const c = g.code;
  await endDiscussion(c, g.host); await advance(c); await advance(c); // → night
  const victim = aliveOf(c)[0], actor = aliveOf(c)[1];
  await kill(c, actor, victim);
  await advance(c);
  const ps = playersOf(c);
  rec(SC, "C5 无狼人时黑夜：任何人尝试杀人 → 自己死亡(目标不死)", { actorDead: actor, victimAlive: victim },
    { dead: ps.filter(p => !p.alive).map(p => p.name) },
    ps.find(p => p.name === actor).alive === 0 && ps.find(p => p.name === victim).alive === 1, "文档§5.3 / werewolf-routes.js:544-545");
}
// ---- C6 无天使 + 狼人全死 → 文档§10 应回归讨论投票 ----
{
  const g = await openGame({ wolf: 1, civ: 2, angel: 0, blank: 1 }, ["房主", "A", "B", "C"]);
  const c = g.code, w = g.byRole("wolf")[0];
  await endDiscussion(c, g.host);
  for (const n of aliveOf(c)) await vote(c, n, w);
  await advance(c);
  const rm = roomOf(c);
  rec(SC, "C6 无天使+狼人全死 → 文档§10: 无终局，回归正常讨论+投票(白板仍可猜词/等3人)",
    { phase: "discussion", winner: null, note: "文档§10 第一行" },
    { phase: rm.phase, winner: rm.winner }, rm.phase === "discussion" && rm.winner == null, "文档§10 / werewolf-routes.js:567-571 (直接判 civilian 胜)");
}
// ---- C7 天使在狼人全死前死亡 → 同 C6 ----
{
  const g = await openGame({ wolf: 1, civ: 2, angel: 1, blank: 1 }, N5);
  const c = g.code, w = g.byRole("wolf")[0], angel = g.byRole("angel")[0];
  await endDiscussion(c, g.host); await advance(c); await advance(c); // → night
  await kill(c, w, angel);   // 天使首夜阵亡
  await advance(c);          // → discussion
  await endDiscussion(c, g.host); await advance(c); // voting
  for (const n of aliveOf(c)) await vote(c, n, w);
  await advance(c);
  const rm = roomOf(c);
  rec(SC, "C7 天使在狼人全死前已死亡 → 文档§10 同「无天使+狼人全死」处理",
    { phase: "discussion", winner: null },
    { phase: rm.phase, winner: rm.winner }, rm.phase === "discussion" && rm.winner == null, "文档§10 / werewolf-routes.js:568");
}
// ---- C8 终局: 天使每夜必须杀人(不可跳过) ----
{
  const g = await openGame({ wolf: 1, civ: 2, angel: 1, blank: 1 }, N5);
  const c = g.code, w = g.byRole("wolf")[0];
  await endDiscussion(c, g.host);
  for (const n of aliveOf(c)) await vote(c, n, w);
  await advance(c);                       // → endgame
  const seq = [];
  for (let i = 0; i < 4; i++) { await advance(c); const rm = roomOf(c); seq.push({ phase: rm.phase, round: rm.round_num, winner: rm.winner, alive: aliveOf(c).length }); }
  rec(SC, "C8 终局阶段天使每夜必须杀人(不可跳过)：跳过应被拦截或判负", "拒绝跳过/有终局保障(不进入死循环)",
    seq, !seq.every(s => s.phase === "endgame" && s.winner == null), "文档§9.2 / werewolf-routes.js:528-551 无强制与兜底 → 可无限循环");
}
// ---- C9 终局: 天使杀非白板 → 目标死亡; 存活降至3含白板 → 白板胜 ----
{
  const g = await openGame({ wolf: 1, civ: 2, angel: 1, blank: 1 }, N5);
  const c = g.code, w = g.byRole("wolf")[0], civs = g.byRole("civilian"), angel = g.byRole("angel")[0];
  await endDiscussion(c, g.host);
  for (const n of aliveOf(c)) await vote(c, n, w);
  await advance(c);                       // → endgame
  await kill(c, angel, civs[0]);
  await advance(c);
  const rm = roomOf(c);
  rec(SC, "C9 终局天使杀非白板 → 目标死亡；存活降至3(含白板) → 白板获胜", { winner: "blank" },
    { winner: rm.winner, alive: aliveOf(c) }, rm.winner === "blank", "文档§9.3/§9.4 / werewolf-routes.js:543,564");
}
// ---- C10 终局: 取消讨论和投票 ----
{
  const g = await openGame({ wolf: 1, civ: 2, angel: 1, blank: 1 }, N5);
  const c = g.code, w = g.byRole("wolf")[0], angel = g.byRole("angel")[0];
  await endDiscussion(c, g.host);
  for (const n of aliveOf(c)) await vote(c, n, w);
  await advance(c);                       // → endgame
  const r = await endDiscussion(c, g.host);
  const r2 = await vote(c, angel, g.byRole("civilian")[0]);
  await kill(c, angel, g.byRole("civilian")[1]);
  await advance(c);
  const rm = roomOf(c);
  rec(SC, "C10 终局阶段取消讨论和投票，仅保留黑夜", { endDiscussion: 400, vote: 400, next: "endgame" },
    { endDiscussion: r.status, vote: r2.status, nextPhase: rm.phase },
    r.status === 400 && r2.status === 400 && (rm.phase === "endgame" || rm.phase === "finished" || rm.phase === "blank_guess"), "文档§9.2");
}
// ---- C11 狼人死亡应显示「狼人死亡」(游戏中, 未结束) ----
{
  const g = await openGame({ wolf: 2, civ: 4, angel: 1, blank: 1 }, ["房主", "A", "B", "C", "D", "E", "F", "G"]);
  const c = g.code, w = g.byRole("wolf")[0];
  await endDiscussion(c, g.host); await advance(c); await advance(c); // → night
  await kill(c, w, w);                    // 狼人自选自己
  await advance(c);                       // 结算 → discussion
  const pub = (await pubOf(c)).data;
  const p = pub.players.find(x => x.name === w);
  rec(SC, "C11 狼人死亡时对外显示「狼人死亡」", { role: "wolf" }, { alive: p.alive, role: p.role }, p.alive === false && p.role === "wolf", "文档§6 / werewolf-routes.js:73");
}
// ---- C18 极小局: 2人(1民1白板) ----
{
  const g = await openGame({ wolf: 0, civ: 1, angel: 0, blank: 1 }, ["房主", "A"]);
  const rm = roomOf(g.code);
  rec(SC, "C18 极小局(2人:1平民+1白板)能否正常开局流转", "规则未定义(文档最低3人场景)",
    { started: g.startedRes.status, phase: rm.phase, alive: aliveOf(g.code).length }, null, "文档§11最低为5人/纯平民5人");
}
// ---- C19 3人局 ----
{
  const g = await openGame({ wolf: 0, civ: 2, angel: 0, blank: 1 }, ["房主", "A", "B"]);
  const rm = roomOf(g.code);
  rec(SC, "C19 3人局(2民+1白板)：文档§8优先级1「存活3人(含白板)→白板直接获胜」是否开局即生效", "规则未定义是否开局即判白板胜",
    { phase: rm.phase, winner: rm.winner, alive: aliveOf(g.code).length }, null, "文档§8优先级1 / werewolf-routes.js:564 仅在结算后调用 checkWinCondition");
}
// ---- C12 游戏中离开 ----
{
  const g = await openGame({ wolf: 1, civ: 2, angel: 1, blank: 1 }, N5);
  const r = await POST(`/api/werewolf/rooms/${g.code}/leave`, { name: N5[1] });
  rec(SC, "C12 游戏进行中无法离开房间(房主掉线/中途退出无处理)", "400 游戏进行中，无法离开",
    { status: r.status, msg: r.data?.message, playerStillIn: playersOf(g.code).length }, r.status === 400, "werewolf-routes.js:178");
}
// ---- C13/C14 加入边界 ----
{
  const g = await openGame({ wolf: 1, civ: 2, angel: 1, blank: 1 }, N5);
  const full = await POST(`/api/werewolf/rooms/${g.code}/join`, { name: "新人" });
  rec(SC, "C13 房间人数已满时不可再加入", "400 房间人数已满", { status: full.status, msg: full.data?.message }, full.status === 400, "werewolf-routes.js:162");
}
{
  const cr = await POST("/api/werewolf/rooms", { host_name: "H", wolf_count: 1, civilian_count: 2, angel_count: 1, blank_count: 1 });
  const c = cr.data.room.code;
  await POST(`/api/werewolf/rooms/${c}/join`, { name: "X" });
  const dup = await POST(`/api/werewolf/rooms/${c}/join`, { name: "X" });
  rec(SC, "C14 昵称重复不可加入", 409, { status: dup.status, msg: dup.data?.message }, dup.status === 409, "werewolf-routes.js:159");
  const noAuth = await advance(c);
  rec(SC, "C15 非房间成员可无鉴权推进阶段(advance-phase)", "规则未授权：应校验身份",
    { status: noAuth.status, note: "waiting 阶段被拒(阶段白名单)，但讨论/投票/黑夜阶段任何人可调用" }, null, "werewolf-routes.js:428-439 无鉴权");
}
// ---- C16 并发 advance-phase 竞态 ----
{
  const g = await openGame({ wolf: 2, civ: 3, angel: 1, blank: 1 }, ["房主", "A", "B", "C", "D", "E", "F"]);
  const c = g.code;
  await endDiscussion(c, g.host);                       // → voting
  const civs = g.byRole("civilian");
  for (const n of aliveOf(c)) await vote(c, n, civs[0]); // 明确票型: civs[0] 出局
  const before = roomOf(c).phase;
  const res = await Promise.all([1, 2, 3, 4, 5].map(() => advance(c)));
  const rm = roomOf(c);
  rec(SC, "C16 并发 advance-phase(多客户端同时超时)应只推进一个阶段", { from: "voting", to: "单一阶段" },
    { from: before, to: rm.phase, allStatus: res.map(r => r.status), aliveAfter: aliveOf(c).length, round: rm.round_num, note: "5 次并发: 1 次生效, 4 次 409 (DEF-21 时间守卫)" },
    res.filter(r => r.status === 200).length === 1 && rm.phase === "night" && rm.round_num === 1, "DEF-21 时间守卫 werewolf-routes.js:439-441; 真实并发实测 1x200+4x409");
}
// ---- C17 房主掉线(不调用leave) → 房间仍可自动推进 ----
{
  const g = await openGame({ wolf: 1, civ: 2, angel: 1, blank: 1 }, N5);
  const rm1 = roomOf(g.code);
  await advance(g.code);                                 // 模拟超时自动推进
  const rm2 = roomOf(g.code);
  rec(SC, "C17 房主掉线(未离开)时，讨论超时仍可自动进入投票", { from: "discussion", to: "voting" },
    { from: rm1.phase, to: rm2.phase }, rm2.phase === "voting", "文档§4 3分钟倒计时 / web/werewolf.js:124");
}

console.log(JSON.stringify(dump(), null, 1));
finish();
process.exit(0);
