// 群组抽签模式一（HTML 演示版）：
// 每轮：随机 1 人白板，其余所有人 = 同一条 Excel 内容（不重复使用）

const fileInput = document.getElementById("file-input");
const fileInfo = document.getElementById("file-info");
const totalMaterialsSpan = document.getElementById("total-materials");
const remainingMaterialsSpan = document.getElementById("remaining-materials");

const memberNamesTextarea = document.getElementById("member-names");
const memberCountSpan = document.getElementById("member-count");

const btnStartRound = document.getElementById("btn-start-round");
const btnResetMaterials = document.getElementById("btn-reset-materials");

const roundSummaryDiv = document.getElementById("round-summary");
const currentTableBody = document.querySelector("#current-table tbody");
const historyList = document.getElementById("history-list");

let materialsAll = []; // 全部素材
let materialsPool = []; // 当前还可抽的素材
let roundIndex = 0;

function updateMaterialsCount() {
  totalMaterialsSpan.textContent = materialsAll.length;
  remainingMaterialsSpan.textContent = materialsPool.length;
}

function parseMembers() {
  const raw = memberNamesTextarea.value || "";
  const members = raw
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  memberCountSpan.textContent = members.length;
  return members;
}

memberNamesTextarea.addEventListener("input", () => {
  parseMembers();
});

function setFileInfo(msg, isError = false) {
  fileInfo.textContent = msg;
  fileInfo.className = "info" + (isError ? " error" : "");
}

function renderCurrentTable(members, blankName, materialText) {
  currentTableBody.innerHTML = "";
  if (!members.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 2;
    td.className = "placeholder-cell";
    td.textContent = "暂无成员。";
    tr.appendChild(td);
    currentTableBody.appendChild(tr);
    return;
  }

  members.forEach((name) => {
    const tr = document.createElement("tr");
    const tdName = document.createElement("td");
    tdName.textContent = name;
    const tdResult = document.createElement("td");
    if (name === blankName) {
      tdResult.textContent = "白板 / 免签";
      tdResult.className = "result-blank";
    } else {
      tdResult.textContent = materialText;
    }
    tr.appendChild(tdName);
    tr.appendChild(tdResult);
    currentTableBody.appendChild(tr);
  });
}

function addHistoryItem(blankName, materialText) {
  roundIndex += 1;
  const li = document.createElement("li");
  li.textContent = `第 ${roundIndex} 轮：内容「${materialText}」，白板：${blankName}`;
  if (historyList.firstChild) {
    historyList.insertBefore(li, historyList.firstChild);
  } else {
    historyList.appendChild(li);
  }
}

function resetMaterials() {
  materialsPool = [...materialsAll];
  roundIndex = 0;
  historyList.innerHTML = "";
  updateMaterialsCount();
  roundSummaryDiv.textContent = "已重置素材，可以从头再次抽签。";
  roundSummaryDiv.className = "info";
  currentTableBody.innerHTML = "";
  const tr = document.createElement("tr");
  const td = document.createElement("td");
  td.colSpan = 2;
  td.className = "placeholder-cell";
  td.textContent = "已重置素材，等待下一轮抽签。";
  tr.appendChild(td);
  currentTableBody.appendChild(tr);
}

fileInput.addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (!file) {
    setFileInfo("尚未选择文件。", true);
    return;
  }

  if (!/\.xlsx?$/.test(file.name.toLowerCase())) {
    setFileInfo("请上传 .xlsx 或 .xls 格式的 Excel 文件。", true);
    return;
  }

  setFileInfo(`正在读取：${file.name} ...`);

  try {
    const data = await file.arrayBuffer();
    const workbook = XLSX.read(data, { type: "array" });
    const firstSheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[firstSheetName];

    if (!sheet) {
      setFileInfo("未能读取到工作表，请检查文件内容。", true);
      return;
    }

    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 });
    if (!rows.length) {
      setFileInfo("工作表为空，请检查文件内容。", true);
      return;
    }

    const dataRows = rows.slice(1); // 跳过表头
    const values = dataRows
      .map((row) => row[0])
      .filter((v) => v !== null && v !== undefined && String(v).trim() !== "")
      .map((v) => String(v).trim());

    materialsAll = values;
    materialsPool = [...materialsAll];
    updateMaterialsCount();

    if (!materialsAll.length) {
      setFileInfo("第一列表头下没有有效内容，请检查。", true);
    } else {
      setFileInfo(
        `已读取工作表「${firstSheetName}」，有效素材 ${materialsAll.length} 条。`
      );
    }
  } catch (e) {
    console.error(e);
    setFileInfo("读取或解析 Excel 失败，请确认文件是否正常。", true);
  }
});

btnStartRound.addEventListener("click", () => {
  const members = parseMembers();
  if (!members.length) {
    alert("请先填写至少 2 个成员。");
    return;
  }
  if (members.length < 2) {
    alert("建议至少 2 人参与，才能体现一人白板、其他同内容的效果。");
  }

  if (!materialsPool.length) {
    alert("素材已用完，请点击“重置素材”或重新上传 Excel。");
    return;
  }

  const materialIndex = Math.floor(Math.random() * materialsPool.length);
  const materialText = materialsPool.splice(materialIndex, 1)[0];

  const blankIndex = Math.floor(Math.random() * members.length);
  const blankName = members[blankIndex];

  updateMaterialsCount();
  renderCurrentTable(members, blankName, materialText);

  roundSummaryDiv.textContent = `本轮内容：「${materialText}」，白板：${blankName}`;
  roundSummaryDiv.className = "info";

  addHistoryItem(blankName, materialText);
});

btnResetMaterials.addEventListener("click", () => {
  if (!materialsAll.length) {
    alert("还没有加载任何 Excel 素材。");
    return;
  }
  resetMaterials();
});

