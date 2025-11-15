// -------------------- LOGIN CHECK --------------------
if (!sessionStorage.getItem("isAdminLoggedIn")) {
  window.location.href = "index.html";
}

// -------------------- LOGOUT --------------------
document.getElementById("logoutBtn").addEventListener("click", () => {
  sessionStorage.removeItem("isAdminLoggedIn");
  window.location.href = "index.html";
});

// -------------------- LOAD REPORTS --------------------
let reports = JSON.parse(localStorage.getItem("generatedReports")) || [];

const reportsTableBody = document.getElementById("reportsTableBody");

// Active filter
let activeFilter = "All";
let activeArea = "All";

// Status badge colors
function getStatusColor(status) {
  switch (status) {
    case "Pending":
      return "bg-yellow-500";
    case "In Progress":
      return "bg-blue-600";
    case "Cleared":
      return "bg-green-600";
    default:
      return "bg-gray-600";
  }
}

// -------------------- RENDER REPORTS TABLE --------------------
function loadReports() {
  reportsTableBody.innerHTML = "";

  if (reports.length === 0) {
    reportsTableBody.innerHTML = `
      <tr>
        <td colspan="7" class="text-center p-4 text-gray-500">No reports found</td>
      </tr>
    `;
    return;
  }

  reports.forEach((report, index) => {
    // Filter logic
    if (activeFilter !== "All" && report.status !== activeFilter) return;
    if (activeArea !== "All" && report.resident_area !== activeArea) return;

    const row = document.createElement("tr");

    row.innerHTML = `
      <td class="border p-2">${report.username}</td>
      <td class="border p-2">${report.useremail}</td>
      <td class="border p-2">${report.resident_area}</td>
      <td class="border p-2">${report.description}</td>
      <td class="border p-2">${report.report_date}</td>

      <td class="border p-2">
        <span class="px-2 py-1 rounded text-white ${getStatusColor(
          report.status
        )}">
          ${report.status}
        </span>
        <br>
        <small class="text-gray-600">${report.status_updated_at || ""}</small>
      </td>

      <td class="border p-2 space-y-1 flex flex-col">
        <button
          class="bg-blue-600 text-white px-2 py-1 rounded"
          onclick="updateStatus(${index}, 'In Progress')">
          In Progress
        </button>

        <button
          class="bg-green-600 text-white px-2 py-1 rounded"
          onclick="updateStatus(${index}, 'Cleared')">
          Cleared
        </button>

        <button
          class="bg-red-600 text-white px-2 py-1 rounded"
          onclick="deleteReport(${index})">
          Delete
        </button>
      </td>
    `;

    reportsTableBody.appendChild(row);
  });
}

// -------------------- UPDATE STATUS --------------------
window.updateStatus = (index, newStatus) => {
  reports[index].status = newStatus;
  reports[index].status_updated_at = new Date().toLocaleString();

  localStorage.setItem("generatedReports", JSON.stringify(reports));

  loadReports();
  renderAdminMap();
};

// -------------------- DELETE REPORT --------------------
window.deleteReport = (index) => {
  if (!confirm("Are you sure you want to delete this report?")) return;

  reports.splice(index, 1);
  localStorage.setItem("generatedReports", JSON.stringify(reports));

  loadReports();
  renderAdminMap();
};

// -------------------- FILTER FUNCTION --------------------
window.applyFilter = (status) => {
  activeFilter = status;
  loadReports();
  renderAdminMap();
};

// -------------------- LEAFLET MAP --------------------
const adminMap = L.map("adminMap").setView([1.3733, 32.2903], 7);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
}).addTo(adminMap);

let adminMapMarkers = [];

function getMarkerColor(status) {
  switch (status) {
    case "Pending":
      return "yellow";
    case "In Progress":
      return "blue";
    case "Cleared":
      return "green";
    default:
      return "gray";
  }
}

function renderAdminMap() {
  adminMapMarkers.forEach((marker) => adminMap.removeLayer(marker));
  adminMapMarkers = [];

  reports.forEach((report) => {
    if (!report.lat || !report.lng) return;

    // Apply filter on map
    if (activeFilter !== "All" && report.status !== activeFilter) return;
    if (activeArea !== "All" && report.resident_area !== activeArea) return;

    const marker = L.circleMarker([report.lat, report.lng], {
      radius: 10,
      fillColor: getMarkerColor(report.status),
      color: "#222",
      weight: 1,
      fillOpacity: 0.9,
    }).addTo(adminMap);

    marker.bindPopup(`
      <b>${report.username}</b><br>
      ${report.description}<br>
      <small>${report.report_date}</small><br>
      <i>Status: ${report.status}</i>
    `);

    adminMapMarkers.push(marker);
  });

  if (adminMapMarkers.length > 0) {
    const group = new L.featureGroup(adminMapMarkers);
    adminMap.fitBounds(group.getBounds().pad(0.2));
  }
}

function getAnalyticsData() {
  // Filter by selected analytics area
  const filtered =
    analyticsActiveArea === "All"
      ? reports
      : reports.filter((r) => r.resident_area === analyticsActiveArea);

  const total = filtered.length;

  const pending = filtered.filter((r) => r.status === "Pending").length;
  const inProgress = filtered.filter((r) => r.status === "In Progress").length;
  const cleared = filtered.filter((r) => r.status === "Cleared").length;

  // Count reports per month
  const monthCounts = Array(12).fill(0);
  filtered.forEach((r) => {
    const month = new Date(r.report_date).getMonth();
    monthCounts[month]++;
  });

  return { total, pending, inProgress, cleared, monthCounts };
}

function renderSummaryCards(data) {
  const container = document.getElementById("summaryCards");

  container.innerHTML = `
    ${createCard(
      "Total Reports",
      data.total,
      "file-chart",
      "from-gray-700 to-gray-900"
    )}
    ${createCard(
      "Pending",
      data.pending,
      "alert-triangle",
      "from-yellow-500 to-yellow-600"
    )}
    ${createCard(
      "In Progress",
      data.inProgress,
      "loader",
      "from-blue-600 to-blue-700"
    )}
    ${createCard(
      "Cleared",
      data.cleared,
      "check-circle",
      "from-green-600 to-green-700"
    )}
  `;

  lucide.createIcons(); // load icons
}

function createCard(label, value, icon, gradient) {
  return `
  <div class="p-5 rounded-xl shadow-lg bg-gradient-to-br ${gradient} text-white flex items-center justify-between">
      <div>
          <p class="text-lg opacity-90">${label}</p>
          <h3 class="text-4xl font-bold mt-1">${value}</h3>
      </div>

      <div>
          <i data-lucide="${icon}" class="w-12 h-12 opacity-80"></i>
      </div>
  </div>
  `;
}

let pieChart; // store chart instance so we can update it

function renderPieChart(data) {
  const ctx = document.getElementById("statusPieChart").getContext("2d");

  if (pieChart) pieChart.destroy(); // prevent duplicates

  pieChart = new Chart(ctx, {
    type: "pie",
    data: {
      labels: ["Pending", "In Progress", "Cleared"],
      datasets: [
        {
          data: [data.pending, data.inProgress, data.cleared],
          backgroundColor: ["#facc15", "#3b82f6", "#22c55e"], // yellow, blue, green
        },
      ],
    },
  });
}

let barChart;

function renderBarChart(data) {
  const ctx = document.getElementById("monthlyBarChart").getContext("2d");

  if (barChart) barChart.destroy();

  barChart = new Chart(ctx, {
    type: "bar",
    data: {
      labels: [
        "Jan",
        "Feb",
        "Mar",
        "Apr",
        "May",
        "Jun",
        "Jul",
        "Aug",
        "Sep",
        "Oct",
        "Nov",
        "Dec",
      ],
      datasets: [
        {
          label: "Reports per month",
          data: data.monthCounts,
          backgroundColor: "#3b82f6", // Tailwind Blue
        },
      ],
    },
  });
}

function renderAnalytics() {
  const data = getAnalyticsData();
  renderSummaryCards(data);
  renderPieChart(data);
  renderBarChart(data);
}

function loadAreaFilterOptions() {
  const select = document.getElementById("areaFilter");

  // Clear old options (except "All")
  select.innerHTML = `<option value="All">All Areas</option>`;

  // Extract all unique areas
  const uniqueAreas = [...new Set(reports.map((r) => r.resident_area))];

  uniqueAreas.forEach((area) => {
    const opt = document.createElement("option");
    opt.value = area;
    opt.textContent = area;
    select.appendChild(opt);
  });
}
document.getElementById("areaFilter").addEventListener("change", (e) => {
  activeArea = e.target.value;
  loadReports();
  renderAdminMap();
});

function loadAnalyticsAreaOptions() {
  const select = document.getElementById("analyticsAreaFilter");

  select.innerHTML = `<option value="All">All Areas</option>`;

  const uniqueAreas = [...new Set(reports.map((r) => r.resident_area))];

  uniqueAreas.forEach((area) => {
    const opt = document.createElement("option");
    opt.value = area;
    opt.textContent = area;
    select.appendChild(opt);
  });
}
let analyticsActiveArea = "All";

document
  .getElementById("analyticsAreaFilter")
  .addEventListener("change", (e) => {
    analyticsActiveArea = e.target.value;
    renderAnalytics(); // refresh analytics automatically
  });

// -------------------- INITIAL LOAD --------------------
loadReports();
renderAdminMap();
loadAreaFilterOptions();
loadAnalyticsAreaOptions();

// -------------------- TOGGLE SECTIONS --------------------
const reportsSection = document.getElementById("reportsSection");
const mapSection = document.getElementById("mapSection");
const analyticsSection = document.getElementById("analyticsSection");

document.getElementById("reportsBtn").addEventListener("click", () => {
  reportsSection.classList.remove("hidden");
  mapSection.classList.add("hidden");
});

document.getElementById("mapBtn").addEventListener("click", () => {
  mapSection.classList.remove("hidden");
  reportsSection.classList.add("hidden");
  adminMap.invalidateSize();
});

document.getElementById("analyticsBtn").addEventListener("click", () => {
  reportsSection.classList.add("hidden");
  mapSection.classList.add("hidden");
  analyticsSection.classList.remove("hidden");

  renderAnalytics(); // We will create this next
});
