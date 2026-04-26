# 🚀 FocusDash

FocusDash is a premium, high-performance productivity dashboard that replaces your default browser new tab page. Designed to minimize distractions and maximize focus, it combines aesthetic design with powerful utility tools.

---

## 📸 Screenshots

| Dashboard View | Focus Mode |
| :---: | :---: |
| ![Dashboard](artifacts/screenshots/img-1.jpg) | ![Focus Mode](artifacts/screenshots/img_3.jpg) |
| *Modern Dashboard with Dynamic Greeting* | *Micro-Reflection Prompt for Blocked Sites* |

| Settings Panel | Task Management |
| :---: | :---: |
| ![Settings](artifacts/screenshots/img_2.jpg) | ![Tasks](artifacts/screenshots/img-4.jpg) |
| *Customizable Preferences* | *Integrated Productivity Tools* |

---

## ✨ Features

- **🎨 Premium UI/UX**: Sleek, modern design with glassmorphism and dynamic backgrounds.
- **🛡️ Site Blocking**: Advanced "Digital Friction Sculpting" to block distracting websites.
- **🧘 Micro-Reflection**: One-line reflection prompts before accessing blocked sites to ensure intentional browsing.
- **⏱️ Pomodoro Timer**: Built-in 20-minute focus timer with audible alerts.
- **📋 Task Management**: Side-panel task list with persistence and deletion functionality.
- **⚙️ Customization**: Personalize your name, wallpapers, and blocked site lists.

---

## 💻 Tech Stack

- **Frontend**: HTML5, CSS3 (Modern Glassmorphism Design)
- **Logic**: JavaScript (ES6+)
- **Browser APIs**: 
  - `Manifest V3`: Latest extension standard for security and performance.
  - `declarativeNetRequest`: Efficient, privacy-friendly site blocking.
  - `Alarms`: Robust background timing for Pomodoro and focus sessions.
  - `Storage`: Local persistence for user data and configurations.

---

## 📁 Project Directory

```text
FocusDash/
├── artifacts/
│   └── screenshots/         # UI/UX Visuals
├── css/                     # Styling for all components
├── js/
│   ├── background.js        # Service worker & Alarms
│   ├── dashboard.js         # New Tab logic
│   ├── focus.js             # Blocked site reflection logic
│   └── settings.js          # User configuration logic
├── dashboard.html           # Main New Tab Entry
├── focus.html               # Blocked site overlay UI
├── manifest.json            # Extension configuration (Manifest V3)
├── LICENSE.md               # MIT License
└── README.md                # Project documentation
```

---

## 🛠️ Installation Guide

Follow these steps to install FocusDash as a developer extension in your browser (Chrome/Edge/Brave):

1.  **Clone the Repository**:
    ```bash
    git clone https://github.com/inv-fourier-transform/FocusDash.git
    cd FocusDash
    ```

2.  **Open Extensions Page**:
    - Go to `chrome://extensions/` in your browser.

3.  **Enable Developer Mode**:
    - Toggle the **Developer mode** switch in the top right corner.

4.  **Load the Extension**:
    - Click on **Load unpacked**.
    - Navigate to the `FocusDash` folder and select it.

5.  **Enjoy**:
    - Open a new tab to see FocusDash in action! 🚀

---

## 🔱 How to Fork

1.  Navigate to the [FocusDash repository](https://github.com/inv-fourier-transform/FocusDash).
2.  Click the **Fork** button in the top-right corner of the page.
3.  Choose your GitHub account to create a copy of the repository.
4.  Clone your forked version to your local machine:
    ```bash
    git clone https://github.com/YOUR_USERNAME/FocusDash.git
    ```

---

## 📄 License

Distributed under the MIT License. See `LICENSE.md` for more information.

---

Built with ❤️ by [inv-fourier-transform](https://github.com/inv-fourier-transform)
