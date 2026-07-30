// 抽签工具逻辑

const fileInput = document.getElementById("file-input");
const fileInfo = document.getElementById("file-info");

const columnSection = document.getElementById("column-section");
const columnSelect = document.getElementById("column-select");
const totalCountSpan = document.getElementById("total-count");
const remainingCountSpan = document.getElementById("remaining-count");

const drawSection = document.getElementById("draw-section");
const drawBtn = document.getElementById("draw-btn");
const resetBtn = document.getElementById("reset-btn");
const allowDuplicateCheckbox = document.getElementById("allow-duplicate");
const currentResultDiv = document.getElementById("current-result");

const historySection = document.getElementById("history-section");
const historyList = document.getElementById("history-list");

let allItems = []; // 当前选中列的所有条目
let remainingItems = []; // 还未抽到的条目（不允许重复时使用）
let drawCount = 0;

function setCounts() {
  totalCountSpan.textContent = allItems.length;
  remainingCountSpan.textContent = remainingItems.length;
}

function showMessage(target, msg, isError = false) {
  target.textContent = msg;
  target.className = "info" + (isError ? " error" : "");
}

function renderCurrentResult(text) {
  currentResultDiv.innerHTML = "";
  const span = document.createElement("span");
  span.textContent = text;
  span.className = "value";
  currentResultDiv.appendChild(span);
}

function addHistoryItem(text) {
  const li = document.createElement("li");
  drawCount += 1;
  li.textContent = `${drawCount}. ${text}`;
  historyList.prepend(li);
}

function resetDrawState() {
  remainingItems = [...allItems];
  drawCount = 0;
  historyList.innerHTML = "";
  setCounts();
  currentResultDiv.innerHTML =
    '<span class="placeholder">已重置，点击“开始抽签”重新抽取。</span>';
}

// 处理 Excel 文件
fileInput.addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (!file) {
    showMessage(fileInfo, "尚未选择文件。", true);
    return;
  }

  if (!/\.xlsx?$/.test(file.name.toLowerCase())) {
    showMessage(fileInfo, "请上传 .xlsx 或 .xls 格式的 Excel 文件。", true);
    return;
  }

  showMessage(fileInfo, `正在读取：${file.name} ...`);

  try {
    const data = await file.arrayBuffer();
    const workbook = XLSX.read(data, { type: "array" });
    const firstSheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[firstSheetName];

    if (!sheet) {
      showMessage(fileInfo, "未能读取到工作表，请检查文件内容。", true);
      return;
    }

    // 使用 header:1 将表格转为二维数组：rows[rowIndex][colIndex]
    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 });

    if (!rows.length) {
      showMessage(fileInfo, "工作表为空，请检查文件内容。", true);
      return;
    }

    // 第一行作为表头
    const headerRow = rows[0];
    const dataRows = rows.slice(1);

    if (!headerRow || !headerRow.length) {
      showMessage(fileInfo, "第一行表头为空，请在第一行设置列名。", true);
      return;
    }

    // 填充列下拉框
    columnSelect.innerHTML = "";
    headerRow.forEach((name, index) => {
      const option = document.createElement("option");
      const label = name ? String(name) : `列 ${index + 1}`;
      option.value = String(index);
      option.textContent = label;
      columnSelect.appendChild(option);
    });

    // 保存行数据到全局（用于后续按列抽取）
    columnSection.dataset.rows = JSON.stringify(dataRows);

    columnSection.style.display = "block";
    drawSection.style.display = "none";
    historySection.style.display = "none";

    showMessage(
      fileInfo,
      `已读取工作表「${firstSheetName}」，共 ${dataRows.length} 条数据。`
    );

    // 默认选中第一列并初始化数据
    initColumnData();
  } catch (error) {
    console.error(error);
    showMessage(fileInfo, "读取 Excel 失败，请确认文件是否正常。", true);
  }
});

// 根据当前选中的列初始化 allItems 和 remainingItems
function initColumnData() {
  const rowsJson = columnSection.dataset.rows;
  if (!rowsJson) return;

  let dataRows = [];
  try {
    dataRows = JSON.parse(rowsJson);
  } catch {
    showMessage(fileInfo, "内部错误：无法解析数据。", true);
    return;
  }

  const colIndex = Number(columnSelect.value) || 0;

  allItems = dataRows
    .map((row) => row[colIndex])
    .filter((v) => v !== null && v !== undefined && String(v).trim() !== "")
    .map((v) => String(v).trim());

  if (!allItems.length) {
    showMessage(
      fileInfo,
      "当前选择的列没有有效数据，请尝试选择其他列。",
      true
    );
    drawSection.style.display = "none";
    historySection.style.display = "none";
    totalCountSpan.textContent = "0";
    remainingCountSpan.textContent = "0";
    return;
  }

  remainingItems = [...allItems];
  setCounts();
  drawSection.style.display = "block";
  historySection.style.display = "block";
  currentResultDiv.innerHTML =
    '<span class="placeholder">数据已加载，点击“开始抽签”。</span>';
  historyList.innerHTML = "";
  drawCount = 0;
}

columnSelect.addEventListener("change", () => {
  initColumnData();
});

// 抽签按钮
drawBtn.addEventListener("click", () => {
  if (!allItems.length) {
    alert("请先上传 Excel 并选择正确的列。");
    return;
  }

  const allowDuplicate = allowDuplicateCheckbox.checked;

  if (!allowDuplicate) {
    if (!remainingItems.length) {
      renderCurrentResult("所有条目都已经抽完啦！");
      return;
    }

    const idx = Math.floor(Math.random() * remainingItems.length);
    const picked = remainingItems.splice(idx, 1)[0];
    renderCurrentResult(picked);
    addHistoryItem(picked);
    setCounts();
  } else {
    const idx = Math.floor(Math.random() * allItems.length);
    const picked = allItems[idx];
    renderCurrentResult(picked);
    addHistoryItem(picked);
    // 允许重复时，remainingItems 不变，只更新显示
  }
});

// 重置按钮：重新洗牌
resetBtn.addEventListener("click", () => {
  if (!allItems.length) return;
  resetDrawState();
});

