
const $ = id => document.getElementById(id);

const STORAGE_KEY = "worktime_ot_records";
const SETTINGS_KEY = "worktime_ot_settings";

let records = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
let settings = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{"start":"08:30","end":"17:30"}');
let editingDate = null;

// Initialize
const today = new Date();
const todayString = [
  today.getFullYear(),
  String(today.getMonth() + 1).padStart(2, "0"),
  String(today.getDate()).padStart(2, "0")
].join("-");

$("workDate").value = todayString;
$("monthFilter").value = todayString.slice(0, 7);

$("standardStart").value = settings.start;
$("standardEnd").value = settings.end;

// Save data
function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

// Convert time to minutes
function timeToMinutes(time) {
  if (!time) return 0;
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

// Calculate work hours
function calculateWork() {
  const start = timeToMinutes($("startTime").value);
  const end = timeToMinutes($("endTime").value);
  const breakMinutes = Number($("breakTime").value) || 0;

  let duration = end - start;

  // Support overnight shifts
  if (duration < 0) duration += 1440;

  const workMinutes = Math.max(0, duration - breakMinutes);

  $("calculatedWork").textContent =
    (workMinutes / 60).toFixed(2) + " နာရီ";

  return workMinutes / 60;
}

// Recalculate when time changes
["startTime", "endTime", "breakTime"].forEach(id => {
  $(id).addEventListener("input", calculateWork);
});

// Get monthly records
function getMonthlyRecords() {
  const month = $("monthFilter").value;

  return records
    .filter(r => r.date.startsWith(month))
    .sort((a, b) => b.date.localeCompare(a.date));
}

// Display summary
function renderSummary() {
  const list = getMonthlyRecords();

  const workRecords = list.filter(r => r.status === "work");

  const totalWork = workRecords.reduce(
    (sum, r) => sum + r.workHours, 0
  );

  const total15 = list.reduce((s, r) => s + r.ot15, 0);
  const total2 = list.reduce((s, r) => s + r.ot2, 0);
  const total3 = list.reduce((s, r) => s + r.ot3, 0);

  const totalOT = total15 + total2 + total3;

  $("workDays").textContent = workRecords.length;
  $("totalWork").textContent = totalWork.toFixed(1);
  $("totalOT").textContent = totalOT.toFixed(1);

  $("averageWork").textContent =
    workRecords.length
      ? (totalWork / workRecords.length).toFixed(1)
      : "0.0";

  $("ot15").textContent = total15.toFixed(1) + " နာရီ";
  $("ot2").textContent = total2.toFixed(1) + " နာရီ";
  $("ot3").textContent = total3.toFixed(1) + " နာရီ";
}

// Display records
function renderRecords() {
  const list = getMonthlyRecords();
  const container = $("recordsList");

  if (!list.length) {
    container.innerHTML =
      '<div class="empty">📭 ဒီလအတွက် မှတ်တမ်းမရှိသေးပါ</div>';
    return;
  }

  const statuses = {
    work: "အလုပ်ဆင်း",
    leave: "ခွင့်ယူ",
    holiday: "နားရက်",
    absent: "ပျက်ကွက်"
  };

  container.innerHTML = list.map(r => `
    <div class="record">
      <div class="record-top">
        <span class="record-date">${r.date}</span>
        <span class="record-status">
          ${statuses[r.status] || r.status}
        </span>
      </div>

      <div class="record-details">
        <div>ဝင်ချိန်<br><strong>${r.start || "--:--"}</strong></div>
        <div>ဆင်းချိန်<br><strong>${r.end || "--:--"}</strong></div>
        <div>အလုပ်ချိန်<br><strong>${r.workHours.toFixed(2)} နာရီ</strong></div>
        <div>နားချိန်<br><strong>${r.breakTime} မိနစ်</strong></div>
        <div>OT 1.5x<br><strong>${r.ot15} နာရီ</strong></div>
        <div>OT 2x<br><strong>${r.ot2} နာရီ</strong></div>
        <div>OT 3x<br><strong>${r.ot3} နာရီ</strong></div>
        <div>OT စုစုပေါင်း<br><strong>${(r.ot15+r.ot2+r.ot3).toFixed(1)} နာရီ</strong></div>
      </div>

      ${r.note ? `<p style="margin-top:12px;color:#9fb3c8;font-size:13px;">မှတ်ချက်: ${escapeHTML(r.note)}</p>` : ""}

      <div class="record-actions">
        <button class="edit-btn" onclick="editRecord('${r.date}')">
          ပြင်ဆင်မည်
        </button>
        <button class="delete-btn" onclick="deleteRecord('${r.date}')">
          ဖျက်မည်
        </button>
      </div>
    </div>
  `).join("");
}

// Protect displayed text
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

// Save record
$("workForm").addEventListener("submit", function(e) {
  e.preventDefault();

  const date = $("workDate").value;

  if (!date) {
    alert("ရက်စွဲရွေးပေးပါ");
    return;
  }

  const status = $("status").value;
  const workHours = status === "work" ? calculateWork() : 0;

  const record = {
    date,
    start: status === "work" ? $("startTime").value : "",
    end: status === "work" ? $("endTime").value : "",
    breakTime: status === "work" ? Number($("breakTime").value) || 0 : 0,
    workHours,
    ot15: status === "work" ? Math.max(0, Number($("ot15Input").value) || 0) : 0,
    ot2: status === "work" ? Math.max(0, Number($("ot2Input").value) || 0) : 0,
    ot3: status === "work" ? Math.max(0, Number($("ot3Input").value) || 0) : 0,
    status,
    note: $("note").value.trim()
  };

  const existingIndex = records.findIndex(r => r.date === date);

  if (existingIndex !== -1 && editingDate !== date) {
    if (!confirm("ဒီရက်စွဲအတွက် မှတ်တမ်းရှိပြီးသားပါ။ အစားထိုးသိမ်းမလား?")) {
      return;
    }
  }

  if (existingIndex !== -1) {
    records[existingIndex] = record;
  } else {
    records.push(record);
  }

  saveData();
  resetForm();
  renderAll();

  alert("မှတ်တမ်း သိမ်းဆည်းပြီးပါပြီ ✅");
});

// Edit record
function editRecord(date) {
  const r = records.find(item => item.date === date);
  if (!r) return;

  editingDate = date;

  $("workDate").value = r.date;
  $("startTime").value = r.start || settings.start;
  $("endTime").value = r.end || settings.end;
  $("breakTime").value = r.breakTime;
  $("ot15Input").value = r.ot15;
  $("ot2Input").value = r.ot2;
  $("ot3Input").value = r.ot3;
  $("status").value = r.status;
  $("note").value = r.note;

  $("saveButton").textContent = "ပြင်ဆင်ပြီး သိမ်းမည်";
  $("cancelEdit").classList.remove("hidden");

  calculateWork();

  window.scrollTo({ top: 0, behavior: "smooth" });
}

// Delete record
function deleteRecord(date) {
  if (!confirm(date + " မှတ်တမ်းကို ဖျက်မှာ သေချာပါသလား?")) {
    return;
  }

  records = records.filter(r => r.date !== date);
  saveData();

  if (editingDate === date) resetForm();

  renderAll();
}

// Reset form
function resetForm() {
  editingDate = null;

  $("workForm").reset();

  $("workDate").value = todayString;
  $("startTime").value = settings.start;
  $("endTime").value = settings.end;
  $("breakTime").value = 60;

  $("ot15Input").value = 0;
  $("ot2Input").value = 0;
  $("ot3Input").value = 0;

  $("saveButton").textContent = "မှတ်တမ်းသိမ်းမည်";
  $("cancelEdit").classList.add("hidden");

  calculateWork();
}

$("cancelEdit").addEventListener("click", resetForm);

// Month filter
$("monthFilter").addEventListener("change", renderAll);

// Settings
$("saveSettings").addEventListener("click", () => {
  settings = {
    start: $("standardStart").value,
    end: $("standardEnd").value
  };

  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));

  if (!editingDate) {
    $("startTime").value = settings.start;
    $("endTime").value = settings.end;
  }

  calculateWork();
  alert("Settings သိမ်းဆည်းပြီးပါပြီ ✅");
});

// Export CSV
$("exportBtn").addEventListener("click", () => {
  const list = getMonthlyRecords();

  if (!list.length) {
    alert("ထုတ်ယူရန် မှတ်တမ်းမရှိပါ");
    return;
  }

  const headers = [
    "Date",
    "Status",
    "Start",
    "End",
    "Break Minutes",
    "Work Hours",
    "OT 1.5x",
    "OT 2x",
    "OT 3x",
    "Total OT",
    "Note"
  ];

  const rows = list.map(r => [
    r.date,
    r.status,
    r.start,
    r.end,
    r.breakTime,
    r.workHours.toFixed(2),
    r.ot15,
    r.ot2,
    r.ot3,
    (r.ot15 + r.ot2 + r.ot3).toFixed(2),
    r.note
  ]);

  const csv = [headers, ...rows]
    .map(row => row.map(value =>
      '"' + String(value ?? "").replace(/"/g, '""') + '"'
    ).join(","))
    .join("\r\n");

  const blob = new Blob(
    ["\uFEFF" + csv],
    { type: "text/csv;charset=utf-8;" }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "WorkTime_" + $("monthFilter").value + ".csv";

  link.click();
  URL.revokeObjectURL(url);
});

// Render everything
function renderAll() {
  renderSummary();
  renderRecords();
}

calculateWork();
renderAll();
