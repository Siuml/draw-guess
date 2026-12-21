// Werewolf Game - Full Client v2
const WW = (id) => document.getElementById(id);

const S = {
  view: "home", roomCode: null, myName: null, isHost: false,
  roomData: null, meData: null, myRole: null, myWord: null,
  pollTimer: null, countdownTimer: null, votedTarget: null,
  nightActed: false, nightResultShown: false, wordsSubmitted: false,
  roleConfig: { wolf: 1, civilian: 2, angel: 1, blank: 1 }
};

// ====== Toast ======
let toastBox;
function toast(msg, type) {
  if (!toastBox) { toastBox = document.createElement("div"); toastBox.className = "ww-toast-container"; document.body.appendChild(toastBox); }
  const t = document.createElement("div"); t.className = "ww-toast " + (type || "info"); t.textContent = msg; toastBox.appendChild(t);
  setTimeout(() => { t.style.opacity = "0"; t.style.transition = "opacity .3s"; setTimeout(() => t.remove(), 300); }, 2500);
}

// ====== Views ======
function showView(v) { ["home","create","join","room"].forEach(x => { const e = WW("ww-"+x); if (e) e.style.display = x===v ? "block" : "none"; }); S.view = v; }

// ====== Navigation ======
WW("ww-btn-create").onclick = () => showView("create");
WW("ww-btn-join").onclick = () => {
  const qc = WW("ww-quick-code");
  const code = qc ? qc.value.trim().toUpperCase() : "";
  showView("join");
  if (code) WW("ww-join-code").value = code;
  (code ? WW("ww-join-name") : WW("ww-join-code")).focus();
};
const quickStartBtn = WW("ww-home-quick-start");
if (quickStartBtn) quickStartBtn.onclick = () => showView("create");
const quickCodeInput = WW("ww-quick-code");
if (quickCodeInput) {
  quickCodeInput.oninput = (e) => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""); };
  quickCodeInput.onkeydown = (e) => { if (e.key === "Enter") WW("ww-btn-join").click(); };
}
WW("ww-back-create").onclick = () => showView("home");
WW("ww-back-join").onclick = () => showView("home");

function avatarId(name) {
  let h = 0;
  const s = String(name || "");
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return "avatar-" + (h % 6);
}
function makeAvatarSvg(name) {
  if (typeof document.createElementNS !== "function") return null;
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 64 64");
  const use = document.createElementNS(ns, "use");
  use.setAttribute("href", "#" + avatarId(name));
  svg.appendChild(use);
  return svg;
}

// ====== Role Config ======
function validateRoleConfigUI(cfg) {
  if (cfg.blank !== 1) return "白板人数固定为 1 人";
  if (cfg.civilian < 1) return "平民人数至少为 1 人";
  if (cfg.wolf < 0) return "狼人人数不能为负数";
  if (cfg.angel !== 0 && cfg.angel !== 1) return "天使人数仅支持 0 或 1 人";
  if (cfg.wolf === 0 && cfg.angel > 0) return "禁用「无狼人 + 有天使」组合，无狼人时天使必须为 0";
  const total = cfg.wolf + cfg.civilian + cfg.angel + cfg.blank;
  if (total < 4) return "总人数至少为 4 人";
  if (cfg.wolf >= cfg.civilian + cfg.angel) return "阵营不平衡：狼人数必须小于平民数 + 天使数";
  return null;
}
function syncRoleConfigUI() {
  if (S.roleConfig.wolf === 0) S.roleConfig.angel = 0;
  S.roleConfig.blank = 1;
  S.roleConfig.angel = Math.min(1, Math.max(0, S.roleConfig.angel));
  Object.entries(S.roleConfig).forEach(([k, v]) => { const el = WW("ww-" + k + "-count"); if (el) el.textContent = v; });
  const angelInc = WW("ww-angel-inc");
  if (angelInc) angelInc.disabled = S.roleConfig.wolf === 0 || S.roleConfig.angel >= 1;
  updateTotal();
}
function adjRole(r, d) {
  if (r === "blank") return;
  const min = (r === "wolf" || r === "angel") ? 0 : 1;
  const max = r === "angel" ? 1 : 99;
  if (r === "angel" && S.roleConfig.wolf === 0 && d > 0) return;
  S.roleConfig[r] = Math.min(max, Math.max(min, S.roleConfig[r] + d));
  syncRoleConfigUI();
}
function updateTotal() { WW("ww-total-count").textContent = Object.values(S.roleConfig).reduce((a,b)=>a+b,0); }

document.querySelectorAll(".ww-count-btn").forEach(b => { b.onclick = () => adjRole(b.dataset.target, Number(b.dataset.dir)); });
document.querySelectorAll(".ww-preset-btn").forEach(b => {
  b.onclick = () => {
    const cf = { "5":{wolf:1,civilian:2,angel:1,blank:1}, "6":{wolf:1,civilian:3,angel:1,blank:1}, "7":{wolf:2,civilian:3,angel:1,blank:1}, "8":{wolf:2,civilian:4,angel:1,blank:1}, "pure":{wolf:0,civilian:4,angel:0,blank:1} }[b.dataset.preset];
    if (cf) { S.roleConfig = { ...cf }; syncRoleConfigUI(); }
  };
});
syncRoleConfigUI();

// ====== Create Room ======
WW("ww-btn-create-room").onclick = async () => {
  const name = WW("ww-create-name").value.trim();
  if (!name) { WW("ww-create-msg").textContent = "请输入昵称"; WW("ww-create-msg").className = "ww-msg err"; return; }
  const cfgErr = validateRoleConfigUI(S.roleConfig);
  if (cfgErr) { WW("ww-create-msg").textContent = cfgErr; WW("ww-create-msg").className = "ww-msg err"; return; }
  WW("ww-create-msg").textContent = "创建中..."; WW("ww-create-msg").className = "ww-msg"; WW("ww-btn-create-room").disabled = true;
  try {
    const r = await fetch("/api/werewolf/rooms", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({ host_name:name, wolf_count:S.roleConfig.wolf, civilian_count:S.roleConfig.civilian, angel_count:S.roleConfig.angel, blank_count:S.roleConfig.blank, room_name:WW("ww-create-room-name").value.trim() }) });
    const d = await r.json(); if (!r.ok) throw new Error(d.message||"创建失败");
    enterRoom(d.room.code, name, true);
  } catch(e) { WW("ww-create-msg").textContent = e.message; WW("ww-create-msg").className = "ww-msg err"; WW("ww-btn-create-room").disabled = false; }
};

// ====== Join Room ======
WW("ww-join-code").oninput = (e) => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,""); };
WW("ww-btn-join-room").onclick = async () => {
  const code = WW("ww-join-code").value.trim().toUpperCase();
  const name = WW("ww-join-name").value.trim();
  if (!code||code.length<4) { WW("ww-join-msg").textContent = "请输入有效房间号"; WW("ww-join-msg").className = "ww-msg err"; return; }
  if (!name) { WW("ww-join-msg").textContent = "请输入昵称"; WW("ww-join-msg").className = "ww-msg err"; return; }
  WW("ww-join-msg").textContent = "加入中..."; WW("ww-join-msg").className = "ww-msg";
  try {
    const r = await fetch("/api/werewolf/rooms/"+code+"/join", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({name}) });
    const d = await r.json(); if (!r.ok) throw new Error(d.message||"加入失败");
    enterRoom(d.room_code, name, false);
  } catch(e) { WW("ww-join-msg").textContent = e.message; WW("ww-join-msg").className = "ww-msg err"; }
};

// ====== Enter/Leave ======
function enterRoom(code, name, isHost) {
  S.roomCode = code; S.myName = name; S.isHost = isHost;
  S.myRole = null; S.myWord = null; S.meData = null; S.votedTarget = null;
  S.nightActed = false; S.nightResultShown = false; S.wordsSubmitted = false;
  ["ww-join-code","ww-join-name","ww-create-msg","ww-join-msg"].forEach(id => { const e = WW(id); if(e){e.value="";e.textContent="";e.className="ww-msg";} });
  WW("ww-btn-create-room").disabled = false;
  const profileName = WW("ww-profile-name");
  if (profileName) profileName.textContent = name;
  showView("room"); refresh(); startPolling();
  toast("✅ 加入房间 "+code, "success");
}
WW("ww-btn-leave").onclick = async () => {
  const code = S.roomCode; const name = S.myName;
  try {
    if (code && name) {
      const r = await fetch("/api/werewolf/rooms/"+code+"/leave", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({name}) });
      const d = await r.json();
      if (!r.ok) { toast(d.message || "Leave failed", "err"); return; }
    }
  } catch(e) { toast("Leave failed", "err"); return; }
  stopPolling(); stopCountdown(); S.roomCode = null; S.myName = null; showView("home");
};

// ====== Polling ======
function startPolling() { stopPolling(); S.pollTimer = setInterval(refresh, 2000); }
function stopPolling() { if (S.pollTimer) { clearInterval(S.pollTimer); S.pollTimer = null; } }

async function refresh() {
  if (!S.roomCode) return;
  try {
    const [r1, r2] = await Promise.all([
      fetch("/api/werewolf/rooms/"+S.roomCode),
      fetch("/api/werewolf/rooms/"+S.roomCode+"/me?name="+encodeURIComponent(S.myName))
    ]);
    if (!r1.ok) { toast("房间失效","err"); stopPolling(); return; }
    S.roomData = await r1.json();
    if (r2.ok) { const md = await r2.json(); S.meData = md.me; S.myRole = md.me?.role; S.myWord = md.me?.word; }
    render();
  } catch(e) {}
}

// ====== Render ======
function render() {
  const room = S.roomData?.room; if (!room) return;
  const players = S.roomData?.players||[]; const me = S.meData;
  const phase = room.phase||"waiting";
  const running = !["waiting","setup"].includes(phase);

  WW("ww-room-title").textContent = room.name||"狼人杀房间";
  WW("ww-room-code-display").textContent = room.code;
  WW("ww-waiting-area").style.display = running?"none":"block";
  WW("ww-game-area").style.display = running?"block":"none";

  if (running) renderGame(room, players, me);
  else renderLobby(room, players, me);

  // Auto-advance if timer expired
  if (running && room.phase_remaining <= 0 && !["finished"].includes(phase)) advancePhase();
}

// ====== Lobby ======
function renderLobby(room, players, me) {
  const total = room.wolf_count+room.civilian_count+room.angel_count+room.blank_count;
  const count = players.length;
  WW("ww-member-count").textContent = count; WW("ww-needed-count").textContent = total;
  WW("ww-waiting-needed").textContent = total; WW("ww-waiting-current").textContent = count;

  // Live role stamps inside archive folder
  const stampWrap = WW("ww-room-role-stamps");
  if (stampWrap) {
    const items = [
      { cls: "wolf", icon: "icon-wolf", label: "狼人", cnt: room.wolf_count },
      { cls: "civilian", icon: "icon-civilian", label: "平民", cnt: room.civilian_count },
      { cls: "angel", icon: "icon-angel", label: "天使", cnt: room.angel_count },
      { cls: "blank", icon: "icon-blank", label: "白板", cnt: room.blank_count }
    ].filter(x => x.cnt > 0);
    stampWrap.innerHTML = items.map(x =>
      `<div class="ww-role-stamp ${x.cls}"><svg viewBox="0 0 48 48"><use href="#${x.icon}"/></svg><span>${x.label} <strong>${x.cnt}</strong></span></div>`
    ).join("");
  }

  // Member list (Victorian portrait medallion cards)
  const list = WW("ww-member-list"); list.innerHTML = "";
  players.forEach(p => {
    const li = document.createElement("li");
    const av = makeAvatarSvg(p.name);
    if (av) li.appendChild(av);
    const meta = document.createElement("div");
    meta.className = "ww-roster-meta";
    const nm = document.createElement("strong");
    nm.textContent = p.name;
    const st = document.createElement("small");
    st.textContent = p.is_host ? "✓ Ready · 房主" : "✓ Ready";
    meta.appendChild(nm);
    meta.appendChild(st);
    li.appendChild(meta);
    list.appendChild(li);
  });

  // Host: show start button
  WW("ww-waiting-host-controls").style.display = S.isHost?"block":"none";
  if (S.isHost) WW("ww-btn-start").disabled = count < total;

  // Setup phase: show word modal to word-setter
  if (room.phase === "setup" && me?.is_word_setter && !S.wordsSubmitted) {
    WW("ww-word-modal").style.display = "flex";
    WW("ww-word-modal-title").textContent = (room.angel_count>0?"👼 天使":"📝 房主")+" - 设置词语";
    WW("ww-word-msg").textContent = ""; WW("ww-word-msg").className = "ww-msg";
    WW("ww-btn-submit-words").disabled = false;
  }

  // If not word setter but in setup, show waiting
  if (room.phase === "setup" && me && !me.is_word_setter) {
    WW("ww-word-modal").style.display = "none";
  }
}

// ====== Game ======
let lastPhase = null, lastNightRound = 0;

function renderGame(room, players, me) {
  const phase = room.phase, round = room.round_num||1;
  const phaseNames = { discussion:"💬 讨论", voting:"🗳️ 投票", voting2:"🗳️ 重投", night:"🌙 黑夜", endgame:"⚔️ 终局", blank_guess:"📋 白板生死猜词", finished:"🏆 结束" };
  const phaseDescs = { discussion:"自由讨论找出狼人", voting:"投票出局一名玩家", voting2:"平票重投", night:"黑夜行动中", endgame:"狼人全灭！天使每夜必杀", blank_guess:"白板获得死亡前猜词机会", finished:"游戏结束" };

  WW("ww-phase-badge").textContent = phaseNames[phase]||phase;
  WW("ww-phase-desc").textContent = phaseDescs[phase]||"";
  WW("ww-round-num").textContent = round;
  updateCountdown(phase, room.phase_remaining||0);

  // Phase change detection
  if (lastPhase==="night" && phase!=="night" && phase!=="finished") showNightResult();
  if (phase==="night" && round!==lastNightRound) { S.nightActed=false; S.nightResultShown=false; lastNightRound=round; }
  lastPhase = phase;

  // Player list - only show roles the server reveals
  WW("ww-player-count").textContent = players.filter(p=>p.alive).length;
  const list = WW("ww-player-list"); list.innerHTML = "";
  const roleNames = { wolf:"🐺狼人", civilian:"👤平民", angel:"👼天使", blank:"📋白板" };
  const isMe = (n) => n === S.myName;

  players.forEach(p => {
    const li = document.createElement("li");
    li.className = p.alive ? "" : "ww-player-dead";
    const av = makeAvatarSvg(p.name);
    if (av) li.appendChild(av);

    const meta = document.createElement("div");
    meta.className = "ww-roster-meta";
    const nameSpan = document.createElement("strong");
    let extra = "";
    if (p.is_host) extra += " · 房主";
    if (isMe(p.name)) extra += " ◀你";
    nameSpan.textContent = p.name + extra;
    const subSpan = document.createElement("small");
    subSpan.textContent = p.alive ? "存活" : "已出局";
    meta.appendChild(nameSpan);
    meta.appendChild(subSpan);
    li.appendChild(meta);

    // Show own role only when the server says it is safe to reveal it.
    let ownRole = "???";
    if (isMe(p.name) && me?.role_visible && me?.role) ownRole = me.role;
    else if (p.role !== "???") ownRole = p.role;
    const rs = document.createElement("span");
    rs.className = "ww-player-role " + (ownRole === "???" ? "unknown" : ownRole);
    rs.textContent = ownRole === "???" ? "???" : (roleNames[ownRole]||ownRole);
    li.appendChild(rs);
    list.appendChild(li);
  });

  // My role card
  if (me) {
    const roleKnown = me.role_visible && me.role;
    WW("ww-my-role-name").textContent = roleKnown ? (roleNames[me.role]||me.role) : "???";
    WW("ww-my-role-name").className = "ww-my-role-name " + (roleKnown ? me.role : "");
    if (me.word) {
      WW("ww-my-word").textContent = "🔤 " + me.word;
      WW("ww-my-word").style.display = "block";
    } else { WW("ww-my-word").style.display = "none"; }
  }

  // Action areas
  const showVote = (phase==="voting"||phase==="voting2") && me?.alive;
  const showNight = (phase==="night" || phase==="endgame") && !!me?.alive && !!me?.can_night_act;
  const showGuess = !!me?.can_guess && !!me?.alive && phase!=="finished";
  const showDiscuss = phase==="discussion";
  const showSpeak = phase==="discussion";
  const showResult = phase==="finished";
  const isDead = !!me && me.alive === false;
  const showDeadView = isDead && Array.isArray(me.all_roles) && phase !== "finished";

  WW("ww-vote-area").style.display = showVote?"block":"none";
  WW("ww-night-area").style.display = showNight?"block":"none";
  WW("ww-guess-area").style.display = showGuess?"block":"none";
  WW("ww-discussion-actions").style.display = showDiscuss?"block":"none";
  WW("ww-speak-order-card").style.display = showSpeak?"block":"none";
  WW("ww-result-card").style.display = showResult?"block":"none";
  WW("ww-dead-view-card").style.display = showDeadView?"block":"none";
  renderRoleRows("ww-dead-roles", showDeadView ? me.all_roles : null, roleNames);
  WW("ww-night-result").style.display = "none";

  if (showVote) renderVoteTargets(players);
  if (showGuess) {
    const noWolf = room.wolf_count === 0;
    const gwWrap = WW("ww-guess-wolf-wrap");
    const gh = WW("ww-guess-hint");
    if (gwWrap) gwWrap.style.display = noWolf ? "none" : "block";
    if (gh) gh.textContent = noWolf
      ? "无狼人局：只需猜对平民词即可获胜（忽略空格与繁简）！"
      : "猜对狼人词和平民词即可获胜（不区分顺序，忽略空格与繁简）！";
  }
  if (showNight) {
    WW("ww-night-hint").textContent = phase==="endgame" ? "终局阶段：天使必须选择目标" : "选择目标进行黑夜行动（狼人击杀目标；非狼人误点会自杀！）";
    renderNightTargets(players);
  }
  if (showDiscuss && S.isHost) WW("ww-host-actions").style.display = "block";
  else if (showDiscuss) WW("ww-host-actions").style.display = "none";
  if (showSpeak) renderSpeakOrder(room, me, players);
  if (showResult) renderResult(room, me);
}

// ====== Speak Order ======
function renderSpeakOrder(room, me, players) {
  const order = Array.isArray(room.speak_order) ? room.speak_order : [];
  const aliveNames = new Set(players.filter(p=>p.alive).map(p=>p.name));
  const list = WW("ww-speak-order-list"); list.innerHTML = "";
  order.filter(n=>aliveNames.has(n)).forEach((n, i) => {
    const li = document.createElement("li");
    li.textContent = (i+1) + ". " + n + (n === room.current_speaker ? " 🎤" : "") + (n === S.myName ? " ◀你" : "");
    if (n === room.current_speaker) li.className = "ww-current-turn";
    list.appendChild(li);
  });
  WW("ww-current-speaker").textContent = room.current_speaker ? "当前发言：" + room.current_speaker : "等待发言顺序";
  const isMyTurn = me?.alive && room.current_speaker === S.myName;
  WW("ww-btn-next-speaker").style.display = isMyTurn ? "block" : "none";
}
WW("ww-btn-next-speaker").onclick = async () => {
  try {
    const r = await fetch("/api/werewolf/rooms/"+S.roomCode+"/next-speaker", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:S.myName})});
    const d = await r.json(); if (!r.ok) throw new Error(d.message || "切换失败");
    await refresh();
  } catch(e) { toast(e.message,"err"); }
};

// ====== Countdown ======
function updateCountdown(phase, remaining) {
  stopCountdown();
  const el = WW("ww-phase-timer");
  if (["finished","setup","waiting"].includes(phase)||remaining<=0) { el.textContent="--:--"; return; }
  let sec = remaining;
  const tick = () => { const m=Math.floor(sec/60),s=sec%60; el.textContent=m+":"+String(s).padStart(2,"0"); el.style.color=sec<=10?"#e94560":"#e94560"; if(sec<=0){stopCountdown();advancePhase();return;} sec--; S.countdownTimer=setTimeout(tick,1000); };
  tick();
}
function stopCountdown() { if(S.countdownTimer){clearTimeout(S.countdownTimer);S.countdownTimer=null;} }

// ====== Actions ======
async function advancePhase() {
  try {
    await fetch("/api/werewolf/rooms/"+S.roomCode+"/advance-phase", {method:"POST",headers:{"Content-Type":"application/json"}});
    await refresh();
  } catch(e) {}
}

function renderVoteTargets(players) {
  const c = WW("ww-vote-targets"); c.innerHTML = "";
  const alive = players.filter(p=>p.alive&&p.name!==S.myName);
  if (!alive.length) { c.innerHTML="<p style='color:var(--ww-dim)'>没有可投票目标</p>"; return; }
  alive.forEach(p => {
    const b = document.createElement("button");
    b.className = "ww-vote-btn"+(S.votedTarget===p.name?" voted":"");
    b.textContent = p.name;
    b.onclick = async () => {
      try {
        const r = await fetch("/api/werewolf/rooms/"+S.roomCode+"/vote", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:S.myName,target:p.name})});
        const d = await r.json(); if (!r.ok) throw new Error(d.message);
        S.votedTarget = p.name; WW("ww-vote-msg").textContent="已投票: "+p.name; WW("ww-vote-msg").className="ww-msg ok";
        renderVoteTargets(players);
      } catch(e) { WW("ww-vote-msg").textContent=e.message; WW("ww-vote-msg").className="ww-msg err"; }
    };
    c.appendChild(b);
  });
}

function renderNightTargets(players) {
  const sel = WW("ww-kill-target");
  sel.innerHTML = '<option value="">选择目标...</option>';
  players.filter(p=>p.alive&&p.name!==S.myName).forEach(p => { const o=document.createElement("option"); o.value=p.name; o.textContent=p.name; sel.appendChild(o); });
  if (S.nightActed) { sel.disabled=true; WW("ww-btn-kill").disabled=true; WW("ww-night-msg").textContent="已行动"; WW("ww-night-msg").className="ww-msg ok"; }
  else { sel.disabled=false; WW("ww-btn-kill").disabled=false; }
}

WW("ww-btn-kill").onclick = async () => {
  const t = WW("ww-kill-target").value;
  if (!t) { WW("ww-night-msg").textContent="请选择目标"; WW("ww-night-msg").className="ww-msg err"; return; }
  try {
    const r = await fetch("/api/werewolf/rooms/"+S.roomCode+"/kill", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:S.myName,target:t})});
    const d = await r.json(); if (!r.ok) throw new Error(d.message);
    S.nightActed = true; WW("ww-kill-target").disabled=true; WW("ww-btn-kill").disabled=true;
    WW("ww-night-msg").textContent="行动已确认"; WW("ww-night-msg").className="ww-msg ok";
  } catch(e) { WW("ww-night-msg").textContent=e.message; WW("ww-night-msg").className="ww-msg err"; }
};

// ====== Night Result ======
function showNightResult() {
  if (S.nightResultShown) return;
  const dead = S.meData?.dead_players||[];
  const el = WW("ww-night-deaths"); el.innerHTML = "";
  if (dead.length===0) { toast("黑夜结束，无人死亡","info"); S.nightResultShown=true; return; }
  dead.forEach(p => { const d=document.createElement("div"); d.className="ww-death-item"; d.textContent="💀 "+p.name+" 死亡 ("+(p.role==="wolf"?"🐺狼人":p.role==="blank"?"📋白板":"???")+")"; el.appendChild(d); });
  WW("ww-night-result").style.display="block"; S.nightResultShown=true;
  setTimeout(() => WW("ww-night-result").style.display="none", 5000);
}

// ====== Guess ======
WW("ww-btn-guess").onclick = async () => {
  const noWolf = S.roomData?.room?.wolf_count === 0;
  const gw = noWolf ? "" : WW("ww-guess-wolf").value.trim();
  const gc = WW("ww-guess-civilian").value.trim();
  if (noWolf ? !gc : (!gw || !gc)) { WW("ww-guess-msg").textContent = noWolf ? "请填写猜测的平民词" : "请填写两个词"; WW("ww-guess-msg").className="ww-msg err"; return; }
  try {
    const r = await fetch("/api/werewolf/rooms/"+S.roomCode+"/guess", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:S.myName,guess_wolf:gw,guess_civilian:gc})});
    const d = await r.json(); if (!r.ok) throw new Error(d.message);
    const msg = d.correct ? "🎉 猜对了！白板获胜！"
      : d.winner === "wolf" ? "❌ 猜错了！白板出局，狼人阵营获胜！"
      : d.winner === "civilian" ? "❌ 猜错了！白板出局，平民阵营获胜！"
      : "❌ 猜错了！白板出局，游戏继续！";
    toast(msg, d.correct?"success":"err");
    WW("ww-guess-area").style.display="none"; await refresh();
  } catch(e) { WW("ww-guess-msg").textContent=e.message; WW("ww-guess-msg").className="ww-msg err"; }
};

// ====== Start & Set Words ======
WW("ww-btn-start").onclick = async () => {
  WW("ww-start-msg").textContent="开始中..."; WW("ww-start-msg").className="ww-msg"; WW("ww-btn-start").disabled=true;
  try {
    const r = await fetch("/api/werewolf/rooms/"+S.roomCode+"/start", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:S.myName})});
    const d = await r.json(); if (!r.ok) throw new Error(d.message);
    toast(d.need_words ? "游戏开始！等待天使设词..." : "词库已随机抽词，游戏开始！", "info"); await refresh();
  } catch(e) { WW("ww-start-msg").textContent=e.message; WW("ww-start-msg").className="ww-msg err"; WW("ww-btn-start").disabled=false; }
};

WW("ww-btn-submit-words").onclick = async () => {
  const ww = WW("ww-word-wolf").value.trim(), cw = WW("ww-word-civilian").value.trim(), bh = WW("ww-word-blank").value.trim();
  if (!ww||!cw||!bh) { WW("ww-word-msg").textContent="请填写狼人词、平民词和白板提示词"; WW("ww-word-msg").className="ww-msg err"; return; }
  WW("ww-word-msg").textContent="提交中..."; WW("ww-word-msg").className="ww-msg"; WW("ww-btn-submit-words").disabled=true;
  try {
    const r = await fetch("/api/werewolf/rooms/"+S.roomCode+"/set-words", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:S.myName,wolf_word:ww,civilian_word:cw,blank_hint:bh})});
    const d = await r.json(); if (!r.ok) throw new Error(d.message);
    S.wordsSubmitted = true; WW("ww-word-modal").style.display="none";
    toast("词语已设置，身份已分配！","success"); await refresh();
  } catch(e) { WW("ww-word-msg").textContent=e.message; WW("ww-word-msg").className="ww-msg err"; WW("ww-btn-submit-words").disabled=false; }
};

// ====== End Discussion ======
WW("ww-btn-end-discussion").onclick = async () => {
  try {
    const r = await fetch("/api/werewolf/rooms/"+S.roomCode+"/end-discussion", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:S.myName})});
    if (!r.ok) { const d=await r.json(); throw new Error(d.message); }
    toast("讨论已结束","info"); await refresh();
  } catch(e) { toast(e.message,"err"); }
};

// ====== Adjust Discussion Time ======
async function adjustDiscussion(delta) {
  try {
    const r = await fetch("/api/werewolf/rooms/"+S.roomCode+"/adjust-discussion", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:S.myName,delta})});
    const d = await r.json();
    if (!r.ok) throw new Error(d.message || "调整失败");
    toast(delta>0?"讨论时间 +30秒":"讨论时间 -30秒","success");
    await refresh();
  } catch(e) { toast(e.message,"err"); }
}
const addTimeBtn = WW("ww-btn-add-time");
if (addTimeBtn) addTimeBtn.onclick = () => adjustDiscussion(30);
WW("ww-btn-sub-time").onclick = () => adjustDiscussion(-30);

// ====== Result ======
function renderRoleRows(elId, rows, roleNames) {
  const el = WW(elId); if (!el) return;
  if (!Array.isArray(rows) || !rows.length) { el.innerHTML = ""; return; }
  el.innerHTML = "<h3>所有身份：</h3>" + rows.map(p =>
    '<div class="ww-all-role-row"><span>'+p.name+'</span><span>'+(roleNames[p.role]||p.role)+'</span></div>'
  ).join("");
}

function renderResult(room, me) {
  const roleNames = { wolf:"🐺狼人", civilian:"👤平民", angel:"👼天使", blank:"📋白板" };
  let txt = room.winner==="blank"?"📋 白板获胜！":room.winner==="wolf"?"🐺 狼人阵营获胜！":"👤 平民阵营获胜！";
  if (me?.role===room.winner) txt += " 🎉 你赢了！";
  WW("ww-result-text").textContent = txt;

  renderRoleRows("ww-all-roles", me?.all_roles || null, roleNames);
  ["ww-vote-area","ww-night-area","ww-guess-area","ww-discussion-actions","ww-night-result"].forEach(id => WW(id).style.display="none");
  stopPolling();
}

// ====== Keyboard ======
WW("ww-join-code").onkeydown = (e) => { if(e.key==="Enter") WW("ww-btn-join-room").click(); };
["ww-word-wolf","ww-word-civilian","ww-word-blank"].forEach((id,i) => {
  const el = WW(id);
  if (!el) return;
  el.onkeydown = (e) => { if(e.key==="Enter"){e.preventDefault(); if(i<2){const next=["ww-word-civilian","ww-word-blank","ww-btn-submit-words"][i];WW(next).focus();}else{WW("ww-btn-submit-words").click();}} };
});

// ====== Init ======
showView("home");
console.log("🐺 Werewolf v2 ready");
