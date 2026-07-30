// 抽签工具 - 云端联机版前端
const API = ""; // 同源 API

// ====== 状态管理 ======
const state = {
  view: "home",
  roomCode: null,
  myName: null,
  isHost: false,
  roomData: null,
  excelData: null,
  pollTimer: null
};

// ====== DOM 引用 ======
const $ = (id) => document.getElementById(id);

// ====== 视图切换 ======
function showView(name) {
  ["home", "create", "join", "room"].forEach(v => {
    const el = $("view-" + v);
    if (el) el.style.display = v === name ? "block" : "none";
  });
  state.view = name;
}

// ====== 首页 ======
$("btn-create").onclick = () => showView("create");
$("btn-join").onclick = () => {
  showView("join");
  $("join-code").focus();
};
$("btn-back-create").onclick = () => showView("home");
$("btn-back-join").onclick = () => showView("home");

// ====== 创建房间 - Excel 处理 ======
let createMaterials = [];

$("create-file").onchange = async (e) => {
  const file = e.target.files?.[0];
  const info = $("create-file-info");
  if (!file) { info.textContent = ""; return; }
  if (!/\.xlsx?$/i.test(file.name)) {
    info.textContent = "请上传 .xlsx 或 .xls 文件";
    info.className = "info error";
    return;
  }
  info.textContent = "正在读取...";
  info.className = "info";

  try {
    const data = await file.arrayBuffer();
    const wb = XLSX.read(data, { type: "array" });
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 });
    if (!rows.length) { info.textContent = "工作表为空"; info.className = "info error"; return; }

    const header = rows[0];
    const dataRows = rows.slice(1);
    state.excelData = { header, dataRows };

    const sel = $("create-column-select");
    sel.innerHTML = "";
    header.forEach((h, i) => {
      const opt = document.createElement("option");
      opt.value = i;
      opt.textContent = h ? String(h) : "列 " + (i + 1);
      sel.appendChild(opt);
    });

    $("create-column-section").style.display = "block";
    updateCreateMaterials();
    info.textContent = "已读取工作表，共 " + dataRows.length + " 条数据";
    info.className = "info";
  } catch (err) {
    info.textContent = "读取 Excel 失败";
    info.className = "info error";
  }
};

$("create-column-select").onchange = () => updateCreateMaterials();

function updateCreateMaterials() {
  if (!state.excelData) return;
  const colIdx = Number($("create-column-select").value) || 0;
  createMaterials = state.excelData.dataRows
    .map(r => r[colIdx])
    .filter(v => v != null && String(v).trim() !== "")
    .map(v => String(v).trim());
  $("create-material-count").textContent = createMaterials.length;
  $("btn-create-room").disabled = createMaterials.length === 0;
}

// ====== 创建房间 ======
$("btn-create-room").onclick = async () => {
  const name = $("create-name").value.trim();
  if (!name) { $("create-msg").textContent = "请输入你的昵称"; $("create-msg").className = "msg err"; return; }
  if (!createMaterials.length) { $("create-msg").textContent = "请上传 Excel 文件"; $("create-msg").className = "msg err"; return; }

  $("create-msg").textContent = "正在创建...";
  $("create-msg").className = "msg";
  $("btn-create-room").disabled = true;

  try {
    const r = await fetch(API + "/api/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        host_name: name,
        materials: createMaterials,
        column_index: Number($("create-column-select").value) || 0,
        column_name: $("create-column-select").selectedOptions[0]?.textContent || "",
        room_name: $("create-room-name").value.trim()
      })
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.message || "创建失败");

    enterRoom(data.room.code, name, true);
  } catch (err) {
    $("create-msg").textContent = err.message;
    $("create-msg").className = "msg err";
    $("btn-create-room").disabled = false;
  }
};

// ====== 加入房间 ======
$("join-code").oninput = (e) => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,""); };

$("btn-join-room").onclick = async () => {
  const code = $("join-code").value.trim().toUpperCase();
  const name = $("join-name").value.trim();
  if (!code || code.length < 4) { $("join-msg").textContent = "请输入有效的房间号"; $("join-msg").className = "msg err"; return; }
  if (!name) { $("join-msg").textContent = "请输入你的昵称"; $("join-msg").className = "msg err"; return; }

  $("join-msg").textContent = "正在加入...";
  $("join-msg").className = "msg";

  try {
    const r = await fetch(API + "/api/rooms/" + code + "/join", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name })
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.message || "加入失败");

    enterRoom(data.room.code, name, false);
  } catch (err) {
    $("join-msg").textContent = err.message;
    $("join-msg").className = "msg err";
  }
};

// ====== 进入房间 ======
function enterRoom(code, name, isHost) {
  state.roomCode = code;
  state.myName = name;
  state.isHost = isHost;
  showView("room");
  refreshRoom();
  startPolling();
}

// ====== 离开房间 ======
$("btn-leave").onclick = () => {
  stopPolling();
  state.roomCode = null;
  state.myName = null;
  state.isHost = false;
  state.roomData = null;
  showView("home");
};

// ====== 房间数据刷新 ======
async function refreshRoom() {
  if (!state.roomCode) return;
  try {
    const r = await fetch(API + "/api/rooms/" + state.roomCode);
    const data = await r.json();
    if (!r.ok) throw new Error(data.message);
    state.roomData = data;
    renderRoom();
  } catch (err) {
    console.error("refreshRoom:", err);
  }
}

function renderRoom() {
  const d = state.roomData;
  if (!d) return;

  const room = d.room;
  $("room-title").textContent = room.name || "抽签房间";
  $("room-code-display").textContent = room.code;

  // 成员列表
  $("member-count").textContent = d.members.length;
  const memberList = $("member-list");
  memberList.innerHTML = "";
  d.members.forEach(m => {
    const li = document.createElement("li");
    li.textContent = m + (m === room.host_name ? " (房主)" : "") + (m === state.myName ? " ← 你" : "");
    memberList.appendChild(li);
  });

  // 素材统计
  $("total-materials").textContent = d.total_materials;
  $("available-materials").textContent = d.available_materials;

  // 房主控制
  $("host-controls").style.display = state.isHost ? "block" : "none";

  // 当前轮次
  if (d.rounds && d.rounds.length > 0) {
    renderCurrentRound(d.rounds[0]);
  }

  // 历史
  renderHistory(d.rounds);
}

function renderCurrentRound(latestRound) {
  $("current-round").style.display = "block";
  $("round-summary").textContent = "第 " + latestRound.round_num + " 轮：" + latestRound.material_text + " ｜ 白板：" + latestRound.blank_member;

  const tbody = document.querySelector("#result-table tbody");
  tbody.innerHTML = "";
  latestRound.results.forEach(r => {
    const tr = document.createElement("tr");
    const tdName = document.createElement("td");
    tdName.textContent = r.name;
    const tdResult = document.createElement("td");
    tdResult.textContent = r.result;
    tdResult.className = r.is_blank ? "result-blank" : "result-content";
    tr.appendChild(tdName);
    tr.appendChild(tdResult);
    tbody.appendChild(tr);
  });

  // "我的结果"高亮
  const myResult = latestRound.results.find(r => r.name === state.myName);
  const myEl = $("my-result");
  if (myResult) {
    if (myResult.is_blank) {
      myEl.textContent = "😶 你是白板";
      myEl.className = "my-result blank";
    } else {
      myEl.textContent = "🎉 你的结果：" + myResult.result;
      myEl.className = "my-result content";
    }
  } else {
    myEl.textContent = "";
    myEl.className = "my-result";
  }

  // 隐藏房主控制（抽完后）
  if (latestRound.results.some(r => r.name === state.myName)) {
    // 已经展示结果了
  }
}

function renderHistory(rounds) {
  const list = $("history-list");
  const empty = $("history-empty");
  list.innerHTML = "";
  if (!rounds || rounds.length === 0) {
    empty.style.display = "block";
    return;
  }
  empty.style.display = "none";
  rounds.forEach(r => {
    const li = document.createElement("li");
    const myR = r.results?.find(x => x.name === state.myName);
    const myTag = myR ? (myR.is_blank ? " [你: 白板]" : " [你: " + myR.result + "]") : "";
    li.textContent = "第" + r.round_num + "轮 · " + r.material_text + " · 白板:" + r.blank_member + myTag;
    list.appendChild(li);
  });
}

// ====== 抽签 ======
$("btn-draw").onclick = async () => {
  $("draw-msg").textContent = "抽签中...";
  $("draw-msg").className = "msg";
  $("btn-draw").disabled = true;

  try {
    const r = await fetch(API + "/api/rooms/" + state.roomCode + "/draw", {
      method: "POST",
      headers: { "Content-Type": "application/json" }
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.message || "抽签失败");

    $("draw-msg").textContent = "";
    $("draw-msg").className = "msg";
    $("btn-draw").disabled = false;
    await refreshRoom();
  } catch (err) {
    $("draw-msg").textContent = err.message;
    $("draw-msg").className = "msg err";
    $("btn-draw").disabled = false;
  }
};

// ====== 重置 ======
$("btn-reset").onclick = async () => {
  if (!confirm("确定重置所有素材？重置后所有素材可重新抽取。")) return;

  try {
    const r = await fetch(API + "/api/rooms/" + state.roomCode + "/reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" }
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.message);
    $("current-round").style.display = "none";
    await refreshRoom();
  } catch (err) {
    alert(err.message);
  }
};

// ====== 轮询 ======
function startPolling() {
  stopPolling();
  state.pollTimer = setInterval(refreshRoom, 2000);
}

function stopPolling() {
  if (state.pollTimer) { clearInterval(state.pollTimer); state.pollTimer = null; }
}

// ====== 键盘快捷键 ======
$("join-code").onkeydown = (e) => { if (e.key === "Enter") $("btn-join-room").click(); };
