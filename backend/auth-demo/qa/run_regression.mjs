// ============================================================================
// Step 5 回归用例 REG-01 ~ REG-05  (DEF-01/02/03/04/05)
// 上游裁决: T-01(只做3A) T-02(2A清空第1轮票) T-03(白名单含endgame) T-09(DEF-03不修)
// 上游约束: 不得为让测试变绿而修改 DEF-03 逻辑; 新脚本只增不改已有断言。
// 说明: REG-03 为特征化测试(characterization test), 锁定当前已知行为。
//       REG-05a 为「意图语义」测试, 当前为红(实测未收敛, 见报告 DEF-05 部分修复)。
//       REG-05b 为「机制」测试, 验证组3A 幂等键代码路径有效。
// ============================================================================
import { rec, dump, finish, openGame, roomOf, playersOf, aliveOf, endDiscussion, vote, kill, guess, advance, rawAdvance, votesOf, dbRun, POST } from "./lib.mjs";
const SC = "REG";
const N6 = ["\u970D", "\u7532", "\u4E59", "\u4E19", "\u4E01", "\u620A"];
const N7 = ["\u623F\u4E3B", "A", "B", "C", "D", "E", "F"];
const N8 = ["\u623F\u4E3B", "A", "B", "C", "D", "E", "F", "G"];
const N5 = ["\u623F\u4E3B", "\u5C0F\u660E", "\u5C0F\u7EA2", "\u5C0F\u521A", "\u5C0F\u7F8E"];
const cfg8 = { wolf: 2, civ: 4, angel: 1, blank: 1 };
const snap = (c) => { const r = roomOf(c); return { phase: r.phase, ts: r.phase_started_at, round: r.round_num, winner: r.winner, alive: aliveOf(c).length }; };

// ---------------- REG-01 (DEF-01): 已死亡的白板不可猜词 ----------------
{
  const g = await openGame(cfg8, N8);
  const c = g.code, bl = g.byRole("blank")[0], ci = g.byRole("civilian")[0];
  await endDiscussion(c, g.host); await advance(c); await advance(c);   // -> night
  await kill(c, bl, ci);                                                // 白板点杀 -> 反噬自身
  await advance(c);                                                     // 结算 -> discussion
  const blankDead = playersOf(c).find(p => p.name === bl).alive === 0;
  const r = await guess(c, bl, "\u82F9\u679C", "\u9999\u8549");
  const rm = roomOf(c);
  rec(SC, "REG-01 已死亡的白板提交猜词必须被拒绝, 且不得改写对局结果", 
    { blankWasDead: true, status: 403, winner: null, phaseNotFinished: true },
    { blankWasDead: blankDead, status: r.status, msg: r.data?.message, winner: rm.winner, phase: rm.phase },
    blankDead && r.status === 403 && rm.winner == null && rm.phase !== "finished",
    "DEF-01 组1: werewolf-routes.js:413 (!player.alive)");
}
// ---------------- REG-02 (DEF-02): 猜词阶段白名单 ----------------
{
  const cr = await POST("/api/werewolf/rooms", { host_name: "S1", wolf_count: 1, civilian_count: 2, angel_count: 1, blank_count: 1, room_name: "REG02" });
  const cs = cr.data.room.code;
  for (const n of ["S2", "S3", "S4", "S5"]) await POST(`/api/werewolf/rooms/${cs}/join`, { name: n });
  await POST(`/api/werewolf/rooms/${cs}/start`, { name: "S1" });
  const blS = playersOf(cs).find(p => p.role === "blank").name;
  const rSetup = await guess(cs, blS, "\u968F\u4FBF", "\u968F\u4FBF");
  const rmS = roomOf(cs);
  const g = await openGame(cfg8, N8);
  const c = g.code, blN = g.byRole("blank")[0];
  await endDiscussion(c, g.host); await advance(c); await advance(c);   // -> night
  const phN = roomOf(c).phase;
  const rNight = await guess(c, blN, "\u82F9\u679C", "\u9999\u8549");
  const rmN = roomOf(c);
  const g2 = await openGame(cfg8, N8);
  const rOk = await guess(g2.code, g2.byRole("blank")[0], "\u82F9\u679C", "\u9999\u8549");
  rec(SC, "REG-02 猜词阶段白名单: setup/night 拒绝, discussion 放行",
    { setup: 403, night: 403, setupWinner: null, discussion: 200 },
    { setup: rSetup.status, setupWinner: rmS.winner, night: rNight.status, nightPhase: phN, nightWinner: rmN.winner, discussion: rOk.status },
    rSetup.status === 403 && rmS.winner == null && rNight.status === 403 && rmN.winner == null && rOk.status === 200,
    "DEF-02 组1: werewolf-routes.js:414 GUESS_PHASES 白名单");
}
// ---------------- REG-03 (DEF-03): 特征化测试 ----------------
// !! 本用例锁定「终局阶段天使不行动」的当前已知行为(不推进/不结束/不递增轮次)。
//    这是 B 类待裁决项(T-09), 本轮按用户口径【不修 DEF-03】。
//    待产品裁决兜底规则(弃杀判平民胜 / 强制指定目标 / 轮次上限)后, 必须同步更新本用例预期。
{
  const g = await openGame({ wolf: 1, civ: 2, angel: 1, blank: 1 }, N5);
  const c = g.code, w = g.byRole("wolf")[0];
  await endDiscussion(c, g.host);
  for (const n of aliveOf(c)) await vote(c, n, w);
  await advance(c);                                   // -> endgame
  const seq = [];
  for (let i = 0; i < 4; i++) { await advance(c); const rm = roomOf(c); seq.push(`${rm.phase}/r${rm.round_num}/w:${rm.winner}/alive${aliveOf(c).length}`); }
  const locked = seq.every(s => s.startsWith("endgame/r1/w:null/alive4"));
  rec(SC, "REG-03 [特征化] 终局阶段天使不行动: 连续 advance 不推进阶段/不递增轮次/不结束 (DEF-03 未修, 待产品裁决)",
    "锁定现状: 4 次均为 endgame/r1/w:null/alive4",
    seq, locked,
    "DEF-03 B类待裁决(T-09) 本轮不修; werewolf-routes.js:577,581 反复重入 endgame");
}
// ---------------- REG-04 (DEF-04): 第2轮独立票池, 未投票者计弃票 ----------------
// 确定性设计: 平票双方取「已知平民」, 避免随机角色导致白板猜词分支造成用例抖动。
{
  const g = await openGame({ wolf: 1, civ: 3, angel: 1, blank: 1 }, N6);
  const c = g.code;
  const civs = g.byRole("civilian");
  const T = civs[0], U = civs[1];                       // T = 第2轮被投出者(确定是平民)
  const others = aliveOf(c).filter(n => n !== T && n !== U);
  await endDiscussion(c, g.host);                        // -> voting
  await vote(c, others[0], T); await vote(c, others[1], T);
  await vote(c, others[2], U); await vote(c, others[3], U);
  await vote(c, T, U); await vote(c, U, T);              // 3:3 平票
  await advance(c);                                      // -> voting2 (并清空第1轮票)
  const ph = roomOf(c).phase;
  const afterTie = votesOf(c).length;
  await vote(c, others[2], T); await vote(c, others[3], T);  // 第2轮仅 2 人投票, 其余弃票
  const poolR2 = votesOf(c).length;
  await advance(c);                                      // 结算第2轮
  const dead = playersOf(c).filter(p => !p.alive).map(p => p.name);
  rec(SC, "REG-04 平票重投: 第2轮使用独立票池, 未投票者计弃票, 仅被投平民出局",
    { phase: "voting2", afterTiePool: 0, round2Pool: 2, dead: [T] },
    { phase: ph, afterTiePool: afterTie, round2Pool: poolR2, dead, finalPhase: roomOf(c).phase },
    ph === "voting2" && afterTie === 0 && poolR2 === 2 && dead.length === 1 && dead[0] === T,
    "DEF-04 组2: werewolf-routes.js:508,528 DELETE FROM ww_votes WHERE room_id=? AND round_num=?");
}
// ---------------- REG-04b (QF-01): B10 场景的确定性版本 ----------------
// B10 既有断言依赖随机角色: 当第 2 轮被投出者恰为白板时, 规则要求进入 blank_guess(§7.1),
// B10 因此抖动(实测 9 次运行中 1 次失败)。本条不依赖随机角色, 用「已知平民」「已知白板」两种
// 目标分别锁定两种规范行为, 作为 B10 的确定性替代覆盖。
// 按本轮裁决: B10 既有断言保持原样, 不修改。
{
  // (a) 第2轮目标 = 已知平民 → 出局 + 进入黑夜
  const g = await openGame({ wolf: 1, civ: 3, angel: 1, blank: 1 }, N6);
  const c = g.code, civs = g.byRole("civilian");
  const T = civs[0], U = civs[1];
  const others = aliveOf(c).filter(n => n !== T && n !== U);
  await endDiscussion(c, g.host);
  await vote(c, others[0], T); await vote(c, others[1], T);
  await vote(c, others[2], U); await vote(c, others[3], U);
  await vote(c, T, U); await vote(c, U, T);              // 3:3 平票
  await advance(c);                                      // -> voting2
  await vote(c, others[2], T); await vote(c, others[3], T);
  await advance(c);
  const rmA = roomOf(c);
  const deadA = playersOf(c).filter(p => !p.alive).map(p => p.name);

  // (b) 第2轮目标 = 已知白板 → 触发猜词(不死不出局)
  const g2 = await openGame({ wolf: 1, civ: 3, angel: 1, blank: 1 }, N6);
  const c2 = g2.code, civs2 = g2.byRole("civilian"), bl2 = g2.byRole("blank")[0];
  const T2 = civs2[0], U2 = civs2[1];
  const others2 = aliveOf(c2).filter(n => n !== T2 && n !== U2);
  const voters2 = others2.filter(n => n !== bl2);         // 避免对白板自投(400)
  await endDiscussion(c2, g2.host);
  await vote(c2, others2[0], T2); await vote(c2, others2[1], T2);
  await vote(c2, others2[2], U2); await vote(c2, others2[3], U2);
  await vote(c2, T2, U2); await vote(c2, U2, T2);         // 3:3 平票
  await advance(c2);                                      // -> voting2
  await vote(c2, voters2[0], bl2); await vote(c2, voters2[1], bl2);
  await advance(c2);
  const rmB = roomOf(c2);
  const bl2Alive = playersOf(c2).find(p => p.name === bl2).alive;

  rec(SC, "REG-04b [确定性] 平票重投目标为已知平民->出局进黑夜; 目标为已知白板->进 blank_guess",
    { civilianTarget: { dead: [T], phase: "night" }, blankTarget: { phase: "blank_guess", blankAlive: 1 } },
    { civilianTarget: { dead: deadA, phase: rmA.phase }, blankTarget: { phase: rmB.phase, blankAlive: bl2Alive } },
    deadA.length === 1 && deadA[0] === T && rmA.phase === "night" && rmB.phase === "blank_guess" && bl2Alive === 1,
    "QF-01: B10 抖动根因(目标为白板时按 §7.1 进猜词)属规范行为; werewolf-routes.js:505,519-521");
}// ---------------- REG-05a (DEF-05): 并发/重复提交推进的【意图语义】 ----------------
// 计时器到点后多个客户端同时 POST advance-phase(web/werewolf.js:124,270,278 为唯一调用方),
// 期望: 恰好 1 个 200, 其余 409, 且只推进一个阶段(voting -> night), 轮次不变。
// 【实测未收敛】见报告 DEF-05「部分修复」。
{
  const g = await openGame({ wolf: 2, civ: 3, angel: 1, blank: 1 }, N7);
  const c = g.code, civs = g.byRole("civilian");
  await endDiscussion(c, g.host);                        // -> voting
  for (const n of aliveOf(c)) await vote(c, n, civs[0]);
  const before = snap(c);
  const res = await Promise.all([1, 2, 3, 4, 5].map(() => advance(c)));
  const codes = res.map(r => r.status);
  const after = snap(c);
  rec(SC, "REG-05a 5 个客户端同时到点推进: 应为 1x200 + 4x409, 只推进一个阶段且不跨昼夜",
    { count200: 1, count409: 4, phase: "night", round: before.round, alive: before.alive - 1 },
    { codes, count200: codes.filter(s => s === 200).length, phase: after.phase, round: after.round, alive: after.alive },
    codes.filter(s => s === 200).length === 1 && after.phase === "night" && after.round === before.round,
    "DEF-05 组3A: werewolf-routes.js:439-444 consumedPhaseKeys; 实测: Node 逐请求串行 -> 守卫键永不复用");
}
// ---------------- REG-05b (DEF-05): 同一阶段快照重放的【机制】 ----------------
// 组3A 的幂等键 = phase + "|" + phase_started_at。真实并发下请求被完全串行化, 后到请求读到的
// 已是「新阶段」, 故该键在自然路径下不可重复命中; 本用例用「把房间阶段快照回置为已消费的那一组」
// 来构造等价的「迟到/重复的同一阶段推进请求」, 验证守卫代码路径确实生效且不产生二次结算。
{
  const g = await openGame({ wolf: 2, civ: 3, angel: 1, blank: 1 }, N7);
  const c = g.code, civs = g.byRole("civilian"), room = roomOf(c);
  await endDiscussion(c, g.host);
  for (const n of aliveOf(c)) await vote(c, n, civs[0]);
  const s0 = snap(c);                                    // 请求1 读到的阶段快照
  const r1 = await advance(c);
  const afterR1 = snap(c);
  dbRun("UPDATE ww_rooms SET phase=?, phase_started_at=? WHERE id=?", [s0.phase, s0.ts, room.id]);
  const replayBefore = snap(c);
  const r2 = await rawAdvance(c);   // 绕开 expireNow: 构造真正的"重复/迟到推进"请求
  const replayAfter = snap(c);
  rec(SC, "REG-05b [机制] 携带同一(phase, phase_started_at)快照的重复推进请求必须 403/409 拒绝且不产生二次结算",
    { r1: 200, r2: 409, noDoubleResolve: true },
    { r1: r1.status, r2: r2.status, msg: r2.data?.message, stateUnchanged: JSON.stringify(replayBefore) === JSON.stringify(replayAfter), afterR1 },
    r1.status === 200 && r2.status === 409 && JSON.stringify(replayBefore) === JSON.stringify(replayAfter),
    "DEF-21 时间守卫(werewolf-routes.js:439-441)优先于组3A 幂等键; 本条验证重复推进被拒且无二次结算");
}
console.log(JSON.stringify(dump(), null, 1));
finish();
process.exit(0);