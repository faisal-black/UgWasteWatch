// DOM elements
const reportForm = document.getElementById("reportForm");
const reportTableBody = document.getElementById("reportTableBody");
const imageUpload = document.getElementById("imageUpload");
const previewImg = document.getElementById("previewImg");

// Load saved reports from localStorage
let generatedReports =
  JSON.parse(localStorage.getItem("generatedReports")) || [];

/* -------------------- IMAGE PREVIEW -------------------- */
imageUpload.addEventListener("change", function () {
  const file = this.files[0];
  if (file) {
    const url = URL.createObjectURL(file);
    previewImg.src = url;
    previewImg.classList.remove("hidden");
  }
});

/* -------------------- GEOCODING (TEXT ONLY) -------------------- */
async function getCoordinatesFromText(address) {
  const query = `${address}, Uganda`;
  const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
    query
  )}&limit=1&addressdetails=1`;

  try {
    const response = await fetch(url);
    const data = await response.json();
    if (data.length === 0) return null;
    return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
  } catch (err) {
    console.error("Geocoding error:", err);
    return null;
  }
}

/* -------------------- IMAGE RESIZE & BASE64 -------------------- */
function resizeImage(file, maxWidth = 400, maxHeight = 400) {
  return new Promise((resolve) => {
    const img = new Image();
    const reader = new FileReader();

    reader.onload = (e) => {
      img.src = e.target.result;
    };

    img.onload = () => {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");

      let width = img.width;
      let height = img.height;

      // Maintain aspect ratio
      if (width > height) {
        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }
      } else {
        if (height > maxHeight) {
          width = (width * maxHeight) / height;
          height = maxHeight;
        }
      }

      canvas.width = width;
      canvas.height = height;

      ctx.drawImage(img, 0, 0, width, height);
      const resizedDataUrl = canvas.toDataURL("image/jpeg", 0.7); // 70% quality
      resolve(resizedDataUrl);
    };

    reader.readAsDataURL(file);
  });
}

/* -------------------- HANDLE REPORT -------------------- */
async function handleReport() {
  const username = document.getElementById("username").value.trim();
  const useremail = document.getElementById("useremail").value.trim();
  const resident_area = document.getElementById("residentArea").value.trim();
  const description = document.getElementById("description").value.trim();
  const imageFile = imageUpload.files[0];

  if (!resident_area) {
    alert("Please enter a valid Resident Area");
    return null;
  }

  // Convert text to coordinates
  const coords = await getCoordinatesFromText(resident_area);
  if (!coords) {
    alert("Cannot find the location. Include Village, District.");
    return null;
  }

  let imageBase64 = "";
  if (imageFile) {
    imageBase64 = await resizeImage(imageFile);
  }

  const report_date = new Date().toLocaleString();

  return {
    username,
    useremail,
    resident_area,
    description,
    imageBase64,
    report_date,
    lat: coords.lat,
    lng: coords.lng,
    status: "Pending",
  };
}

/* -------------------- RENDER TABLE -------------------- */
function renderReports() {
  reportTableBody.innerHTML = "";

  if (generatedReports.length === 0) {
    reportTableBody.innerHTML = `
      <tr><td colspan="7" class="text-center p-4 text-gray-500">
        No reports submitted yet
      </td></tr>
    `;
    return;
  }

  generatedReports.forEach((report) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td class="border p-2">${report.username}</td>
      <td class="border p-2">${report.useremail}</td>
      <td class="border p-2">${report.resident_area}</td>
      <td class="border p-2">${report.description}</td>
      <td class="border p-2">
        <img src="${report.imageBase64}" class="w-16 h-16 object-cover rounded">
      </td>
      <td class="border p-2">${report.report_date}</td>
      <td class="border p-2 font-semibold text-yellow-600">${report.status}</td>
    `;
    reportTableBody.appendChild(row);
  });
}

/* -------------------- LEAFLET MAP -------------------- */
const map = L.map("reportMap").setView([1.3733, 32.2903], 7); // Center Uganda
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
}).addTo(map);

let mapMarkers = [];

function renderMapMarkers() {
  mapMarkers.forEach((marker) => map.removeLayer(marker));
  mapMarkers = [];

  generatedReports.forEach((report) => {
    if (!report.lat || !report.lng) return;

    const marker = L.marker([report.lat, report.lng]).addTo(map);
    marker.bindPopup(`
      <b>${report.username}</b><br>
      ${report.description}<br>
      <small>${report.report_date}</small>
      <br><i>${report.resident_area}</i>
    `);
    mapMarkers.push(marker);
  });

  // Fit all markers in view
  if (mapMarkers.length > 0) {
    const group = new L.featureGroup(mapMarkers);
    map.fitBounds(group.getBounds().pad(0.5));
  }
}

/* -------------------- FORM SUBMISSION -------------------- */
reportForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const reportData = await handleReport();
  if (!reportData) return;

  generatedReports.push(reportData);
  localStorage.setItem("generatedReports", JSON.stringify(generatedReports));

  renderReports();
  renderMapMarkers();

  reportForm.reset();
  previewImg.classList.add("hidden");
});

/* -------------------- INITIAL LOAD -------------------- */
renderReports();
renderMapMarkers();
