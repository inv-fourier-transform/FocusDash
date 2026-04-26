document.addEventListener("DOMContentLoaded", initSettings);

async function initSettings() {
  const data = await chrome.storage.local.get([
    "userName", "focusModeEnabled", "blockedDomains", "sessionOnlyMode"
  ]);
  
  // Name
  const nameInput = document.getElementById("name-input");
  nameInput.value = data.userName || "";
  nameInput.addEventListener("change", (e) => {
    chrome.storage.local.set({ userName: e.target.value.trim() });
  });

  // Wallpaper
  const wallpaperInput = document.getElementById("wallpaper-upload");
  wallpaperInput.addEventListener("change", handleWallpaperUpload);

  // Focus Mode has moved to dashboard.js

  // Session-only Stats Toggle
  const sessionToggle = document.getElementById("session-only-toggle");
  sessionToggle.checked = data.sessionOnlyMode || false;
  sessionToggle.addEventListener("change", async (e) => {
    const enabled = e.target.checked;
    await chrome.storage.local.set({ sessionOnlyMode: enabled });
    if (!enabled) {
      const sessionData = await chrome.storage.session.get(['dailyStats', 'weeklyStats']);
      if (Object.keys(sessionData).length > 0) {
         await chrome.storage.local.set(sessionData);
      }
    }
  });

  // Blocked Domains
  let domains = data.blockedDomains;
  if (!domains || !Array.isArray(domains)) {
    domains = ["instagram.com","facebook.com","linkedin.com"];
    chrome.storage.local.set({ blockedDomains: domains });
  }
  renderDomains(domains);

  document.getElementById("add-domain-btn").addEventListener("click", () => {
    let val = document.getElementById("new-domain-input").value.trim().toLowerCase();
    if (!val) return;
    val = val.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];
    if (!domains.includes(val)) {
      domains.push(val);
      chrome.storage.local.set({ blockedDomains: domains });
      renderDomains(domains);
    }
    document.getElementById("new-domain-input").value = "";
  });

  // Export Data
  document.getElementById("export-data-btn").addEventListener("click", exportData);
}

function handleWallpaperUpload(e) {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (event) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      let width = img.width;
      let height = img.height;
      
      if (width > 1920 || height > 1080) {
        const ratio = Math.min(1920 / width, 1080 / height);
        width = width * ratio;
        height = height * ratio;
      }
      
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, width, height);
      
      const dataUrl = canvas.toDataURL("image/jpeg", 0.8);
      const byteLen = new Blob([dataUrl]).size;
      
      if (byteLen > 1.6 * 1024 * 1024) {
        alert("Image too large even after compression. Please use a smaller image.");
      } else {
        chrome.storage.local.set({ wallpaper: dataUrl });
      }
    };
    img.src = event.target.result;
  };
  reader.readAsDataURL(file);
}

function renderDomains(domains) {
  const list = document.getElementById("blocked-domains-list");
  list.innerHTML = "";
  domains.forEach(d => {
    const li = document.createElement("li");
    li.className = "blocked-domain-item";
    li.innerHTML = `<span>${d}</span> <button data-domain="${d}">×</button>`;
    list.appendChild(li);
  });

  list.querySelectorAll("button").forEach(btn => {
    btn.addEventListener("click", (e) => {
      const target = e.target.getAttribute("data-domain");
      domains = domains.filter(d => d !== target);
      chrome.storage.local.set({ blockedDomains: domains });
      renderDomains(domains);
    });
  });
}

async function exportData() {
  const data = await chrome.storage.local.get(null);
  if (data.wallpaper && new Blob([data.wallpaper]).size > 1.6 * 1024 * 1024) {
    delete data.wallpaper;
    alert("Wallpaper excluded from export due to size.");
  }
  
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement("a");
  a.href = url;
  a.download = "focusdash-backup.json";
  a.click();
  URL.revokeObjectURL(url);
}
