document.addEventListener("DOMContentLoaded", async () => {
  const params = new URLSearchParams(window.location.search);
  const origin = params.get("origin");

  if (origin) {
    document.getElementById("blocked-msg").textContent = `You're trying to visit ${origin}.`;
  } else {
    document.getElementById("blocked-msg").textContent = `This page helps you stay focused.`;
  }

  const { dailyFocus } = await chrome.storage.local.get("dailyFocus");
  if (dailyFocus) {
    document.getElementById("focus-display").textContent = dailyFocus;
  } else {
    document.getElementById("focus-display").textContent = "No focus set. Go set one!";
  }

  document.getElementById("back-btn").addEventListener("click", () => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      window.close();
    }
  });

  const submitBtn = document.getElementById("submit-reason-btn");
  const inputEl = document.getElementById("reflection-input");

  const processReflection = () => {
    const reason = inputEl.value.trim();
    if (!reason) return; // Wait for actual reason

    // Display their reason securely
    document.getElementById("user-reason-display").textContent = `Your reason: "${reason}"`;
    
    // Check if social media
    const socialMedia = ["instagram.com", "facebook.com", "twitter.com", "x.com", "youtube.com"];
    let isSocial = false;
    if (origin) {
      isSocial = socialMedia.some(sm => origin.includes(sm));
    }
    
    // Apply grayscale if social media
    if (isSocial) {
      document.body.style.filter = "grayscale(100%)";
    }

    // Hide input, add small delay, then show blocked message
    document.getElementById("reflection-container").style.display = "none";
    
    // Tiny pause, big impact
    setTimeout(() => {
      document.getElementById("blocked-container").style.display = "block";
    }, isSocial ? 800 : 500); 
  };

  submitBtn.addEventListener("click", processReflection);
  inputEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter") processReflection();
  });
});

