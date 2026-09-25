// Scenario group A: 身份配置 / 知情权 / 设词 / 主流程 / 正常局完整对局
import fs from "fs";
import { rec, dump, finish, openGame, createRoom, roomOf, playersOf, aliveOf, meOf, endDiscussion, vote, kill, guess, advance, POST, DEFAULT_WORDS } from "./lib.mjs";

const SC = "A";

// ---------- A1: 文档 §1.1 白板/平民必选 (>=1) ----------
{
  const r = await createRoom({ wolf: 1, civ: 0, angel: 1, blank: 0 }, "A1host");
  const rm = r.data?.room || {};
  rec(SC, "A1 白板/平民为必选(>=1)，提交0时应被强制>=1", "civilian_count>=1 且 blank_count>=1",
    { civilian_count: rm.civilian_count, blank_count: rm.blank_count }, rm.civilian_count >= 1 && rm.blank_count >= 1, "werewolf-routes.js:45,47 Math.max(1,...)");
}
// ---------- A2: 狼人/天使可选 ----------
{
  const r = await createRoom({ wolf: 0, civ: 4, angel: 0, blank: 1 }, "A2host");
  const rm = r.data?.room || {};
  rec(SC, "A2 狼人/天使可选(可设为0)", "wolf_count=0 且 angel_count=0 创建成功",
    { ok: r.data?.ok, wolf_count: rm.wolf_count, angel_count: rm.angel_count }, r.data?.ok === true && rm.wolf_count === 0 && rm.angel_count === 0, "werewolf-routes.js:44,46");
}
// ---------- A3: 文档 §11 推荐初始配置 vs 前端预设 ----------
{
  const js = fs.readFileSync("G:/邹熙/darw/web/werewolf.js", "utf8");
  const m = js.match(/"5":\{wolf:1,civilian:2,angel:1,blank:1\}[\s\S]*?"pure":\{wolf:0,civilian:4,angel:0,blank:1\}/);
  const expected = '5人:1狼2民1天1板 | 6人:1狼3民1天1板 | 7人:2狼3民1天1板 | 8人:2狼4民1天1板 | 纯平民:0狼4民0天1板';
  rec(SC, "A3 前端预设配置与文档§11一致", expected, m ? m[0].replace(/\s+/g, "") : "(未匹配)", !!m, "web/werewolf.js:36");
}
// ---------- A4: 开局人数校验 ----------
{
  const cr = await createRoom({ wolf: 1, civ: 2, angel: 1, blank: 1 }, "A4host");
  const c = cr.data.room.code;
  await POST(`/api/werewolf/rooms/${c}/join`, { name: "P2" });
  const st = await POST(`/api/werewolf/rooms/${c}/start`, { name: "A4host" });
  rec(SC, "A4 人数不足时不可开局", "400 人数不足", { status: st.status, msg: st.data?.message }, st.status === 400, "werewolf-routes.js:211-216");
}
// ---------- 正常局: 5人 1狼2民1天1板 ----------
const cfg5 = { wolf: 1, civ: 2, angel: 1, blank: 1 };
const g = await openGame(cfg5, ["房主", "小明", "小红", "小刚", "小美"], DEFAULT_WORDS);
const code = g.code;
const wolf = g.byRole("wolf")[0], blank = g.byRole("blank")[0], angel = g.byRole("angel")[0];
const civs = g.byRole("civilian");

// A5 抽签分配身份
{
  const counts = playersOf(code).reduce((a, p) => (a[p.role] = (a[p.role] || 0) + 1, a), {});
  rec(SC, "A5 开局每人分到身份且数量与房主配置一致", { wolf: 1, civilian: 2, angel: 1, blank: 1 }, counts,
    counts.wolf === 1 && counts.civilian === 2 && counts.angel === 1 && counts.blank === 1, "werewolf-routes.js:218-228");
}
// A6 设词字段数 (文档 §3.1: 三个词)
{
  const cr = await createRoom({ wolf: 1, civ: 2, angel: 1, blank: 1 }, "A6host");
  const c6 = cr.data.room.code;
  for (const n of ["B", "C", "D"]) await POST(`/api/werewolf/rooms/${c6}/join`, { name: n });
  await POST(`/api/werewolf/rooms/${c6}/start`, { name: "A6host" });
  const an = playersOf(c6).find(p => p.role === "angel")?.name;
  const r3 = await POST(`/api/werewolf/rooms/${c6}/set-words`, { name: an, wolf_word: "苹果", civilian_word: "香蕉", blank_hint: "水果" });
  rec(SC, "A6 文档§3.1要求仅输入3个词(狼人词/平民词/白板提示词)", "3词提交应被接受",
    { status: r3.status, msg: r3.data?.message }, r3.status === 200, "werewolf-routes.js:242 要求4词; web/werewolf.html 4个输入框");
}
// A7 设词后进入讨论 3 分钟
{
  const r = roomOf(code);
  rec(SC, "A7 设词完成进入讨论阶段且倒计时3分钟", { phase: "discussion", duration: 180000 },
    { phase: r.phase, duration: r.phase_duration }, r.phase === "discussion" && r.phase_duration === 180000, "文档§4 / werewolf-routes.js:271");
}
// A8 知情权
{
  const mAngel = (await meOf(code, angel)).data.me;
  const mWolf = (await meOf(code, wolf)).data.me;
  const mCiv = (await meOf(code, civs[0])).data.me;
  const mBlank = (await meOf(code, blank)).data.me;
  rec(SC, "A8 天使必须知道自己是天使", { role_visible: true, role: "angel" }, { role_visible: mAngel.role_visible, role: mAngel.role }, mAngel.role_visible === true && mAngel.role === "angel", "werewolf-routes.js:102");
  rec(SC, "A8 狼人不知道自己是狼人", { role_visible: false, role: null }, { role_visible: mWolf.role_visible, role: mWolf.role }, mWolf.role === null && mWolf.role_visible === false, "werewolf-routes.js:102,106");
  rec(SC, "A8 平民不知道自己是平民", { role: null }, { role: mCiv.role }, mCiv.role === null, "werewolf-routes.js:102,106");
  rec(SC, "A8 白板不知道自己是白板", { role: null }, { role: mBlank.role }, mBlank.role === null, "werewolf-routes.js:102,106");
}
// A9 词
{
  const mWolf = (await meOf(code, wolf)).data.me;
  const mCiv = (await meOf(code, civs[0])).data.me;
  const mAngel = (await meOf(code, angel)).data.me;
  const mBlank = (await meOf(code, blank)).data.me;
  rec(SC, "A9 狼人看到狼人词", "苹果", mWolf.word, mWolf.word === "苹果", "werewolf-routes.js:132");
  rec(SC, "A9 平民看到平民词", "香蕉", mCiv.word, mCiv.word === "香蕉", "werewolf-routes.js:133");
  rec(SC, "A9 天使看到狼人词+平民词", "含苹果与香蕉", mAngel.word, String(mAngel.word).includes("苹果") && String(mAngel.word).includes("香蕉"), "werewolf-routes.js:131");
  rec(SC, "A9 白板只应看到1个提示词(文档§2/§3.3)", "仅1个提示词且不含真实词", mBlank.word,
    typeof mBlank.word === "string" && !mBlank.word.includes("苹果") && !mBlank.word.includes("香蕉"), "werewolf-routes.js:134 返回 平民提示+白板提示 两个");
}
// A10 重复设词
{
  const r = await POST(`/api/werewolf/rooms/${code}/set-words`, { name: wolf, ...DEFAULT_WORDS });
  rec(SC, "A10 阶段外无法重复设词", 403, { status: r.status, msg: r.data?.message }, r.status !== 200, "werewolf-routes.js:246");
}
// A12 非房主结束讨论
{
  const r = await endDiscussion(code, civs[0]);
  rec(SC, "A12 非房主不能提前结束讨论", 403, { status: r.status, msg: r.data?.message }, r.status === 403, "werewolf-routes.js:287");
}
// A13 文档: 不可延后
{
  const r = await POST(`/api/werewolf/rooms/${code}/adjust-discussion`, { name: g.host, delta: 30 });
  rec(SC, "A13 文档§4「房主可提前结束，不可延后」", "应拒绝延后(+30)", { status: r.status, msg: r.data?.message }, r.status !== 200, "werewolf-routes.js:295-321 允许+30; werewolf.html:+30秒按钮");
}
// A11 房主结束讨论
{
  const r = await endDiscussion(code, g.host);
  const rm = roomOf(code);
  rec(SC, "A11 房主可提前结束讨论 → 进入投票(1分钟)", { phase: "voting", duration: 60000 }, { status: r.status, phase: rm.phase, duration: rm.phase_duration }, rm.phase === "voting" && rm.phase_duration === 60000, "werewolf-routes.js:288");
}
// A14 投出狼人 → 终局
{
  for (const n of aliveOf(code)) await vote(code, n, wolf);
  await advance(code);
  const rm = roomOf(code);
  const wAlive = playersOf(code).filter(p => p.role === "wolf" && p.alive).length;
  rec(SC, "A14 票数最多者出局；狼人全灭+天使存活 → 自动进入终局", { phase: "endgame", wolfAlive: 0 },
    { phase: rm.phase, wolfAlive: wAlive, winner: rm.winner }, rm.phase === "endgame" && rm.winner == null, "werewolf-routes.js:512-513,567-570");
}
// A14b 终局仅天使可行动
{
  const t = aliveOf(code).find(n => n !== angel);
  const r = await kill(code, t, angel);
  rec(SC, "A14b 终局阶段关闭普通人试杀(仅天使可行动)", 403, { status: r.status, msg: r.data?.message }, r.status === 403, "werewolf-routes.js:393");
}
// A14c 天使杀白板 → 猜词
{
  const r = await kill(code, angel, blank);
  await advance(code);
  const rm = roomOf(code);
  rec(SC, "A14c 终局天使选白板 → 触发白板猜词(不直接死亡)", { phase: "blank_guess", pending: blank },
    { status: r.status, phase: rm.phase, pending: rm.pending_blank_name }, rm.phase === "blank_guess" && rm.pending_blank_name === blank, "werewolf-routes.js:529-537");
}
// A14d 猜错
{
  const r = await guess(code, blank, "错词1", "错词2");
  const rm = roomOf(code);
  rec(SC, "A14d 白板猜错 → 白板死，平民阵营获胜", { winner: "civilian", phase: "finished", result: "civilian_win" },
    { status: r.status, winner: rm.winner, phase: rm.phase, result: r.data?.result }, rm.winner === "civilian" && rm.phase === "finished", "werewolf-routes.js:420-423");
}
// A14e 结束后公开身份
{
  const m = (await meOf(code, wolf)).data.me;
  rec(SC, "A14e 游戏结束后公开所有人身份", "all_roles 长度=5", { len: m.all_roles?.length }, m.all_roles?.length === 5, "werewolf-routes.js:126-128");
}
// A15 猜对 → 白板胜
{
  const g2 = await openGame(cfg5, ["房主", "小明", "小红", "小刚", "小美"]);
  const blank2 = g2.byRole("blank")[0];
  const r = await guess(g2.code, blank2, "苹果", "香蕉");
  const rm = roomOf(g2.code);
  rec(SC, "A15 白板讨论阶段主动猜对两个词 → 白板独赢", { winner: "blank", phase: "finished" },
    { status: r.status, winner: rm.winner, phase: rm.phase, result: r.data?.result }, rm.winner === "blank" && rm.phase === "finished", "文档§7.1/§7.2, werewolf-routes.js:415-418");
}

console.log(JSON.stringify(dump(), null, 1));
finish();
process.exit(0);
