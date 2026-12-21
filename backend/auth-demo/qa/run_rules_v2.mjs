// 最终版规则 (docs/code_artifact.md) 专项验证脚本
import { rec, dump, finish, createRoom, openGame, roomOf, playersOf, meOf, endDiscussion, advance, vote, kill, guess, POST, dbRun } from "./lib.mjs";

const SC = "RULES_V2";

// 1. 身份配置校验
{
  const r1 = await createRoom({ wolf: 0, civ: 3, angel: 1, blank: 1 }, "H");
  const r2 = await createRoom({ wolf: 1, civ: 2, angel: 1, blank: 2 }, "H");
  const r3 = await createRoom({ wolf: 2, civ: 1, angel: 1, blank: 1 }, "H");
  const r4 = await createRoom({ wolf: 0, civ: 2, angel: 0, blank: 1 }, "H");
  const r5 = await createRoom({ wolf: 1, civ: 1, angel: 2, blank: 1 }, "H");
  const r6 = await createRoom({ wolf: 1, civ: 2, angel: 1, blank: 1 }, "H");
  rec(SC, "R1 身份配置合法性校验(禁无狼+有天使/白板=1/狼<民+天/人数>=4/天使0或1)",
    { badRejected: [400, 400, 400, 400, 400], goodOk: true },
    { badStatuses: [r1.status, r2.status, r3.status, r4.status, r5.status], goodOk: !!r6.data?.ok },
    [r1, r2, r3, r4, r5].every(r => r.status === 400) && !!r6.data?.ok);
}

// 2. 白板知情权 + 仅显示白板提示词 + 常规黑夜权限
{
  const g = await openGame({ wolf: 1, civ: 2, angel: 1, blank: 1 }, ["H", "A", "B", "C", "D"]);
  const bl = g.byRole("blank")[0], an = g.byRole("angel")[0], wf = g.byRole("wolf")[0], ci = g.byRole("civilian")[0];
  const meBl = (await meOf(g.code, bl)).data.me;
  const meWf = (await meOf(g.code, wf)).data.me;
  await endDiscussion(g.code, g.host);
  await advance(g.code); // voting -> voting2
  await advance(g.code); // voting2 -> night
  const nBl = (await meOf(g.code, bl)).data.me;
  const nAn = (await meOf(g.code, an)).data.me;
  const nWf = (await meOf(g.code, wf)).data.me;
  const nCi = (await meOf(g.code, ci)).data.me;
  const kBl = await kill(g.code, bl, ci);
  const kAn = await kill(g.code, an, ci);
  const kSelf = await kill(g.code, wf, wf);
  rec(SC, "R2 白板可知身份且仅见提示词; 常规黑夜白板/天使不可杀人且禁选自己",
    { blankSeesSelf: true, wolfHidden: false, canAct: { bl: false, an: false, wf: true, ci: true }, killsBlocked: [403, 403, 400] },
    { blankSeesSelf: meBl.role_visible && meBl.role === "blank", wolfHidden: meWf.role_visible, canAct: { bl: nBl.can_night_act, an: nAn.can_night_act, wf: nWf.can_night_act, ci: nCi.can_night_act }, killsBlocked: [kBl.status, kAn.status, kSelf.status] },
    meBl.role_visible && meBl.role === "blank" && !meBl.word.includes("平民提示") && !meWf.role_visible
      && !nBl.can_night_act && !nAn.can_night_act && nWf.can_night_act && nCi.can_night_act
      && kBl.status === 403 && kAn.status === 403 && kSelf.status === 400);
}

// 3. 讨论时间不可延后
{
  const g = await openGame({ wolf: 1, civ: 2, angel: 1, blank: 1 }, ["H", "A", "B", "C", "D"]);
  const add = await POST(`/api/werewolf/rooms/${g.code}/adjust-discussion`, { name: g.host, delta: 30 });
  const sub = await POST(`/api/werewolf/rooms/${g.code}/adjust-discussion`, { name: g.host, delta: -30 });
  rec(SC, "R3 讨论时间不可延后(+30拒绝, -30允许)",
    { addStatus: 400, subStatus: 200 },
    { addStatus: add.status, subStatus: sub.status },
    add.status === 400 && sub.status === 200);
}

// 4. 猜词不区分顺序 + 忽略空格与繁简 + 猜错后狼人仍在则游戏继续
{
  const g = await openGame({ wolf: 1, civ: 3, angel: 1, blank: 1 }, ["H", "A", "B", "C", "D", "E"], { wolf_word: "苹果", civilian_word: "香蕉", blank_hint: "水果" });
  const bl = g.byRole("blank")[0];
  const swapped = await guess(g.code, bl, " 香 蕉 ", "蘋 果");
  rec(SC, "R4a 猜词不区分狼/民顺序且忽略空格与繁简",
    { correct: true, winner: "blank" },
    { correct: swapped.data?.correct, winner: swapped.data?.winner },
    swapped.data?.correct === true && swapped.data?.winner === "blank");

  const g2 = await openGame({ wolf: 1, civ: 3, angel: 1, blank: 1 }, ["H", "A", "B", "C", "D", "E"]);
  const bl2 = g2.byRole("blank")[0];
  const wrong = await guess(g2.code, bl2, "西瓜", "菠萝");
  const rm2 = roomOf(g2.code);
  rec(SC, "R4b 有狼未全灭时白板猜错不直接判平民赢, 游戏继续",
    { correct: false, winner: null, phase: "discussion" },
    { correct: wrong.data?.correct, winner: rm2.winner, phase: rm2.phase },
    wrong.data?.correct === false && rm2.winner === null && rm2.phase === "discussion");
}

// 5. 无天使局自动词库抽词 + 无狼人局仅需猜平民词
{
  const g = await openGame({ wolf: 0, civ: 4, angel: 0, blank: 1 }, ["H", "A", "B", "C", "D"]);
  const rm = roomOf(g.code);
  const bl = g.byRole("blank")[0];
  const okGuess = await guess(g.code, bl, "", rm.civilian_word);
  rec(SC, "R5a 无天使/无狼局自动词库抽词直进discussion且仅猜平民词即赢",
    { startedPhase: "discussion", setter: "system", guessWin: "blank" },
    { startedPhase: g.startedRes.data?.phase, setter: g.startedRes.data?.setter, guessWin: okGuess.data?.winner },
    g.startedRes.data?.phase === "discussion" && g.startedRes.data?.setter === "system" && okGuess.data?.winner === "blank");

  const g2 = await openGame({ wolf: 0, civ: 4, angel: 0, blank: 1 }, ["H", "A", "B", "C", "D"]);
  const bl2 = g2.byRole("blank")[0];
  const wrong = await guess(g2.code, bl2, "", "绝对不存在的词");
  const rm2 = roomOf(g2.code);
  rec(SC, "R5b 无狼局白板猜错死亡后平民阵营立即获胜",
    { winner: "civilian", phase: "finished" },
    { winner: rm2.winner, phase: rm2.phase },
    wrong.data?.correct === false && rm2.winner === "civilian" && rm2.phase === "finished");
}

// 6. 白板存活获胜阈值 N: 5-6人局 N=2 (3人存活不赢, 2人存活赢); 7+人局 N=3
{
  const g5 = await openGame({ wolf: 1, civ: 2, angel: 1, blank: 1 }, ["H", "A", "B", "C", "D"]);
  const rm5 = roomOf(g5.code);
  const civs = g5.byRole("civilian");
  const wf = g5.byRole("wolf")[0];
  // 让狼+1平民出局 -> 剩3人(1民+1天使+1白板) -> 应进 endgame 而非白板赢
  dbRun("UPDATE ww_players SET alive=0 WHERE room_id=? AND name IN (?,?)", [rm5.id, wf, civs[0]]);
  await endDiscussion(g5.code, g5.host);
  await advance(g5.code); // voting -> voting2
  // 投掉无人的平票 -> night -> resolveNight -> checkWinCondition
  await advance(g5.code);
  await advance(g5.code);
  const after3 = roomOf(g5.code);
  rec(SC, "R6 5人局剩3人(狼死+天使白板活)不触发白板N=3获胜, 应进入endgame",
    { phase: "endgame", winner: null },
    { phase: after3.phase, winner: after3.winner },
    after3.phase === "endgame" && after3.winner === null);

  // 终局关闭主动猜词
  const bl = g5.byRole("blank")[0];
  const meBl = (await meOf(g5.code, bl)).data.me;
  const gEnd = await guess(g5.code, bl, "苹果", "香蕉");
  rec(SC, "R7 终局阶段未遭点杀时关闭白板主动猜词入口",
    { canGuess: false, status: 403 },
    { canGuess: meBl.can_guess, status: gEnd.status },
    meBl.can_guess === false && gEnd.status === 403);
}

// 8. 狼全死+白板已死+有天使 -> 直接平民赢(不误入 endgame)
{
  const g = await openGame({ wolf: 1, civ: 2, angel: 1, blank: 1 }, ["H", "A", "B", "C", "D"]);
  const rm = roomOf(g.code);
  const wf = g.byRole("wolf")[0];
  const bl = g.byRole("blank")[0];
  dbRun("UPDATE ww_players SET alive=0 WHERE room_id=? AND name IN (?,?)", [rm.id, wf, bl]);
  await endDiscussion(g.code, g.host);
  await advance(g.code);
  await advance(g.code);
  await advance(g.code);
  const after = roomOf(g.code);
  rec(SC, "R8 狼全死且白板已死(有天使)不误入endgame, 直接判平民赢",
    { phase: "finished", winner: "civilian" },
    { phase: after.phase, winner: after.winner },
    after.phase === "finished" && after.winner === "civilian");
}

finish();
console.log(JSON.stringify(dump(), null, 2));
if (dump().fail > 0) process.exit(1);
