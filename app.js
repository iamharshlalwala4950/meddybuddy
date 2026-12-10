const STORAGE_KEY = "homeocare_patients_v1";
const DOC_PHONE_KEY = "homeocare_doctor_phone";

let patients = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
const patientModal = new bootstrap.Modal(document.getElementById("patientModal"));
const followupModal = new bootstrap.Modal(document.getElementById("followupModal"));

// Initialize App
document.addEventListener("DOMContentLoaded", () => {
  const savedDocPhone = localStorage.getItem(DOC_PHONE_KEY) || "";
  document.getElementById("doctorPhone").value = savedDocPhone;
  renderAll();
});

function saveToStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(patients));
}

function saveDoctorPhone() {
  const phone = document.getElementById("doctorPhone").value.replace(/\D/g, "");
  localStorage.setItem(DOC_PHONE_KEY, phone);
  renderTodayFollowUps();
}

// Format YYYY-MM-DD to DD-MM-YYYY
function formatDate(dateStr) {
  if (!dateStr) return "—";
  const [y, m, d] = dateStr.split("-");
  return `${d}-${m}-${y}`;
}

function getTodayISO() {
  const today = new Date();
  const offset = today.getTimezoneOffset();
  const local = new Date(today.getTime() - offset * 60 * 1000);
  return local.toISOString().split("T")[0];
}

function renderAll() {
  renderPatients();
  renderTodayFollowUps();
  document.getElementById("totalPatientsCount").textContent = patients.length;
}

// Render Today's Follow-Ups & WhatsApp Links
function renderTodayFollowUps() {
  const today = getTodayISO();
  document.getElementById("todayDateBadge").textContent = formatDate(today);

  const dueToday = patients.filter((p) => p.nextFollowUp === today);
  document.getElementById("todayFollowupsCount").textContent = dueToday.length;

  const panel = document.getElementById("todayPanel");
  const list = document.getElementById("todayFollowupsList");

  if (dueToday.length === 0) {
    panel.classList.add("d-none");
    return;
  }

  panel.classList.remove("d-none");
  const docPhone = localStorage.getItem(DOC_PHONE_KEY) || "";

  list.innerHTML = dueToday
    .map((p) => {
      const lastVisit = p.visits[0] || {};
      const cleanPhone = p.phone.replace(/\D/g, "");
      const waPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;

      const patientMsg = encodeURIComponent(
        `Hello ${p.name}, this is a gentle reminder for your Homeopathy follow-up appointment today (${formatDate(today)}). Please reply to confirm your visit.`
      );
      const docMsg = encodeURIComponent(
        `Follow-Up Reminder: ${p.name} (${p.phone}) is scheduled for today (${formatDate(today)}). Last remedy: ${lastVisit.remedy || "N/A"}.`
      );

      const docBtn = docPhone
        ? `<a href="https://wa.me/${docPhone}?text=${docMsg}" target="_blank" class="btn btn-outline-success btn-sm"><i class="bi bi-whatsapp"></i> Doctor</a>`
        : `<button class="btn btn-outline-secondary btn-sm" disabled title="Add Doctor's number above">Doctor</button>`;

      return `
        <tr>
          <td class="fw-medium">${p.name}</td>
          <td>${p.phone}</td>
          <td><span class="badge bg-light text-dark border">${lastVisit.remedy || "Initial"}</span></td>
          <td class="text-end">
            <div class="btn-group btn-group-sm">
              <a href="https://wa.me/${waPhone}?text=${patientMsg}" target="_blank" class="btn btn-success btn-sm">
                <i class="bi bi-whatsapp"></i> Patient
              </a>
              ${docBtn}
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
}

// Render Main Patient Table
function renderPatients() {
  const query = document.getElementById("searchInput").value.toLowerCase();
  const tbody = document.getElementById("patientsTableBody");
  const emptyState = document.getElementById("emptyState");

  const filtered = patients.filter(
    (p) => p.name.toLowerCase().includes(query) || p.phone.includes(query)
  );

  if (filtered.length === 0) {
    tbody.innerHTML = "";
    emptyState.classList.remove("d-none");
    return;
  }

  emptyState.classList.add("d-none");
  tbody.innerHTML = filtered
    .map(
      (p) => `
      <tr>
        <td>
          <div class="fw-semibold">${p.name}</div>
          <small class="text-muted">${p.age} yrs • ${p.gender}</small>
        </td>
        <td>${p.phone}</td>
        <td class="text-truncate" style="max-width: 220px;" title="${p.complaint}">${p.complaint}</td>
        <td>
          ${
            p.nextFollowUp
              ? `<span class="badge bg-teal-subtle text-teal">${formatDate(p.nextFollowUp)}</span>`
              : `<span class="text-muted small">Not set</span>`
          }
        </td>
        <td class="text-end">
          <div class="btn-group btn-group-sm">
            <button class="btn btn-outline-primary" onclick="openFollowUpModal('${p.id}')" title="History & Follow-Up">
              <i class="bi bi-clock-history"></i> Follow-Up
            </button>
            <button class="btn btn-outline-secondary" onclick="openEditModal('${p.id}')" title="Edit">
              <i class="bi bi-pencil"></i>
            </button>
            <button class="btn btn-outline-danger" onclick="deletePatient('${p.id}')" title="Delete">
              <i class="bi bi-trash"></i>
            </button>
          </div>
        </td>
      </tr>
    `
    )
    .join("");
}

// Add / Edit Patient
function openAddModal() {
  document.getElementById("patientForm").reset();
  document.getElementById("editPatientId").value = "";
  document.getElementById("patientModalTitle").textContent = "Add New Patient";
}

function openEditModal(id) {
  const p = patients.find((item) => item.id === id);
  if (!p) return;

  document.getElementById("editPatientId").value = p.id;
  document.getElementById("pName").value = p.name;
  document.getElementById("pAge").value = p.age;
  document.getElementById("pGender").value = p.gender;
  document.getElementById("pPhone").value = p.phone;
  document.getElementById("pComplaint").value = p.complaint;
  document.getElementById("pRemedy").value = p.visits[0]?.remedy || "";
  document.getElementById("pFollowUp").value = p.nextFollowUp || "";

  document.getElementById("patientModalTitle").textContent = "Edit Patient Record";
  patientModal.show();
}

function savePatient(e) {
  e.preventDefault();
  const id = document.getElementById("editPatientId").value;
  const name = document.getElementById("pName").value.trim();
  const age = document.getElementById("pAge").value;
  const gender = document.getElementById("pGender").value;
  const phone = document.getElementById("pPhone").value.trim();
  const complaint = document.getElementById("pComplaint").value.trim();
  const remedy = document.getElementById("pRemedy").value.trim();
  const nextFollowUp = document.getElementById("pFollowUp").value;

  if (id) {
    const idx = patients.findIndex((p) => p.id === id);
    if (idx !== -1) {
      patients[idx] = { ...patients[idx], name, age, gender, phone, complaint, nextFollowUp };
    }
  } else {
    const newPatient = {
      id: Date.now().toString(),
      name,
      age,
      gender,
      phone,
      complaint,
      nextFollowUp,
      visits: remedy
        ? [{ date: getTodayISO(), remedy, notes: "Initial consultation", fees: "" }]
        : [],
    };
    patients.unshift(newPatient);
  }

  saveToStorage();
  renderAll();
  patientModal.hide();
}

function deletePatient(id) {
  if (!confirm("Are you sure you want to delete this patient record?")) return;
  patients = patients.filter((p) => p.id !== id);
  saveToStorage();
  renderAll();
}

// Follow-Up History & New Entry
function openFollowUpModal(id) {
  const p = patients.find((item) => item.id === id);
  if (!p) return;

  document.getElementById("fPatientId").value = p.id;
  document.getElementById("fPatientName").textContent = p.name;
  document.getElementById("fPatientMeta").textContent = `${p.age} yrs • ${p.phone} • ${p.complaint}`;
  document.getElementById("fDate").value = getTodayISO();
  document.getElementById("fRemedy").value = "";
  document.getElementById("fFees").value = "";
  document.getElementById("fNotes").value = "";
  document.getElementById("fNextDate").value = "";

  renderVisitsHistory(p);
  followupModal.show();
}

function renderVisitsHistory(patient) {
  const container = document.getElementById("visitsHistoryList");
  if (!patient.visits || patient.visits.length === 0) {
    container.innerHTML = `<p class="text-muted small">No follow-up visits recorded yet.</p>`;
    return;
  }

  container.innerHTML = patient.visits
    .map(
      (v) => `
      <div class="card border-0 shadow-sm visit-card p-3">
        <div class="d-flex justify-content-between align-items-center mb-1">
          <span class="fw-semibold text-teal">${formatDate(v.date)}</span>
          <div>
            <span class="badge bg-light text-dark border me-1">${v.remedy}</span>
            ${v.fees ? `<span class="badge bg-success-subtle text-success">Rs ${v.fees}</span>` : ""}
          </div>
        </div>
        <p class="mb-0 small text-secondary">${v.notes}</p>
      </div>
    `
    )
    .join("");
}

function addFollowUp(e) {
  e.preventDefault();
  const id = document.getElementById("fPatientId").value;
  const p = patients.find((item) => item.id === id);
  if (!p) return;

  const visit = {
    date: document.getElementById("fDate").value,
    remedy: document.getElementById("fRemedy").value.trim(),
    fees: document.getElementById("fFees").value.trim(),
    notes: document.getElementById("fNotes").value.trim(),
  };

  p.visits.unshift(visit);
  const nextDate = document.getElementById("fNextDate").value;
  if (nextDate) {
    p.nextFollowUp = nextDate;
  }

  saveToStorage();
  renderAll();
  renderVisitsHistory(p);
  document.getElementById("followupForm").reset();
  document.getElementById("fDate").value = getTodayISO();
}

// Export JSON Backup
function exportData() {
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(patients, null, 2));
  const dlAnchor = document.createElement("a");
  dlAnchor.setAttribute("href", dataStr);
  dlAnchor.setAttribute("download", `homeocare_backup_${getTodayISO()}.json`);
  document.body.appendChild(dlAnchor);
  dlAnchor.click();
  dlAnchor.remove();
}