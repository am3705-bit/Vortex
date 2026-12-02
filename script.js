
/* ============================================================
   VORTEXOS — MAIN JAVASCRIPT
   Stage 3: Core operating system functionality
   Designed for static GitHub Pages hosting.
   ============================================================ */

(() => {
    "use strict";

    document.addEventListener("DOMContentLoaded", initializeVortexOS);

    /* ========================================================
       1. CONFIGURATION AND HELPERS
       ======================================================== */

    const VERSION = "2026-12-02.1";

    const STORAGE = {
        accounts: "vortex_accounts",
        currentUser: "vortex_current_user",
        settings: "vortex_settings",
        notes: "vortex_quick_notes",
        games: "vortex_games",
        installedApps: "vortex_installed_apps",
        recent: "vortex_recent_apps",
        loginIntro: "vortex_login_intro_seen",
        logoutIntro: "vortex_logout_intro_seen",
        history: "vortex_browser_history",
        bookmarks: "vortex_bookmarks",
        recycleBin: "vortex_recycle_bin",
        welcome: "vortex_welcome_complete"
    };

    const $ = (id) => document.getElementById(id);

    const $$ = (selector, parent = document) =>
        Array.from(parent.querySelectorAll(selector));

    function readStorage(key, fallback = null) {
        try {
            const value = localStorage.getItem(key);
            return value === null ? fallback : JSON.parse(value);
        } catch (error) {
            console.warn("VortexOS storage read failed:", error);
            return fallback;
        }
    }

    function writeStorage(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (error) {
            console.warn("VortexOS storage write failed:", error);
            notify("Storage is full or unavailable.");
            return false;
        }
    }

    function escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[character]);
    }

    function show(element) {
        if (element) element.classList.remove("hidden");
    }

    function hide(element) {
        if (element) element.classList.add("hidden");
    }

    function setText(id, value) {
        const element = $(id);
        if (element) element.textContent = value;
    }

    function validWebAddress(value) {
        try {
            const url = new URL(value);
            return url.protocol === "https:" || url.protocol === "http:";
        } catch {
            return false;
        }
    }

    function downloadFile(filename, contents, type = "text/plain") {
        const blob = new Blob([contents], { type });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();

        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }


    /* ========================================================
       2. APPLICATION INFORMATION
       ======================================================== */

    const APPS = [
        { id: "chrome", name: "Google Chrome", icon: "🌐" },
        { id: "vortex-browser", name: "Vortex Browser", icon: "🌀" },
        { id: "files", name: "File Manager", icon: "📁" },
        { id: "text-editor", name: "Text Editor", icon: "📝" },
        { id: "calculator", name: "Calculator", icon: "🧮" },
        { id: "image-viewer", name: "Image Viewer", icon: "🖼️" },
        { id: "media-player", name: "Media Player", icon: "🎵" },
        { id: "pdf-reader", name: "PDF Reader", icon: "📕" },
        { id: "games", name: "Games Library", icon: "🎮" },
        { id: "app-library", name: "App Library", icon: "🛍️" },
        { id: "settings", name: "Settings", icon: "⚙️" },
        { id: "recycle-bin", name: "Recycle Bin", icon: "🗑️" }
    ];

    const state = {
        currentUser: null,
        activeWindow: null,
        highestZ: 30,
        recentApps: readStorage(STORAGE.recent, []),
        calculatorValue: "0",
        calculatorNewNumber: false,
        imageZoom: 1,
        imageRotation: 0,
        imageURL: null,
        mediaURL: null,
        pdfURL: null,
        browserHistory: readStorage(STORAGE.history, []),
        browserPosition: -1,
        bookmarks: readStorage(STORAGE.bookmarks, []),
        recycleBin: readStorage(STORAGE.recycleBin, []),
        files: [],
        virtualDesktops: ["Desktop 1"],
        activeDesktop: 0,
        volumeMuted: false,
        startupTimer: null,
        loginTimer: null,
        logoutTimer: null,
        startupSound: false,
        darkMode: true
    };


    /* ========================================================
       3. STARTUP
       ======================================================== */

    function initializeVortexOS() {
        loadSettings();
        initializeClock();
        initializeDesktop();
        initializeWindowManager();
        initializeAccounts();
        initializeApplications();
        initializeWidgets();
        initializeStartMenu();
        initializeNotifications();
        initializeContextMenu();
        initializeSearch();
        initializeVirtualDesktops();
        initializeLockScreen();
        initializeSettings();
        initializeUpdates();
        initializeProfile();
        initializeSoundControls();

        startStartupSequence();
    }

    function startStartupSequence() {
        const startup = $("startup-screen");
        const skip = $("startup-skip");
        const progress = $("startup-progress");

        if (!startup) {
            showLoginScreen();
            return;
        }

        show(startup);
        hide($("login-screen"));
        hide($("account-screen"));
        hide($("logout-screen"));
        hide($("welcome-screen"));
        hide($("vortex-desktop"));

        const settings = readStorage(STORAGE.settings, {});
        const duration = settings.fastStartup ? 700 : 2200;
        const startTime = Date.now();

        show(skip);

        function updateProgress() {
            const elapsed = Date.now() - startTime;
            const percentage = Math.min(100, (elapsed / duration) * 100);

            if (progress) {
                progress.style.width = percentage + "%";
                progress.style.background =
                    "linear-gradient(90deg, #2563eb, #00bfff, #8b5cf6)";
            }

            if (percentage >= 100) {
                finishStartup();
            } else {
                state.startupTimer = requestAnimationFrame(updateProgress);
            }
        }

        function finishStartup() {
            cancelAnimationFrame(state.startupTimer);
            hide(startup);
            showLoginScreen();
        }

        skip.addEventListener("click", finishStartup, { once: true });

        updateProgress();
    }


    /* ========================================================
       4. LOGIN AND LOGOUT SCREENS
       ======================================================== */

    function showLoginScreen() {
        hide($("startup-screen"));
        hide($("account-screen"));
        hide($("logout-screen"));
        hide($("welcome-screen"));
        hide($("vortex-desktop"));
        hide($("lock-screen"));

        show($("login-screen"));

        const character = $("goku-login-character");
        const panel = $("login-panel");
        const dialogue = $("login-dialogue");
        const skip = $("login-skip");

        if (character) {
            character.style.animation = "float 3s ease-in-out infinite";
        }

        if (panel) {
            panel.style.opacity = "1";
        }

        if (dialogue) {
            show(dialogue);
        }

        const hasSeenIntro = localStorage.getItem(STORAGE.loginIntro) === "true";

        if (skip) {
            hide(skip);

            if (hasSeenIntro) {
                show(skip);
                skip.onclick = () => {
                    finishLoginIntro();
                };
            } else {
                state.loginTimer = setTimeout(() => {
                    show(skip);
                    skip.onclick = () => {
                        finishLoginIntro();
                    };
                }, 4500);

                setTimeout(() => {
                    finishLoginIntro();
                }, 6500);
            }
        }

        function finishLoginIntro() {
            clearTimeout(state.loginTimer);
            localStorage.setItem(STORAGE.loginIntro, "true");
            hide(skip);

            if (character) {
                character.classList.add("intro-complete");
            }
        }
    }

    function showLogoutScreen() {
        hide($("vortex-desktop"));
        hide($("start-menu"));
        hide($("notification-center"));
        hide($("profile-panel"));

        show($("logout-screen"));

        const character = $("goku-logout-character");
        const dialogue = $("logout-dialogue");
        const skip = $("logout-skip");

        if (character) {
            character.style.animation = "float 3s ease-in-out infinite";
        }

        if (dialogue) {
            dialogue.textContent = "Leaving already? See you next time.";
        }

        const hasSeenIntro = localStorage.getItem(STORAGE.logoutIntro) === "true";

        if (skip) {
            hide(skip);

            const finishLogout = () => {
                clearTimeout(state.logoutTimer);
                localStorage.setItem(STORAGE.logoutIntro, "true");
                hide($("logout-screen"));
                showLoginScreen();
            };

            if (hasSeenIntro) {
                show(skip);
                skip.onclick = finishLogout;
            } else {
                state.logoutTimer = setTimeout(() => {
                    show(skip);
                    skip.onclick = finishLogout;
                }, 4500);

                setTimeout(finishLogout, 6500);
            }
        }
    }


    /* ========================================================
       5. LOCAL ACCOUNTS
       ======================================================== */

    function initializeAccounts() {
        const loginForm = $("login-form");
        const accountForm = $("account-form");

        if (loginForm) {
            loginForm.addEventListener("submit", async event => {
                event.preventDefault();

                const username = $("login-username").value.trim();
                const password = $("login-password").value;

                const accounts = readStorage(STORAGE.accounts, []);
                const account = accounts.find(item =>
                    item.username.toLowerCase() === username.toLowerCase()
                );

                if (!account) {
                    setText("login-message", "Account not found.");
                    return;
                }

                try {
                    const hash = await hashPassword(password);

                    if (hash !== account.passwordHash) {
                        setText("login-message", "Incorrect password.");
                        return;
                    }

                    loginSuccess(account);
                } catch {
                    setText("login-message",
                        "Password verification is unavailable in this browser.");
                }
            });
        }

        if (accountForm) {
            accountForm.addEventListener("submit", async event => {
                event.preventDefault();

                const username = $("new-username").value.trim();
                const password = $("new-password").value;
                const confirmation = $("confirm-password").value;
                const avatar = $("account-avatar").value;

                if (username.length < 3) {
                    setText("account-message",
                        "Username must contain at least 3 characters.");
                    return;
                }

                if (password.length < 8) {
                    setText("account-message",
                        "Password must contain at least 8 characters.");
                    return;
                }

                if (password !== confirmation) {
                    setText("account-message", "Passwords do not match.");
                    return;
                }

                const accounts = readStorage(STORAGE.accounts, []);

                if (accounts.some(item =>
                    item.username.toLowerCase() === username.toLowerCase()
                )) {
                    setText("account-message", "That username already exists.");
                    return;
                }

                try {
                    const passwordHash = await hashPassword(password);

                    const account = {
                        username,
                        passwordHash,
                        avatar,
                        createdAt: new Date().toISOString(),
                        welcomeComplete: false
                    };

                    accounts.push(account);
                    writeStorage(STORAGE.accounts, accounts);

                    loginSuccess(account);
                } catch {
                    setText("account-message",
                        "Your browser could not create the account.");
                }
            });
        }

        $("create-account-button")?.addEventListener("click", () => {
            hide($("login-screen"));
            show($("account-screen"));
        });

        $("back-to-login")?.addEventListener("click", showLoginScreen);

        $("guest-login-button")?.addEventListener("click", () => {
            loginSuccess({
                username: "Guest",
                avatar: "💎",
                guest: true,
                welcomeComplete: true
            });
        });

        $("google-login-button")?.addEventListener("click", () => {
            setText("login-message",
                "Google sign-in needs an OAuth client configuration. It has not been connected yet.");
        });
    }

    async function hashPassword(password) {
        if (!window.crypto?.subtle) {
            throw new Error("Secure password hashing unavailable.");
        }

        const bytes = new TextEncoder().encode(password);
        const digest = await crypto.subtle.digest("SHA-256", bytes);

        return Array.from(new Uint8Array(digest))
            .map(byte => byte.toString(16).padStart(2, "0"))
            .join("");
    }

    function loginSuccess(account) {
        state.currentUser = account;

        if (!account.guest) {
            localStorage.setItem(STORAGE.currentUser, account.username);
        } else {
            localStorage.removeItem(STORAGE.currentUser);
        }

        updateUserInformation(account);

        if (!account.guest && !account.welcomeComplete) {
            hide($("login-screen"));
            show($("welcome-screen"));
            return;
        }

        enterDesktop();
    }

    function updateUserInformation(account) {
        const username = account.username || "User";
        const avatar = account.avatar || "💎";

        setText("desktop-username", username);
        setText("start-username", username);
        setText("profile-name", username);
        setText("desktop-avatar", avatar);
        setText("start-avatar", avatar);
        setText("profile-avatar", avatar);
        setText("lock-avatar", avatar);
        setText("lock-username", username);
    }

    function enterDesktop() {
        hide($("login-screen"));
        hide($("account-screen"));
        hide($("welcome-screen"));
        hide($("logout-screen"));
        hide($("lock-screen"));

        show($("vortex-desktop"));

        updateUserInformation(state.currentUser || {
            username: "Guest",
            avatar: "💎"
        });

        renderRecentApps();
        renderGames();
        renderInstalledApps();
        renderBookmarks();
        renderRecycleBin();
    }

    function logout() {
        if (state.currentUser && !state.currentUser.guest) {
            localStorage.removeItem(STORAGE.currentUser);
        }

        state.currentUser = null;
        showLogoutScreen();
    }

    $("finish-welcome")?.addEventListener("click", () => {
        const account = state.currentUser;

        if (account && !account.guest) {
            account.welcomeComplete = true;

            const accounts = readStorage(STORAGE.accounts, []);
            const index = accounts.findIndex(item =>
                item.username === account.username
            );

            if (index !== -1) {
                accounts[index] = account;
                writeStorage(STORAGE.accounts, accounts);
            }
        }

        localStorage.setItem(STORAGE.welcome, "true");
        enterDesktop();
    });

    $$(".layout-option").forEach(button => {
        button.addEventListener("click", () => {
            $$(".layout-option").forEach(item =>
                item.classList.remove("selected")
            );

            button.classList.add("selected");

            const layout = button.dataset.layout;

            if (layout === "minimal") {
                hide($("desktop-widgets"));
            } else {
                show($("desktop-widgets"));
            }
        });
    });


    /* ========================================================
       6. DESKTOP AND APPLICATION LAUNCHING
       ======================================================== */

    function initializeDesktop() {
        $("desktop-user")?.addEventListener("click", () => {
            togglePanel("profile-panel");
        });

        $("profile-logout")?.addEventListener("click", logout);

        $("profile-settings")?.addEventListener("click", () => {
            hide($("profile-panel"));
            openApp("settings");
        });

        $("desktop-area")?.addEventListener("dblclick", event => {
            if (event.target.id === "desktop-area" ||
                event.target.id === "desktop-background") {
                hide($("start-menu"));
            }
        });
    }

    function initializeApplications() {
        $$("[data-app]").forEach(button => {
            if (button.closest(".app-window")) return;

            button.addEventListener("click", () => {
                openApp(button.dataset.app);
            });
        });

        $("launch-chrome")?.addEventListener("click", () => {
            const opened = window.open("https://www.google.com/", "_blank");

            setText("chrome-message", opened
                ? "Google opened in a new browser tab."
                : "Your browser blocked the new tab. Allow pop-ups if appropriate.");
        });

        $("browser-go")?.addEventListener("click", browserNavigate);

        $("browser-address")?.addEventListener("keydown", event => {
            if (event.key === "Enter") browserNavigate();
        });

        $("browser-back")?.addEventListener("click", browserBack);
        $("browser-forward")?.addEventListener("click", browserForward);
        $("browser-refresh")?.addEventListener("click", browserRefresh);

        $("add-game")?.addEventListener("click", addGame);
        $("install-web-app")?.addEventListener("click", installWebApp);
    }

    function openApp(appId) {
        const windowElement = $("window-" + appId);

        if (!windowElement) {
            notify("This application is not available.");
            return;
        }

        hide($("start-menu"));
        hide($("desktop-search"));
        hide($("profile-panel"));

        show(windowElement);
        windowElement.classList.remove("minimized");

        windowElement.dataset.desktop = String(state.activeDesktop);
        bringToFront(windowElement);

        state.activeWindow = windowElement;

        rememberRecentApp(appId);
        renderRunningApps();

        if (appId === "settings") renderSettings("appearance");
        if (appId === "games") renderGames();
        if (appId === "app-library") renderInstalledApps();
        if (appId === "recycle-bin") renderRecycleBin();
        if (appId === "vortex-browser") renderBookmarks();
    }

    function bringToFront(windowElement) {
        state.highestZ++;
        windowElement.style.zIndex = state.highestZ;

        $$(".app-window").forEach(element =>
            element.classList.remove("active")
        );

        windowElement.classList.add("active");
    }

    function rememberRecentApp(appId) {
        state.recentApps = [
            appId,
            ...state.recentApps.filter(item => item !== appId)
        ].slice(0, 6);

        writeStorage(STORAGE.recent, state.recentApps);
        renderRecentApps();
    }

    function renderRecentApps() {
        const container = $("recent-apps");
        if (!container) return;

        container.replaceChildren();

        state.recentApps.forEach(appId => {
            const app = APPS.find(item => item.id === appId);
            if (app) container.appendChild(createAppButton(app));
        });
    }

    function renderAllApps() {
        const container = $("all-apps-list");
        if (!container) return;

        container.replaceChildren();

        APPS.forEach(app => {
            container.appendChild(createAppButton(app));
        });
    }

    function createAppButton(app) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = app.icon + " " + app.name;
        button.addEventListener("click", () => openApp(app.id));
        return button;
    }


    /* ========================================================
       7. WINDOW MANAGER
       ======================================================== */

    function initializeWindowManager() {
        $$(".app-window").forEach(windowElement => {
            const titlebar = windowElement.querySelector(".window-titlebar");

            windowElement.addEventListener("pointerdown", () => {
                bringToFront(windowElement);
                state.activeWindow = windowElement;
            });

            windowElement.querySelectorAll("[data-action]").forEach(button => {
                button.addEventListener("click", event => {
                    event.stopPropagation();

                    const action = button.dataset.action;

                    if (action === "close") closeWindow(windowElement);
                    if (action === "minimize") minimizeWindow(windowElement);
                    if (action === "maximize") maximizeWindow(windowElement);
                });
            });

            if (titlebar) makeDraggable(windowElement, titlebar);
        });

        renderRunningApps();
    }

    function closeWindow(windowElement) {
        windowElement.classList.add("hidden");
        windowElement.classList.remove("minimized", "maximized");
        renderRunningApps();
    }

    function minimizeWindow(windowElement) {
        windowElement.classList.add("minimized");
        renderRunningApps();
    }

    function maximizeWindow(windowElement) {
        windowElement.classList.toggle("maximized");
        bringToFront(windowElement);
    }

    function makeDraggable(windowElement, handle) {
        let dragging = false;
        let startX = 0;
        let startY = 0;
        let originalX = 0;
        let originalY = 0;

        handle.addEventListener("pointerdown", event => {
            if (event.target.closest("button")) return;
            if (windowElement.classList.contains("maximized")) return;

            dragging = true;
            startX = event.clientX;
            startY = event.clientY;

            const rect = windowElement.getBoundingClientRect();
            originalX = rect.left;
            originalY = rect.top;

            handle.setPointerCapture(event.pointerId);
            bringToFront(windowElement);
        });

        handle.addEventListener("pointermove", event => {
            if (!dragging) return;

            const dx = event.clientX - startX;
            const dy = event.clientY - startY;

            const maxX = window.innerWidth - windowElement.offsetWidth;
            const maxY = window.innerHeight - 80;

            windowElement.style.left =
                Math.max(0, Math.min(maxX, originalX + dx)) + "px";

            windowElement.style.top =
                Math.max(0, Math.min(maxY, originalY + dy)) + "px";
        });

        handle.addEventListener("pointerup", () => {
            dragging = false;
        });

        handle.addEventListener("pointercancel", () => {
            dragging = false;
        });
    }

    function renderRunningApps() {
        const container = $("taskbar-running-apps");
        if (!container) return;

        container.replaceChildren();

        $$(".app-window").forEach(windowElement => {
            if (windowElement.classList.contains("hidden")) return;

            const appId = windowElement.dataset.app;
            const app = APPS.find(item => item.id === appId);

            if (!app) return;

            const button = document.createElement("button");
            button.type = "button";
            button.title = app.name;
            button.textContent = app.icon;

            button.addEventListener("click", () => {
                if (windowElement.classList.contains("minimized")) {
                    windowElement.classList.remove("minimized");
                    show(windowElement);
                }

                bringToFront(windowElement);
            });

            container.appendChild(button);
        });
    }


    /* ========================================================
       8. START MENU
       ======================================================== */

    function initializeStartMenu() {
        renderAllApps();

        $("start-button")?.addEventListener("click", () => {
            togglePanel("start-menu");
            hide($("notification-center"));
        });

        $("start-settings")?.addEventListener("click", () => {
            hide($("start-menu"));
            openApp("settings");
        });

        $("logout-button")?.addEventListener("click", logout);
        $("lock-device")?.addEventListener("click", lockDevice);

        $("start-search")?.addEventListener("input", event => {
            const query = event.target.value.toLowerCase();

            $$("#all-apps-list button").forEach(button => {
                button.style.display =
                    button.textContent.toLowerCase().includes(query)
                        ? ""
                        : "none";
            });
        });

        document.addEventListener("pointerdown", event => {
            const startMenu = $("start-menu");
            const startButton = $("start-button");

            if (!startMenu || startMenu.classList.contains("hidden")) return;

            if (!startMenu.contains(event.target) &&
                !startButton?.contains(event.target)) {
                hide(startMenu);
            }
        });
    }

    function togglePanel(id) {
        const panel = $(id);
        if (!panel) return;

        panel.classList.toggle("hidden");
    }


    /* ========================================================
       9. CLOCK AND WIDGETS
       ======================================================== */

    function initializeClock() {
        function updateClock() {
            const now = new Date();

            const time = now.toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit"
            });

            const date = now.toLocaleDateString([], {
                year: "numeric",
                month: "short",
                day: "numeric"
            });

            setText("taskbar-time", time);
            setText("taskbar-date", date);
            setText("widget-time", time);
            setText("widget-date", date);
            setText("lock-clock", time);
            setText("lock-date", date);
        }

        updateClock();
        setInterval(updateClock, 1000);
    }

    function initializeWidgets() {
        const notes = $("quick-notes");

        if (notes) {
            notes.value = localStorage.getItem(STORAGE.notes) || "";

            notes.addEventListener("input", () => {
                try {
                    localStorage.setItem(STORAGE.notes, notes.value);
                } catch {
                    notify("Your notes could not be saved.");
                }
            });
        }

        setText("weather-information",
            "Weather information is not connected yet.");
    }


    /* ========================================================
       10. FILE MANAGER
       ======================================================== */

    function initializeFileManager() {
        const picker = $("local-file-picker");

        $("open-local-files")?.addEventListener("click", () => {
            picker?.click();
        });

        picker?.addEventListener("change", () => {
            addFiles(Array.from(picker.files || []));
            picker.value = "";
        });

        const dropZone = $("file-drop-zone");

        if (dropZone) {
            ["dragenter", "dragover"].forEach(type => {
                dropZone.addEventListener(type, event => {
                    event.preventDefault();
                    dropZone.classList.add("dragover");
                });
            });

            ["dragleave", "drop"].forEach(type => {
                dropZone.addEventListener(type, event => {
                    event.preventDefault();
                    dropZone.classList.remove("dragover");
                });
            });

            dropZone.addEventListener("drop", event => {
                addFiles(Array.from(event.dataTransfer.files || []));
            });
        }
    }

    function addFiles(files) {
        files.forEach(file => {
            state.files.push(file);
        });

        renderFiles();
    }

    function renderFiles() {
        const container = $("file-list");
        if (!container) return;

        container.replaceChildren();

        if (state.files.length === 0) {
            container.textContent = "No files selected yet.";
            return;
        }

        state.files.forEach((file, index) => {
            const row = document.createElement("div");
            row.className = "file-item";

            const name = document.createElement("span");
            name.textContent = "📄 " + file.name + " ";

            const open = document.createElement("button");
            open.textContent = "Open";
            open.addEventListener("click", () => {
                const url = URL.createObjectURL(file);
                window.open(url, "_blank");

                setTimeout(() => URL.revokeObjectURL(url), 60000);
            });

            const remove = document.createElement("button");
            remove.textContent = "Remove";
            remove.addEventListener("click", () => {
                state.files.splice(index, 1);
                renderFiles();
            });

            row.append(name, open, remove);
            container.appendChild(row);
        });
    }


    /* ========================================================
       11. TEXT EDITOR
       ======================================================== */

    function initializeTextEditor() {
        const editor = $("editor-text");
        const picker = $("editor-file-picker");

        $("editor-new")?.addEventListener("click", () => {
            if (editor && editor.value &&
                !confirm("Start a new document? Unsaved text will be cleared.")) {
                return;
            }

            if (editor) editor.value = "";
        });

        $("editor-open")?.addEventListener("click", () => picker?.click());

        picker?.addEventListener("change", async () => {
            const file = picker.files?.[0];
            if (!file) return;

            try {
                editor.value = await file.text();
            } catch {
                notify("Could not read that file.");
            }

            picker.value = "";
        });

        $("editor-save")?.addEventListener("click", () => {
            if (!editor) return;

            const filename = prompt("Enter a filename:", "Vortex-Document.txt");

            if (!filename) return;

            downloadFile(filename, editor.value);
        });
    }


    /* ========================================================
       12. CALCULATOR
       ======================================================== */

    function initializeCalculator() {
        const display = $("calculator-display");
        const buttons = $("calculator-buttons");

        if (!buttons || !display) return;

        buttons.addEventListener("click", event => {
            const button = event.target.closest("[data-calc]");
            if (!button) return;

            const value = button.dataset.calc;

            if (value === "clear") {
                state.calculatorValue = "0";
                state.calculatorNewNumber = false;
            } else if (value === "delete") {
                state.calculatorValue =
                    state.calculatorValue.length > 1
                        ? state.calculatorValue.slice(0, -1)
                        : "0";
            } else if (value === "equals") {
                try {
                    const result = calculateExpression(state.calculatorValue);

                    if (!Number.isFinite(result)) {
                        throw new Error("Invalid result");
                    }

                    state.calculatorValue = String(
                        Number(result.toPrecision(12))
                    );

                    state.calculatorNewNumber = true;
                } catch {
                    state.calculatorValue = "Error";
                    state.calculatorNewNumber = true;
                }
            } else {
                if (state.calculatorNewNumber &&
                    !"+-*/".includes(value)) {
                    state.calculatorValue = "0";
                    state.calculatorNewNumber = false;
                }

                if (state.calculatorValue === "0" &&
                    !"+-*/".includes(value)) {
                    state.calculatorValue = value;
                } else {
                    state.calculatorValue += value;
                }
            }

            display.value = state.calculatorValue;
        });
    }

    // A small arithmetic parser. It does not use eval().
    function calculateExpression(expression) {
        const tokens = expression.match(/\d*\.?\d+|[()+\-*/]/g);

        if (!tokens || tokens.join("") !== expression.replace(/\s/g, "")) {
            throw new Error("Invalid expression");
        }

        let position = 0;

        function parseExpression() {
            let value = parseTerm();

            while (tokens[position] === "+" || tokens[position] === "-") {
                const operator = tokens[position++];
                const right = parseTerm();

                value = operator === "+"
                    ? value + right
                    : value - right;
            }

            return value;
        }

        function parseTerm() {
            let value = parseFactor();

            while (tokens[position] === "*" || tokens[position] === "/") {
                const operator = tokens[position++];
                const right = parseFactor();

                if (operator === "/" && right === 0) {
                    throw new Error("Division by zero");
                }

                value = operator === "*"
                    ? value * right
                    : value / right;
            }

            return value;
        }

        function parseFactor() {
            const token = tokens[position++];

            if (token === "-") return -parseFactor();
            if (token === "+") return parseFactor();

            if (token === "(") {
                const value = parseExpression();

                if (tokens[position++] !== ")") {
                    throw new Error("Missing parenthesis");
                }

                return value;
            }

            const number = Number(token);

            if (!Number.isFinite(number)) {
                throw new Error("Invalid number");
            }

            return number;
        }

        const result = parseExpression();

        if (position !== tokens.length) {
            throw new Error("Invalid expression");
        }

        return result;
    }


    /* ========================================================
       13. IMAGE VIEWER
       ======================================================== */

    function initializeImageViewer() {
        const picker = $("image-picker");

        $("image-open")?.addEventListener("click", () => picker?.click());

        picker?.addEventListener("change", () => {
            const file = picker.files?.[0];
            if (!file) return;

            if (state.imageURL) URL.revokeObjectURL(state.imageURL);

            state.imageURL = URL.createObjectURL(file);
            state.imageZoom = 1;
            state.imageRotation = 0;

            const container = $("image-display");
            if (!container) return;

            const image = document.createElement("img");
            image.alt = file.name;
            image.src = state.imageURL;
            image.style.maxWidth = "100%";
            image.style.maxHeight = "320px";

            container.replaceChildren(image);
            updateImageTransform();

            picker.value = "";
        });

        $("image-zoom-in")?.addEventListener("click", () => {
            state.imageZoom = Math.min(4, state.imageZoom + 0.2);
            updateImageTransform();
        });

        $("image-zoom-out")?.addEventListener("click", () => {
            state.imageZoom = Math.max(0.2, state.imageZoom - 0.2);
            updateImageTransform();
        });

        $("image-rotate")?.addEventListener("click", () => {
            state.imageRotation = (state.imageRotation + 90) % 360;
            updateImageTransform();
        });
    }

    function updateImageTransform() {
        const image = $("image-display")?.querySelector("img");
        if (!image) return;

        image.style.transform =
            `scale(${state.imageZoom}) rotate(${state.imageRotation}deg)`;
        image.style.transition = "transform 0.2s ease";
    }


    /* ========================================================
       14. MEDIA PLAYER
       ======================================================== */

    function initializeMediaPlayer() {
        const picker = $("media-picker");

        $("media-open")?.addEventListener("click", () => picker?.click());

        picker?.addEventListener("change", () => {
            const file = picker.files?.[0];
            if (!file) return;

            if (state.mediaURL) URL.revokeObjectURL(state.mediaURL);

            state.mediaURL = URL.createObjectURL(file);

            const audio = $("audio-player");
            const video = $("video-player");

            if (file.type.startsWith("audio/")) {
                audio.src = state.mediaURL;
                audio.classList.remove("hidden");
                video.classList.add("hidden");
                audio.load();
            } else if (file.type.startsWith("video/")) {
                video.src = state.mediaURL;
                video.classList.remove("hidden");
                audio.classList.add("hidden");
                video.load();
            } else {
                notify("That file is not a supported audio or video file.");
            }

            picker.value = "";
        });
    }


    /* ========================================================
       15. PDF READER
       ======================================================== */

    function initializePDFReader() {
        const picker = $("pdf-picker");

        $("pdf-open")?.addEventListener("click", () => picker?.click());

        picker?.addEventListener("change", () => {
            const file = picker.files?.[0];
            if (!file) return;

            if (state.pdfURL) URL.revokeObjectURL(state.pdfURL);

            state.pdfURL = URL.createObjectURL(file);

            const viewer = $("pdf-display");
            if (viewer) viewer.src = state.pdfURL;

            picker.value = "";
        });
    }


    /* ========================================================
       16. VORTEX BROWSER
       ======================================================== */

    function browserNavigate() {
        const address = $("browser-address");
        const content = $("browser-content");

        if (!address || !content) return;

        let destination = address.value.trim();

        if (!destination) return;

        if (!destination.includes(".") &&
            !destination.startsWith("http")) {
            destination =
                "https://www.google.com/search?q=" +
                encodeURIComponent(destination);
        } else if (!destination.startsWith("http://") &&
                   !destination.startsWith("https://")) {
            destination = "https://" + destination;
        }

        if (!validWebAddress(destination)) {
            notify("Please enter a valid web address.");
            return;
        }

        address.value = destination;

        state.browserHistory =
            state.browserHistory.slice(0, state.browserPosition + 1);

        state.browserHistory.push(destination);
        state.browserPosition = state.browserHistory.length - 1;

        writeStorage(STORAGE.history, state.browserHistory);

        loadBrowserPage(destination);
    }

    function loadBrowserPage(destination) {
        const content = $("browser-content");
        if (!content) return;

        content.replaceChildren();

        const message = document.createElement("p");
        message.textContent =
            "If this website allows embedding, it will appear below. Otherwise, use Open in New Tab.";

        const openExternal = document.createElement("button");
        openExternal.textContent = "Open in New Tab";

        openExternal.addEventListener("click", () => {
            window.open(destination, "_blank", "noopener,noreferrer");
        });

        const frame = document.createElement("iframe");
        frame.title = "Vortex Browser webpage";
        frame.src = destination;
        frame.referrerPolicy = "no-referrer";
        frame.setAttribute("sandbox",
            "allow-forms allow-scripts allow-same-origin allow-popups");

        content.append(message, openExternal, frame);
    }

    function browserBack() {
        if (state.browserPosition <= 0) return;

        state.browserPosition--;
        const destination = state.browserHistory[state.browserPosition];

        $("browser-address").value = destination;
        loadBrowserPage(destination);
    }

    function browserForward() {
        if (state.browserPosition >= state.browserHistory.length - 1) return;

        state.browserPosition++;
        const destination = state.browserHistory[state.browserPosition];

        $("browser-address").value = destination;
        loadBrowserPage(destination);
    }

    function browserRefresh() {
        const destination = $("browser-address")?.value;
        if (destination && validWebAddress(destination)) {
            loadBrowserPage(destination);
        }
    }

    function renderBookmarks() {
        const container = $("browser-bookmarks");
        if (!container) return;

        container.replaceChildren();

        const heading = document.createElement("h3");
        heading.textContent = "Bookmarks";
        container.appendChild(heading);

        const add = document.createElement("button");
        add.textContent = "+ Bookmark Current Page";

        add.addEventListener("click", () => {
            const address = $("browser-address")?.value;

            if (!address || !validWebAddress(address)) {
                notify("Open a valid page first.");
                return;
            }

            if (!state.bookmarks.includes(address)) {
                state.bookmarks.push(address);
                writeStorage(STORAGE.bookmarks, state.bookmarks);
                renderBookmarks();
            }
        });

        container.appendChild(add);

        state.bookmarks.forEach(url => {
            const button = document.createElement("button");
            button.textContent = new URL(url).hostname;

            button.addEventListener("click", () => {
                $("browser-address").value = url;
                loadBrowserPage(url);
            });

            container.appendChild(button);
        });
    }


    /* ========================================================
       17. GAMES LIBRARY
       ======================================================== */

    function addGame() {
        const name = prompt("Enter the game name:");
        if (!name) return;

        const url = prompt("Enter the game's website address:");

        if (!url || !validWebAddress(url)) {
            notify("Please enter a valid http or https address.");
            return;
        }

        const games = readStorage(STORAGE.games, []);
        games.push({ name, url });

        writeStorage(STORAGE.games, games);
        renderGames();
    }

    function renderGames() {
        const container = $("games-list");
        if (!container) return;

        container.replaceChildren();

        const games = readStorage(STORAGE.games, []);

        if (games.length === 0) {
            container.textContent = "No games added yet.";
            return;
        }

        games.forEach((game, index) => {
            const card = document.createElement("div");
            card.className = "game-card";

            const title = document.createElement("h3");
            title.textContent = "🎮 " + game.name;

            const launch = document.createElement("button");
            launch.textContent = "Play";
            launch.addEventListener("click", () => {
                window.open(game.url, "_blank", "noopener,noreferrer");
            });

            const remove = document.createElement("button");
            remove.textContent = "Remove";
            remove.addEventListener("click", () => {
                games.splice(index, 1);
                writeStorage(STORAGE.games, games);
                renderGames();
            });

            card.append(title, launch, remove);
            container.appendChild(card);
        });
    }


    /* ========================================================
       18. APP LIBRARY
       ======================================================== */

    function installWebApp() {
        const name = prompt("Enter the application name:");
        if (!name) return;

        const url = prompt("Enter the web application's address:");

        if (!url || !validWebAddress(url)) {
            notify("Please enter a valid web address.");
            return;
        }

        const apps = readStorage(STORAGE.installedApps, []);
        apps.push({ name, url });

        writeStorage(STORAGE.installedApps, apps);
        renderInstalledApps();
    }

    function renderInstalledApps() {
        const container = $("installed-apps");
        if (!container) return;

        container.replaceChildren();

        const apps = readStorage(STORAGE.installedApps, []);

        if (apps.length === 0) {
            container.textContent = "No web applications installed.";
            return;
        }

        apps.forEach((app, index) => {
            const card = document.createElement("div");
            card.className = "app-card";

            const title = document.createElement("h3");
            title.textContent = "🌐 " + app.name;

            const launch = document.createElement("button");
            launch.textContent = "Launch";
            launch.addEventListener("click", () => {
                window.open(app.url, "_blank", "noopener,noreferrer");
            });

            const remove = document.createElement("button");
            remove.textContent = "Uninstall";
            remove.addEventListener("click", () => {
                apps.splice(index, 1);
                writeStorage(STORAGE.installedApps, apps);
                renderInstalledApps();
            });

            card.append(title, launch, remove);
            container.appendChild(card);
        });
    }


    /* ========================================================
       19. RECYCLE BIN
       ======================================================== */

    function renderRecycleBin() {
        const container = $("recycle-bin-items");
        if (!container) return;

        container.replaceChildren();

        if (state.recycleBin.length === 0) {
            container.textContent = "The Recycle Bin is empty.";
            return;
        }

        state.recycleBin.forEach((item, index) => {
            const row = document.createElement("div");
            row.className = "file-item";
            row.textContent = "📄 " + item.name;

            const restore = document.createElement("button");
            restore.textContent = "Restore";
            restore.addEventListener("click", () => {
                notify(item.name + " is ready to be recreated.");
                state.recycleBin.splice(index, 1);
                writeStorage(STORAGE.recycleBin, state.recycleBin);
                renderRecycleBin();
            });

            row.appendChild(restore);
            container.appendChild(row);
        });
    }

    $("empty-recycle-bin")?.addEventListener("click", () => {
        if (!confirm("Permanently clear the Recycle Bin?")) return;

        state.recycleBin = [];
        writeStorage(STORAGE.recycleBin, state.recycleBin);
        renderRecycleBin();
    });


    /* ========================================================
       20. NOTIFICATIONS
       ======================================================== */

    function initializeNotifications() {
        $("notification-button")?.addEventListener("click", () => {
            togglePanel("notification-center");
            hide($("start-menu"));
        });

        $("clear-notifications")?.addEventListener("click", () => {
            const container = $("notification-list");
            if (container) container.textContent = "No new notifications.";
        });

        $("wifi-button")?.addEventListener("click", () => {
            notify("Network status is managed by your device.");
        });

        $("battery-button")?.addEventListener("click", () => {
            notify("Battery status is managed by your device.");
        });
    }

    function notify(message) {
        const container = $("notification-list");
        if (!container) return;

        const item = document.createElement("div");
        item.className = "notification";
        item.textContent = message;

        if (container.textContent.includes("No new notifications")) {
            container.replaceChildren();
        }

        container.prepend(item);
    }


    /* ========================================================
       21. CONTEXT MENU
       ======================================================== */

    function initializeContextMenu() {
        const desktop = $("desktop-area");
        const menu = $("desktop-context-menu");

        if (!desktop || !menu) return;

        desktop.addEventListener("contextmenu", event => {
            if (event.target.closest(".app-window")) return;

            event.preventDefault();

            show(menu);
            menu.style.left =
                Math.min(event.clientX, innerWidth - 220) + "px";
            menu.style.top =
                Math.min(event.clientY, innerHeight - 220) + "px";
        });

        document.addEventListener("click", event => {
            if (!menu.contains(event.target)) hide(menu);
        });

        $("context-refresh")?.addEventListener("click", () => {
            hide(menu);
            notify("Desktop refreshed.");
        });

        $("context-new-folder")?.addEventListener("click", () => {
            hide(menu);
            notify("Folders can be created in a future File Manager update.");
        });

        $("context-new-text")?.addEventListener("click", () => {
            hide(menu);
            openApp("text-editor");

            if ($("editor-text")) $("editor-text").value = "";
        });

        $("context-wallpaper")?.addEventListener("click", () => {
            hide(menu);
            openApp("settings");
            renderSettings("appearance");
        });

        $("context-display")?.addEventListener("click", () => {
            hide(menu);
            openApp("settings");
        });
    }


    /* ========================================================
       22. SEARCH
       ======================================================== */

    function initializeSearch() {
        const search = $("desktop-search-input");
        const results = $("search-results");

        if (!search || !results) return;

        search.addEventListener("input", () => {
            const query = search.value.trim().toLowerCase();

            results.replaceChildren();

            if (!query) return;

            APPS.filter(app =>
                app.name.toLowerCase().includes(query)
            ).forEach(app => {
                const button = createAppButton(app);
                results.appendChild(button);
            });
        });

        document.addEventListener("keydown", event => {
            if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
                event.preventDefault();
                show($("desktop-search"));
                search.focus();
            }

            if (event.key === "Escape") {
                hide($("desktop-search"));
                hide($("desktop-context-menu"));
                hide($("notification-center"));
                hide($("profile-panel"));
            }
        });
    }


    /* ========================================================
       23. VIRTUAL DESKTOPS
       ======================================================== */

    function initializeVirtualDesktops() {
        renderVirtualDesktops();

        $("add-virtual-desktop")?.addEventListener("click", () => {
            if (state.virtualDesktops.length >= 4) {
                notify("You can have up to four virtual desktops.");
                return;
            }

            state.virtualDesktops.push(
                "Desktop " + (state.virtualDesktops.length + 1)
            );

            renderVirtualDesktops();
        });
    }

    function renderVirtualDesktops() {
        const container = $("desktop-list");
        if (!container) return;

        container.replaceChildren();

        state.virtualDesktops.forEach((name, index) => {
            const button = document.createElement("button");
            button.textContent = name;

            if (index === state.activeDesktop) {
                button.classList.add("active");
            }

            button.addEventListener("click", () => {
                switchVirtualDesktop(index);
            });

            container.appendChild(button);
        });
    }

    function switchVirtualDesktop(index) {
        state.activeDesktop = index;

        $$(".app-window").forEach(windowElement => {
            const belongsHere =
                Number(windowElement.dataset.desktop || 0) === index;

            if (belongsHere) {
                if (!windowElement.classList.contains("minimized")) {
                    show(windowElement);
                }
            } else {
                hide(windowElement);
            }
        });

        renderVirtualDesktops();
        renderRunningApps();
    }


    /* ========================================================
       24. LOCK SCREEN
       ======================================================== */

    function initializeLockScreen() {
        $("lock-device")?.addEventListener("click", lockDevice);

        $("unlock-button")?.addEventListener("click", () => {
            hide($("lock-screen"));
            show($("vortex-desktop"));
        });
    }

    function lockDevice() {
        hide($("start-menu"));
        hide($("vortex-desktop"));
        show($("lock-screen"));

        if (state.currentUser) {
            updateUserInformation(state.currentUser);
        }
    }


    /* ========================================================
       25. USER PROFILE
       ======================================================== */

    function initializeProfile() {
        $("profile-logout")?.addEventListener("click", logout);

        $("profile-settings")?.addEventListener("click", () => {
            hide($("profile-panel"));
            openApp("settings");
        });
    }


    /* ========================================================
       26. SETTINGS
       ======================================================== */

    function loadSettings() {
        const settings = readStorage(STORAGE.settings, {});

        state.darkMode = settings.darkMode !== false;
        state.startupSound = settings.startupSound === true;

        document.body.classList.toggle("light-mode", !state.darkMode);

        if (settings.wallpaper) {
            $("desktop-background")?.style.setProperty(
                "background", settings.wallpaper
            );
        }

        if (settings.wallpaperImage) {
            $("desktop-background")?.style.setProperty(
                "background-image",
                `url("${settings.wallpaperImage}")`
            );
        }

        if (settings.compactTaskbar) {
            $("taskbar")?.classList.add("compact");
        }
    }

    function saveSettings(settings) {
        writeStorage(STORAGE.settings, settings);
    }

    function initializeSettings() {
        $("settings-navigation")?.addEventListener("click", event => {
            const button = event.target.closest("[data-settings]");
            if (!button) return;

            renderSettings(button.dataset.settings);
        });
    }

    function renderSettings(section) {
        const container = $("settings-content");
        if (!container) return;

        const settings = readStorage(STORAGE.settings, {});

        const pages = {
            appearance: `
                <h3>Appearance</h3>
                <p>Choose how VortexOS looks.</p>
                <button data-setting-action="dark">Dark Mode</button>
                <button data-setting-action="light">Light Mode</button>
                <h4>Wallpapers</h4>
                <button data-setting-action="wallpaper-blue">Vortex Blue</button>
                <button data-setting-action="wallpaper-purple">Vortex Purple</button>
                <button data-setting-action="wallpaper-dark">Deep Space</button>
                <button data-setting-action="wallpaper-upload">Choose Image</button>
            `,
            startup: `
                <h3>Startup</h3>
                <p>Choose your startup style.</p>
                <button data-setting-action="fast-startup">Fast Startup</button>
                <button data-setting-action="cinematic-startup">Cinematic Startup</button>
                <p>Current setting: ${settings.fastStartup ? "Fast" : "Cinematic"}</p>
            `,
            sound: `
                <h3>Sound</h3>
                <p>Control VortexOS sound preferences.</p>
                <button data-setting-action="sound-toggle">
                    ${settings.soundEnabled ? "Mute VortexOS" : "Enable VortexOS Sound"}
                </button>
                <p>Sound effects and music require suitable audio files to be added.</p>
            `,
            accounts: `
                <h3>Accounts</h3>
                <p>Current profile: ${escapeHTML(state.currentUser?.username || "Guest")}</p>
                <p>Local profiles are stored in this browser on this device.</p>
                <p>They are not secure multi-user authentication.</p>
            `,
            taskbar: `
                <h3>Taskbar</h3>
                <p>Customize the taskbar.</p>
                <button data-setting-action="compact-taskbar">Toggle Compact Taskbar</button>
            `,
            privacy: `
                <h3>Privacy</h3>
                <p>VortexOS stores preferences and local app data in this browser.</p>
                <button data-setting-action="clear-history">Clear Browser History</button>
                <button data-setting-action="clear-notes">Clear Quick Notes</button>
            `,
            updates: `
                <h3>Updates</h3>
                <p>Installed version: ${VERSION}</p>
                <p>Automatic update checking needs a version feed to be published with the website.</p>
                <p>VortexOS cannot update its own GitHub repository from this browser.</p>
            `,
            about: `
                <h3>About VortexOS</h3>
                <p>VortexOS is a browser-based desktop environment.</p>
                <p>Version ${VERSION}</p>
                <p>Created with HTML, CSS and JavaScript.</p>
            `
        };

        container.innerHTML = pages[section] || pages.appearance;
    }

    $("settings-content")?.addEventListener("click", event => {
        const button = event.target.closest("[data-setting-action]");
        if (!button) return;

        const action = button.dataset.settingAction;
        const settings = readStorage(STORAGE.settings, {});

        if (action === "dark") {
            settings.darkMode = true;
            document.body.classList.remove("light-mode");
        }

        if (action === "light") {
            settings.darkMode = false;
            document.body.classList.add("light-mode");
        }

        if (action === "fast-startup") {
            settings.fastStartup = true;
        }

        if (action === "cinematic-startup") {
            settings.fastStartup = false;
        }

        if (action === "sound-toggle") {
            settings.soundEnabled = !settings.soundEnabled;
            state.volumeMuted = !settings.soundEnabled;
        }

        if (action === "compact-taskbar") {
            settings.compactTaskbar = !settings.compactTaskbar;
            $("taskbar")?.classList.toggle("compact");
        }

        if (action === "wallpaper-blue") {
            settings.wallpaper = "linear-gradient(135deg,#030914,#07152d 60%,#101039)";
            delete settings.wallpaperImage;
            $("desktop-background").style.background = settings.wallpaper;
            $("desktop-background").style.backgroundImage = "";
        }

        if (action === "wallpaper-purple") {
            settings.wallpaper = "linear-gradient(135deg,#100c32,#30205d,#07152d)";
            delete settings.wallpaperImage;
            $("desktop-background").style.background = settings.wallpaper;
            $("desktop-background").style.backgroundImage = "";
        }

        if (action === "wallpaper-dark") {
            settings.wallpaper = "linear-gradient(135deg,#02040c,#10182b,#030914)";
            delete settings.wallpaperImage;
            $("desktop-background").style.background = settings.wallpaper;
            $("desktop-background").style.backgroundImage = "";
        }

        if (action === "wallpaper-upload") {
            chooseWallpaper();
            return;
        }

        if (action === "clear-history") {
            state.browserHistory = [];
            state.browserPosition = -1;
            writeStorage(STORAGE.history, []);
            notify("Browser history cleared.");
        }

        if (action === "clear-notes") {
            if (confirm("Clear your saved quick notes?")) {
                localStorage.removeItem(STORAGE.notes);
                if ($("quick-notes")) $("quick-notes").value = "";
            }
        }

        saveSettings(settings);
        renderSettings($("settings-content").dataset.section || "appearance");
    });

    function chooseWallpaper() {
        const picker = document.createElement("input");
        picker.type = "file";
        picker.accept = "image/*";

        picker.addEventListener("change", () => {
            const file = picker.files?.[0];
            if (!file) return;

            if (file.size > 2 * 1024 * 1024) {
                notify("Choose an image smaller than 2 MB.");
                return;
            }

            const reader = new FileReader();

            reader.onload = () => {
                const settings = readStorage(STORAGE.settings, {});
                settings.wallpaperImage = reader.result;
                delete settings.wallpaper;

                saveSettings(settings);

                $("desktop-background").style.backgroundImage =
                    `url("${reader.result}")`;

                notify("Wallpaper updated.");
            };

            reader.readAsDataURL(file);
        });

        picker.click();
    }


    /* ========================================================
       27. SOUND CONTROLS
       ======================================================== */

    function initializeSoundControls() {
        $("volume-button")?.addEventListener("click", () => {
            state.volumeMuted = !state.volumeMuted;

            $("volume-button").textContent =
                state.volumeMuted ? "🔇" : "🔊";

            notify(state.volumeMuted
                ? "VortexOS sound muted."
                : "VortexOS sound enabled.");
        });
    }


    /* ========================================================
       28. UPDATE NOTICE
       ======================================================== */

    function initializeUpdates() {
        $("update-now")?.addEventListener("click", () => {
            hide($("update-notification"));
            location.reload();
        });

        $("update-later")?.addEventListener("click", () => {
            hide($("update-notification"));
        });
    }


    /* ========================================================
       29. INITIALIZE APPLICATIONS
       ======================================================== */

    initializeFileManager();
    initializeTextEditor();
    initializeCalculator();
    initializeImageViewer();
    initializeMediaPlayer();
    initializePDFReader();

    console.log("VortexOS " + VERSION + " initialized successfully.");

})();
