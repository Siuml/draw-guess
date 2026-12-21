// Draw Lots - Cloud Multiplayer
const API = "";

// ====== State ======
const state = {
  view: "home",
  roomCode: null,
  myName: null,
  isHost: false,
  isAdmin: false,
  roomData: null,
  excelData: null,
  pollTimer: null,
  prevRoundsLen: 0,
  soundEnabled: true
};

// ====== DOM ======
const $ = (id) => document.getElementById(id);

// ====== Toast ======
function initToast() {
  let container = document.querySelector(".toast-container");
  if (!container) {
    container = document.createElement("div");
    container.className = "toast-container";
    document.body.appendChild(container);
  }
  return container;
}
function showToast(msg, type) {
  type = type || "info";
  const container = initToast();
  const toast = document.createElement("div");
  toast.className = "toast " + type;
  toast.textContent = msg;
  container.appendChild(toast);
  setTimeout(() => { toast.style.opacity = "0"; toast.style.transform = "translateY(-10px)"; toast.style.transition = "opacity .25s, transform .25s"; setTimeout(() => toast.remove(), 300); }, 2500);
}

// ====== Sound ======
let audioCtx = null;
function getAudioCtx() { if (!audioCtx) { try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e) {} } return audioCtx; }
function playBeep(freq, duration, type) {
  if (!state.soundEnabled) return;
  const ctx = getAudioCtx(); if (!ctx) return;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = type || "sine"; osc.frequency.value = freq || 800;
  gain.gain.setValueAtTime(0.12, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (duration || 0.15));
  osc.connect(gain); gain.connect(ctx.destination);
  osc.start(ctx.currentTime); osc.stop(ctx.currentTime + (duration || 0.15));
}
function playDrawSound() { playBeep(660,0.1,"triangle"); setTimeout(()=>playBeep(880,0.15,"triangle"),100); setTimeout(()=>playBeep(1100,0.2,"sine"),200); }
function playJoinSound() { playBeep(520,0.1,"sine"); setTimeout(()=>playBeep(660,0.12,"sine"),80); }
function playBlankSound() { playBeep(300,0.15,"sawtooth"); setTimeout(()=>playBeep(250,0.2,"sawtooth"),150); }
function playCopySound() { playBeep(1200,0.06,"sine"); setTimeout(()=>playBeep(1400,0.06,"sine"),60); }

function initSoundToggle() {
  const btn = document.createElement("button");
  btn.className = "sound-toggle";
  btn.title = state.soundEnabled ? "Mute" : "Unmute";
  btn.innerHTML = state.soundEnabled ? "🔊" : "🔇";
  btn.onclick = () => {
    state.soundEnabled = !state.soundEnabled;
    btn.innerHTML = state.soundEnabled ? "🔊" : "🔇";
    btn.title = state.soundEnabled ? "Mute" : "Unmute";
    if (state.soundEnabled) playBeep(800,0.08,"sine");
  };
  document.body.appendChild(btn);
}

// ====== Copy ======
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); playCopySound(); showToast("Copied: " + text, "success"); }
  catch(e) { const ta = document.createElement("textarea"); ta.value = text; ta.style.position="fixed"; ta.style.left="-9999px"; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); document.body.removeChild(ta); showToast("Copied: " + text, "success"); }
}

// ====== View Switching ======
function showView(name) {
  ["home","create","join","room"].forEach(v => {
    const el = $("view-"+v); if (el) el.style.display = v===name ? "block" : "none";
  });
  state.view = name;
}

// ====== Home ======
$("btn-create").onclick = () => showView("create");
$("btn-join").onclick = () => { showView("join"); $("join-code").focus(); };
$("btn-back-create").onclick = () => showView("home");
$("btn-back-join").onclick = () => showView("home");

// ====== Create Room - Excel ======
let createMaterials = [];
$("create-file").onchange = async (e) => {
  const file = e.target.files?.[0];
  const info = $("create-file-info");
  if (!file) { info.textContent = ""; return; }
  if (!/.xlsx?$/i.test(file.name)) { info.textContent = "Please upload .xlsx or .xls"; info.className = "info error"; return; }
  info.textContent = "Reading..."; info.className = "info";
  try {
    const data = await file.arrayBuffer();
    const wb = XLSX.read(data, { type: "array" });
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 });
    if (!rows.length) { info.textContent = "Empty sheet"; info.className = "info error"; return; }
    const header = rows[0]; const dataRows = rows.slice(1);
    state.excelData = { header, dataRows };
    const sel = $("create-column-select"); sel.innerHTML = "";
    header.forEach((h,i) => { const opt = document.createElement("option"); opt.value = i; opt.textContent = h ? String(h) : "Col "+(i+1); sel.appendChild(opt); });
    $("create-column-section").style.display = "block";
    updateCreateMaterials();
    info.textContent = "Loaded: " + dataRows.length + " rows";
    info.className = "info";
    playBeep(1000,0.05,"sine");
  } catch(err) { info.textContent = "Failed to read Excel"; info.className = "info error"; }
};
$("create-column-select").onchange = () => updateCreateMaterials();

function updateCreateMaterials() {
  if (!state.excelData) return;
  const colIdx = Number($("create-column-select").value) || 0;
  createMaterials = state.excelData.dataRows.map(r=>r[colIdx]).filter(v=>v!=null&&String(v).trim()!=="").map(v=>String(v).trim());
  $("create-material-count").textContent = createMaterials.length;
  $("btn-create-room").disabled = createMaterials.length === 0;
}

// ====== Create Room ======
$("btn-create-room").onclick = async () => {
  const name = $("create-name").value.trim();
  if (!name) { $("create-msg").textContent = "Enter your nickname"; $("create-msg").className = "msg err"; return; }
  if (!createMaterials.length) { $("create-msg").textContent = "请上传Excel文件"; $("create-msg").className = "msg err"; return; }
  $("create-msg").textContent = ""; $("create-msg").className = "msg";
  $("btn-create-room").disabled = true;
  try {
    const r = await fetch(API + "/api/rooms", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        host_name: name, materials: createMaterials,
        column_index: Number($("create-column-select").value) || 0,
        column_name: $("create-column-select").selectedOptions[0]?.textContent || "",
        room_name: $("create-room-name").value.trim(),
        admin_password: $("create-admin-password").value.trim()
      })
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.message || "Create failed");
        enterRoom(data.room.code, name, true);
  } catch(err) { $("create-msg").textContent = err.message; $("create-msg").className = "msg err"; $("btn-create-room").disabled = false; }
};

// ====== Join Room ======
$("join-code").oninput = (e) => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,""); };
$("btn-join-room").onclick = async () => {
  const code = $("join-code").value.trim().toUpperCase();
  const name = $("join-name").value.trim();
  if (!code || code.length < 4) { $("join-msg").textContent = "Enter valid room code"; $("join-msg").className = "msg err"; return; }
  if (!name) { $("join-msg").textContent = "Enter your nickname"; $("join-msg").className = "msg err"; return; }
  $("join-msg").textContent = "Joining..."; $("join-msg").className = "msg";
  try {
    const r = await fetch(API + "/api/rooms/" + code + "/join", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name })
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.message || "Join failed");
    state.isAdmin = false;
    enterRoom(data.room.code, name, false);
  } catch(err) { $("join-msg").textContent = err.message; $("join-msg").className = "msg err"; }
};

// ====== Enter / Leave Room ======
function enterRoom(code, name, isHost) {
  state.roomCode = code; state.myName = name; state.isHost = isHost;
  state.prevRoundsLen = 0;
  $("join-code").value = ""; $("join-name").value = ""; $("join-msg").textContent = ""; $("join-msg").className = "msg";
  $("create-msg").textContent = ""; $("create-msg").className = "msg";
  showView("room"); refreshRoom(); startPolling();
  playJoinSound(); showToast("Welcome!", "success");
}

$("btn-leave").onclick = async () => {
  const code = state.roomCode;
  const name = state.myName;
  try {
    if (code && name) {
      await fetch(API + "/api/rooms/" + code + "/leave", { method: "POST", headers: {"Content-Type":"application/json"}, body: JSON.stringify({ name }) });
    }
  } catch(e) {}
  stopPolling();
  state.roomCode = null; state.myName = null; state.isHost = false; state.isAdmin = false; state.roomData = null;
  showView("home");
};

// ====== Admin Login ======
$("btn-admin-login").onclick = () => {
  $("admin-modal").style.display = "flex";
  $("admin-password-input").focus();
};
$("btn-admin-cancel").onclick = () => {
  $("admin-modal").style.display = "none";
  $("admin-password-input").value = "";
  $("admin-msg").textContent = ""; $("admin-msg").className = "msg";
};
$("btn-admin-confirm").onclick = async () => {
  const pw = $("admin-password-input").value.trim();
  if (!pw) { $("admin-msg").textContent = "Enter admin password"; $("admin-msg").className = "msg err"; return; }
  try {
    const r = await fetch(API + "/api/rooms/" + state.roomCode + "/admin-login", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw })
    });
    const data = await r.json();
    if (!data.ok) throw new Error(data.message || "Wrong password");
    state.isAdmin = true;
    $("admin-modal").style.display = "none";
    $("admin-password-input").value = "";
    $("admin-msg").textContent = ""; $("admin-msg").className = "msg";
    $("btn-admin-login").style.display = "none";
    showToast("Admin login success", "success");
    renderRoom();
  } catch(err) { $("admin-msg").textContent = err.message; $("admin-msg").className = "msg err"; }
};
$("admin-password-input").onkeydown = (e) => { if (e.key === "Enter") $("btn-admin-confirm").click(); };

// ====== Room Refresh ======
async function refreshRoom() {
  if (!state.roomCode) return;
  try {
    const adminPw = state.isAdmin ? (localStorage.getItem("admin_" + state.roomCode) || "") : "";
    const url = API + "/api/rooms/" + state.roomCode + "?name=" + encodeURIComponent(state.myName || "");
    const r = await fetch(url, { headers: adminPw ? { "x-admin-password": adminPw } : {} });
    const data = await r.json();
    if (!r.ok) throw new Error(data.message);
    const prevLen = state.prevRoundsLen;
    state.roomData = data;
    state.prevRoundsLen = (data.rounds && data.rounds.length) || 0;
    if (prevLen > 0 && state.prevRoundsLen > prevLen) {
      const latest = data.rounds[0];
      const myR = latest.results?.find(x => x.name === state.myName);
      if (myR && myR.is_blank) { playBlankSound(); } else { playDrawSound(); }
    }
    renderRoom();
  } catch(err) { console.error("refreshRoom:", err); }
}

function renderRoom() {
  const d = state.roomData; if (!d) return;
  const room = d.room;
  $("room-title").textContent = room.name || "Room";
  $("room-code-display").textContent = room.code;

  // Copy button
  let copyBtn = document.querySelector(".copy-btn");
  if (!copyBtn) {
    copyBtn = document.createElement("button");
    copyBtn.className = "copy-btn"; copyBtn.innerHTML = "📋 Copy";
    copyBtn.onclick = async () => { await copyText(room.code); copyBtn.classList.add("copied"); copyBtn.innerHTML = "✅ Copied"; setTimeout(()=>{copyBtn.classList.remove("copied"); copyBtn.innerHTML = "📋 Copy";},2000); };
    $("room-code-display").parentNode.insertBefore(copyBtn, $("room-code-display").nextSibling);
  }

  // Members
  $("member-count").textContent = d.members.length;
  const memberList = $("member-list"); memberList.innerHTML = "";
  d.members.forEach(m => {
    const li = document.createElement("li");
    li.innerHTML = m + (m === room.host_name ? ' <span class="tag">Host</span>' : "") + (m === state.myName ? " ← You" : "");
    memberList.appendChild(li);
  });

  // Stats
  $("total-materials").textContent = d.total_materials;
  $("available-materials").textContent = d.available_materials;

  // Controls
  $("host-controls").style.display = state.isHost ? "block" : "none";
  $("btn-admin-login").style.display = (state.isAdmin || !d.room.has_admin_password) ? "none" : "inline-flex";
  $("admin-badge").style.display = state.isAdmin ? "inline-block" : "none";

  // Current round (only show rounds created after the latest reset)
  const latestRound = d.rounds && d.rounds[0];
  if (latestRound && (latestRound.round_num || 0) > (d.room.reset_round_num || 0)) {
    renderCurrentRound(latestRound);
  } else {
    $("current-round").style.display = "none";
  }

  // History
  renderHistory(d.rounds);
}

function renderCurrentRound(latestRound) {
  $("current-round").style.display = "block";

  // Non-admin: only show OWN result
  if (!state.isAdmin) {
    $("round-summary").textContent = "Round " + latestRound.round_num;
    document.querySelector("#result-table").style.display = "none";
    const myResult = latestRound.results.find(r => r.name === state.myName);
    const myEl = $("my-result");
    if (myResult) {
      if (myResult.is_blank) {
        myEl.innerHTML = '<i class="fa-solid fa-ghost"></i> You are BLANK!';
        myEl.className = "my-result blank";
      } else {
        myEl.innerHTML = '<i class="fa-solid fa-star"></i> Your word: <strong>' + myResult.result + '</strong>';
        myEl.className = "my-result content";
      }
    }
    return;
  }

  // Admin: full view
  $("round-summary").textContent = "Round " + latestRound.round_num + " · " + latestRound.material_text + " | Blank: " + latestRound.blank_member;
  document.querySelector("#result-table").style.display = "";
  const tbody = document.querySelector("#result-table tbody"); tbody.innerHTML = "";
  latestRound.results.forEach(r => {
    const tr = document.createElement("tr");
    const tdName = document.createElement("td"); tdName.textContent = r.name;
    const tdResult = document.createElement("td"); tdResult.textContent = r.result;
    tdResult.className = r.is_blank ? "result-blank" : "result-content";
    tr.appendChild(tdName); tr.appendChild(tdResult); tbody.appendChild(tr);
  });
  const myResult = latestRound.results.find(r => r.name === state.myName);
  const myEl = $("my-result");
  if (myResult) {
    if (myResult.is_blank) { myEl.textContent = "😶 You are blank"; myEl.className = "my-result blank"; }
    else { myEl.textContent = "🎉 Your result: " + myResult.result; myEl.className = "my-result content"; }
  } else { myEl.textContent = ""; myEl.className = "my-result"; }
}

function renderHistory(rounds) {
  const list = $("history-list"); const empty = $("history-empty"); list.innerHTML = "";
  if (!rounds || rounds.length === 0) { empty.style.display = "block"; return; }
  empty.style.display = "none";

  // Non-admin: only own results
  if (!state.isAdmin) {
    rounds.forEach(r => {
      const myR = r.results?.find(x => x.name === state.myName);
      if (myR) {
        const li = document.createElement("li");
        li.textContent = "Round " + r.round_num + " → " + (myR.is_blank ? "👻 Blank" : "🎯 " + myR.result);
        list.appendChild(li);
      }
    });
    return;
  }

  // Admin: full history
  rounds.forEach(r => {
    const li = document.createElement("li");
    const myR = r.results?.find(x => x.name === state.myName);
    const myTag = myR ? (myR.is_blank ? " [You: Blank]" : " [You: " + myR.result + "]") : "";
    li.textContent = "Round " + r.round_num + " · " + r.material_text + " · Blank:" + r.blank_member + myTag;
    list.appendChild(li);
  });
}

// ====== Admin Login ======
$("btn-admin-login").onclick = () => {
  $("admin-modal").style.display = "flex";
  $("admin-password-input").value = "";
  $("admin-msg").textContent = "";
  $("admin-msg").className = "msg";
  $("admin-password-input").focus();
};

$("btn-admin-cancel").onclick = () => {
  $("admin-modal").style.display = "none";
};

$("admin-password-input").onkeydown = (e) => {
  if (e.key === "Enter") $("btn-admin-confirm").click();
};

$("btn-admin-confirm").onclick = async () => {
  const pw = $("admin-password-input").value.trim();
  if (!pw) { $("admin-msg").textContent = "请输入密码"; $("admin-msg").className = "msg err"; return; }
  $("admin-msg").textContent = "验证中..."; $("admin-msg").className = "msg";
  try {
    const r = await fetch(API + "/api/rooms/" + state.roomCode + "/admin-login", {
      method: "POST",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify({ password: pw })
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.message || "密码错误");
    state.isAdmin = true;
    localStorage.setItem("admin_" + state.roomCode, pw);
    $("admin-modal").style.display = "none";
    showToast("管理员登录成功", "success");
    await refreshRoom();
  } catch(err) {
    $("admin-msg").textContent = err.message;
    $("admin-msg").className = "msg err";
  }
};

// ====== Draw ======
$("btn-draw").onclick = async () => {
  $("draw-msg").textContent = "Drawing..."; $("draw-msg").className = "msg"; $("btn-draw").disabled = true;
  try {
    const r = await fetch(API + "/api/rooms/" + state.roomCode + "/draw", { method: "POST", headers: {"Content-Type":"application/json"}, body: JSON.stringify({ name: state.myName }) });
    const data = await r.json();
    if (!r.ok) throw new Error(data.message || "Draw failed");
    $("draw-msg").textContent = ""; $("draw-msg").className = "msg"; $("btn-draw").disabled = false;
    showToast("Draw complete!", "success");
    await refreshRoom();
  } catch(err) { $("draw-msg").textContent = err.message; $("draw-msg").className = "msg err"; $("btn-draw").disabled = false; }
};

// ====== Reset ======
$("btn-reset").onclick = async () => {
  if (!confirm("Reset all materials?")) return;
  try {
    const r = await fetch(API + "/api/rooms/" + state.roomCode + "/reset", { method: "POST", headers: {"Content-Type":"application/json"}, body: JSON.stringify({ name: state.myName }) });
    const data = await r.json();
    if (!r.ok) throw new Error(data.message);
    $("current-round").style.display = "none";
    showToast("Materials reset", "info");
    await refreshRoom();
  } catch(err) { alert(err.message); }
};

// ====== Polling ======
function startPolling() { stopPolling(); state.pollTimer = setInterval(refreshRoom, 2000); }
function stopPolling() { if (state.pollTimer) { clearInterval(state.pollTimer); state.pollTimer = null; } }

// ====== Keyboard ======
$("join-code").onkeydown = (e) => { if (e.key === "Enter") $("btn-join-room").click(); };

// ====== Init ======
initSoundToggle();
