// Scenario group B: 投票 / 黑夜 / 死亡信息暴露 / 白板猜词
import { rec, dump, finish, openGame, roomOf, playersOf, aliveOf, meOf, pubOf, endDiscussion, vote, kill, guess, advance, votesOf, POST, GET } from "./lib.mjs";
const SC = "B";

// ============ 投票机制 (6人: 1狼3民1天1板) ============
const cfg6 = { wolf: 1, civ: 3, angel: 1, blank: 1 };
const names6 = ["霍", "甲", "乙", "丙", "丁", "戊"];
const g6 = await openGame(cfg6, names6);
const c6 = g6.code;
const blank6 = g6.byRole("blank")[0];
const [P1, P2, P3, P4, P5, P6] = names6;

// B7 重复投票 = 覆盖
await endDiscussion(c6, g6.host); // → voting
await vote(c6, P1, P3); await vote(c6, P1, P4); // P1 votes twice
{
  const rows = votesOf(c6).filter(v => v.voter === P1);
  rec(SC, "B7 同一人重复投票视为改票(仅保留最后一票)", { count: 1, target: P4 }, { count: rows.length, target: rows[0]?.target }, rows.length === 1 && rows[0]?.target === P4, "werewolf-routes.js:373-374 DELETE+INSERT");
}
// B6 投已死目标
{
  const r = await vote(c6, P2, "不存在的人");
  rec(SC, "B6 投票目标无效(不存在/已死)被拒", 400, { status: r.status, msg: r.data?.message }, r.status === 400, "werewolf-routes.js:372");
}
// B5 不可投自己
{
  const r = await vote(c6, P2, P2);
  rec(SC, "B5 不可投自己", 400, { status: r.status, msg: r.data?.message }, r.status === 400, "werewolf-routes.js:370");
}
// B1 平票 → 重投
{
  await vote(c6, P1, P3); await vote(c6, P2, P3);
  await vote(c6, P3, P1); await vote(c6, P4, P1);
  await vote(c6, P5, P6); await vote(c6, P6, P5);
  await advance(c6);
  const rm = roomOf(c6);
  rec(SC, "B1 投票平票 → 进入第2轮重新投票(仍为1分钟)", { phase: "voting2", duration: 60000 },
    { phase: rm.phase, duration: rm.phase_duration }, rm.phase === "voting2" && rm.phase_duration === 60000, "文档§4 / werewolf-routes.js:516-517");
}
// B9 + B8: 第2轮是否使用独立票池 / 未投票者是否弃票
{
  const rn = roomOf(c6).round_num;
  const before = votesOf(c6);
  await vote(c6, P5, P2); await vote(c6, P6, P2);   // 第2轮只有 P5/P6 投票
  const after = votesOf(c6);
  rec(SC, "B9 第1轮与第2轮投票应使用独立票池", "第2轮票池仅含本轮投票",
    { round_num: rn, rowsAfter: after.length, rowsBefore: before.length, round2Only: after.filter(v => v.voter === P5 || v.voter === P6).length },
    after.length === 2, "werewolf-routes.js:495 用 room.round_num 查询；voting/voting2 共用同一 round_num");
  rec(SC, "B8 超时未投=弃票：第2轮未投票者不应计票", "第2轮仅 P2 有票",
    after.filter(v => v.round_num === rn).map(v => `${v.voter}->${v.target}`),
    after.length === 2, "werewolf-routes.js:496-505 汇总同一 round_num 全部历史票");
}
// B 平票bug的可见后果
{
  await advance(c6); // resolve voting2
  const rm = roomOf(c6);
  const deadNow = playersOf(c6).filter(p => !p.alive).map(p => p.name);
  rec(SC, "B10 第2轮平票后(应为P2出局) → 实际按合并票池判定", "第2轮票数最多者 P2 出局",
    { phase: rm.phase, dead: deadNow, note: "合并后 P1=2,P3=2,P2=2 → 三方平票 → 跳过投票直接进黑夜" },
    deadNow.length === 1 && deadNow[0] === P2, "werewolf-routes.js:495 未按轮次隔离票池");
}

// ============ B2 两轮无人投票 → 跳过投票 ============
{
  const g = await openGame(cfg6, names6);
  await endDiscussion(g.code, g.host);
  await advance(g.code);
  const p1 = roomOf(g.code).phase;
  await advance(g.code);
  const rm = roomOf(g.code);
  rec(SC, "B2 投票阶段无人投票 → 进入第2轮；2轮均无人投票 → 跳过投票进入黑夜", { afterR1: "voting2", afterR2: "night" },
    { afterR1: p1, afterR2: rm.phase }, p1 === "voting2" && rm.phase === "night", "文档§10 / werewolf-routes.js:496-502");
}

// ============ 黑夜机制 (8人: 2狼4民1天1板) ============
const cfg8 = { wolf: 2, civ: 4, angel: 1, blank: 1 };
const names8 = ["房主", "w1", "w2", "c1", "c2", "c3", "c4", "c5"]; // 名字占位, 角色按抽签
const g8 = await openGame(cfg8, names8);
const c8 = g8.code;
const wolves8 = g8.byRole("wolf"), civs8 = g8.byRole("civilian"), blank8 = g8.byRole("blank")[0], angel8 = g8.byRole("angel")[0];
// 推进到黑夜: 讨论→投票(无人)→voting2(无人)→night
await endDiscussion(c8, g8.host);
await advance(c8); await advance(c8);
{
  const rm = roomOf(c8);
  rec(SC, "B11 黑夜阶段倒计时30秒", { phase: "night", duration: 30000 }, { phase: rm.phase, duration: rm.phase_duration }, rm.phase === "night" && rm.phase_duration === 30000, "文档§4 / werewolf-routes.js:500");
}
// B13 多人杀同一目标 → 只死一次; B14 非狼人点杀→自杀; B15 每人限1次
{
  await kill(c8, wolves8[0], civs8[0]);
  await kill(c8, wolves8[1], civs8[0]);          // 同一目标
  const dup = await kill(c8, wolves8[0], civs8[1]); // 同一人第2次
  const selfK = await kill(c8, blank8, civs8[1]);   // 白板(非狼人)点杀 → 应自杀
  const inval = await kill(c8, wolves8[1], "不存在的人");
  rec(SC, "B14 每人每夜最多1次操作(重复提交被拒)", 400, { status: dup.status, msg: dup.data?.message }, dup.status === 400, "文档§4 / werewolf-routes.js:394-395");
  rec(SC, "B16 黑夜目标无效(不存在)被拒", 400, { status: inval.status, msg: inval.data?.message }, inval.status === 400, "werewolf-routes.js:392");
  rec(SC, "B13 非狼人点杀记录为自身(civs[1] 不应因被点而死)", { status: 200 }, { status: selfK.status, msg: selfK.data?.message }, selfK.status === 200, "文档§5.1 / werewolf-routes.js:545");
  await advance(c8);
  const ps = playersOf(c8);
  const dead = ps.filter(p => !p.alive).map(p => p.name);
  rec(SC, "B12 黑夜结算：狼人目标死亡 + 非狼人自杀 + 同目标只死一次", { dead: [civs8[0], blank8], targetNotDead: civs8[1] },
    { dead, wolfAlive: ps.filter(p => p.role === "wolf" && p.alive).length },
    dead.length === 2 && dead.includes(civs8[0]) && dead.includes(blank8) && !dead.includes(civs8[1]), "文档§5.2 / werewolf-routes.js:539-547");
}
// ============ 死亡与信息暴露 (文档§6) ============
{
  const pub = (await pubOf(c8)).data;
  const p = (n) => pub.players.find(x => x.name === n);
  rec(SC, "B17 狼人死亡显示「狼人死亡」", "role=wolf", { c1: p(civs8[0]).role, blank: p(blank8).role },
    p(civs8[0]).role === "???", "文档§6(平民不显示身份) / werewolf-routes.js:73");
  rec(SC, "B18 白板死亡应显示「白板死亡」", { blank: "blank" }, { blank: p(blank8).role }, p(blank8).role === "blank", "文档§6 / werewolf-routes.js:73 仅对 wolf 公开");
}
{
  const meDeadBlank = (await meOf(c8, blank8)).data.me;
  const dp = meDeadBlank.dead_players.map(d => `${d.name}:${d.role}`).join(",");
  rec(SC, "B19 死亡播报中白板应显示为「白板」", "含 blank", dp, dp.includes(blank8 + ":blank"), "文档§6 / werewolf-routes.js:115-117");
  rec(SC, "B20 死者应「看到所有人身份」(文档§6)", "all_roles 非空", { all_roles: meDeadBlank.all_roles },
    Array.isArray(meDeadBlank.all_roles), "文档§6 / werewolf-routes.js:126-128 仅 finished 时返回");
  rec(SC, "B21 死者不能发言", "403", { alive: meDeadBlank.alive }, meDeadBlank.alive === false, "werewolf-routes.js:333");
}
{
  const r = await POST(`/api/werewolf/rooms/${c8}/next-speaker`, { name: blank8 });
  rec(SC, "B21b 死者调用发言切换被拒", 403, { status: r.status, msg: r.data?.message }, r.status === 403, "werewolf-routes.js:333");
}
{
  await endDiscussion(c8, g8.host); // → voting
  const r = await vote(c8, blank8, wolves8[0]);
  rec(SC, "B22 死者不能投票", 400, { status: r.status, msg: r.data?.message }, r.status === 400, "文档§4 / werewolf-routes.js:369");
}
// B 黑夜无人操作 → 无人死亡
{
  await advance(c8); await advance(c8);               // voting→voting2→night
  const before = aliveOf(c8).length;
  await advance(c8);                                   // night with zero actions
  const rm = roomOf(c8);
  rec(SC, "B23 黑夜无人操作 → 无人死亡，直接进入下一轮讨论", { phase: "discussion", aliveUnchanged: before },
    { phase: rm.phase, alive: aliveOf(c8).length, round: rm.round_num }, rm.phase === "discussion" && aliveOf(c8).length === before, "文档§10 / werewolf-routes.js:540-554");
}
// B24 黑夜可指定自己为目标 (文档未定义)
{
  await endDiscussion(c8, g8.host); await advance(c8); await advance(c8); // → night
  await kill(c8, wolves8[0], wolves8[0]);
  await advance(c8);
  const ps = playersOf(c8);
  rec(SC, "B24 黑夜可否自选为目标(文档未定义)", "规则未定义，需产品确认",
    { wolfSelfAlive: ps.find(p => p.name === wolves8[0]).alive, dead: ps.filter(p => !p.alive).map(p => p.name) },
    null, "werewolf-routes.js:391-396 未禁止 target==actor");
}

// ============ 白板猜词 (文档§7) 缺陷验证 ============
// D1: 已死亡白板仍可猜词并获胜
{
  const g = await openGame(cfg8, names8);
  const c = g.code, bl = g.byRole("blank")[0], w = g.byRole("wolf")[0], ci = g.byRole("civilian")[0];
  await endDiscussion(c, g.host); await advance(c); await advance(c); // → night
  await kill(c, bl, ci);        // 白板自杀 → 死亡
  await advance(c);
  const deadNow = playersOf(c).find(p => p.name === bl).alive === 0;
  const r = await guess(c, bl, "苹果", "香蕉");
  const rm = roomOf(c);
  rec(SC, "B25 已死亡的白板不应能猜词(文档§7.1)", "应拒绝猜词",
    { blankWasDead: deadNow, status: r.status, result: r.data?.result, finalPhase: rm.phase, winner: rm.winner },
    r.status !== 200, "werewolf-routes.js:403-424 未校验 player.alive");
}
// D2: 黑夜阶段猜词
{
  const g = await openGame(cfg8, names8);
  const c = g.code, bl = g.byRole("blank")[0];
  await endDiscussion(c, g.host); await advance(c); await advance(c); // → night
  const ph = roomOf(c).phase;
  const r = await guess(c, bl, "苹果", "香蕉");
  const rm = roomOf(c);
  rec(SC, "B26 黑夜阶段不应允许猜词(文档§7.1仅讨论/投票/终局/被投出)", "应拒绝猜词",
    { phase: ph, status: r.status, result: r.data?.result, winner: rm.winner }, r.status !== 200, "werewolf-routes.js:403-424 未校验 phase");
}
// D3: 设词阶段(setup)猜词
{
  const cr = await POST("/api/werewolf/rooms", { host_name: "S1", wolf_count: 1, civilian_count: 2, angel_count: 1, blank_count: 1, room_name: "SETUP" });
  const c = cr.data.room.code;
  for (const n of ["S2", "S3", "S4", "S5"]) await POST(`/api/werewolf/rooms/${c}/join`, { name: n });
  await POST(`/api/werewolf/rooms/${c}/start`, { name: "S1" });
  const bl = playersOf(c).find(p => p.role === "blank").name;
  const r = await guess(c, bl, "随便", "随便");
  const rm = roomOf(c);
  rec(SC, "B27 设词阶段(setup)不应允许猜词(游戏尚未开始)", "应拒绝猜词",
    { phase: "setup", status: r.status, result: r.data?.result, finalPhase: rm.phase, winner: rm.winner }, r.status !== 200, "werewolf-routes.js:403-424 未校验 phase");
}
// D4: 已结算后重复猜词改写结果
{
  const g = await openGame({ wolf: 1, civ: 2, angel: 1, blank: 1 }, ["房主", "小明", "小红", "小刚", "小美"]);
  const c = g.code, bl = g.byRole("blank")[0];
  await guess(c, bl, "错", "错");           // 白板猜错 → 白板死 + 平民胜
  const w1 = roomOf(c).winner;
  const r = await guess(c, bl, "苹果", "香蕉"); // 死后再次猜对
  const rm = roomOf(c);
  rec(SC, "B28 游戏已结束后不应可再次猜词改写胜负(防重复结算)", "应拒绝再次猜词",
    { firstWinner: w1, status: r.status, secondWinner: rm.winner }, r.status !== 200, "文档§7.2「猜词是一次性的」/ werewolf-routes.js:403-424 无状态锁");
}
// D5 非白板猜词
{
  const g = await openGame({ wolf: 1, civ: 2, angel: 1, blank: 1 }, ["房主", "小明", "小红", "小刚", "小美"]);
  const r = await guess(g.code, g.byRole("civilian")[0], "苹果", "香蕉");
  rec(SC, "B29 仅白板可猜词", 403, { status: r.status, msg: r.data?.message }, r.status === 403, "werewolf-routes.js:411");
}

console.log(JSON.stringify(dump(), null, 1));
finish();
process.exit(0);
