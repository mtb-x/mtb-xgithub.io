/** Shared site chrome for the static pages. */
const navigationItems = [
    { page: "cards", label: "Card Generator", href: "cards.html" },
    { page: "number-generator", label: "Number Generator", href: "number-generator.html" },
    { page: "stack", label: "Stack trainer", href: "stack.html", disabled: true },
    { page: "acaan", label: "ACAAN Calculator", href: "acaan.html" },
    { page: "selection-tracker", label: "Selection tracker", href: "selection-tracker.html" },
    { page: "ak47", label: "Slow card reveal", href: "ak47Card.html" }
];

const themeStorageKey = "mut-site-theme";
const rootElement = document.documentElement;

let siteMessageModal;
let siteMessageReturnFocus;

function showSiteMessage(message, title = "Something needs your attention") {
    if (!siteMessageModal) {
        siteMessageModal = document.createElement("div");
        siteMessageModal.className = "modal site-message";
        siteMessageModal.setAttribute("role", "alertdialog");
        siteMessageModal.setAttribute("aria-modal", "true");
        siteMessageModal.setAttribute("aria-labelledby", "siteMessageTitle");
        siteMessageModal.setAttribute("aria-describedby", "siteMessageText");
        siteMessageModal.inert = true;

        const content = document.createElement("div");
        content.className = "modal-content";
        const heading = document.createElement("h2");
        heading.id = "siteMessageTitle";
        const text = document.createElement("p");
        text.id = "siteMessageText";
        const actions = document.createElement("div");
        actions.className = "site-message-actions";
        const closeButton = document.createElement("button");
        closeButton.type = "button";
        closeButton.textContent = "Got it";
        actions.append(closeButton);
        content.append(heading, text, actions);
        siteMessageModal.append(content);
        document.body.append(siteMessageModal);

        const closeMessage = () => {
            siteMessageModal.classList.remove("show");
            siteMessageModal.setAttribute("aria-hidden", "true");
            siteMessageModal.inert = true;
            document.body.style.overflow = "";
            if (siteMessageReturnFocus?.isConnected) siteMessageReturnFocus.focus();
        };

        closeButton.addEventListener("click", closeMessage);
        siteMessageModal.addEventListener("click", event => {
            if (event.target === siteMessageModal) closeMessage();
        });
        document.addEventListener("keydown", event => {
            if (!siteMessageModal.classList.contains("show")) return;
            if (event.key === "Escape") closeMessage();
            if (event.key === "Tab") {
                event.preventDefault();
                closeButton.focus();
            }
        });
    }

    siteMessageReturnFocus = document.activeElement;
    siteMessageModal.querySelector("#siteMessageTitle").textContent = title;
    siteMessageModal.querySelector("#siteMessageText").textContent = message;
    siteMessageModal.removeAttribute("aria-hidden");
    siteMessageModal.inert = false;
    siteMessageModal.classList.add("show");
    document.body.style.overflow = "hidden";
    siteMessageModal.querySelector("button").focus();
}

function clearHistoryWithEffect(historyList) {
    const tiles = [...historyList.children].filter(tile => !tile.classList.contains("is-shattering"));
    if (tiles.length === 0) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        tiles.forEach(tile => tile.remove());
        return;
    }

    function setBurstOffset(tile, xName, yName, distance) {
        const angle = Math.random() * Math.PI * 2;
        const travel = distance * (.65 + Math.random() * .7);
        tile.style.setProperty(xName, `${Math.cos(angle) * travel}px`);
        tile.style.setProperty(yName, `${Math.sin(angle) * travel}px`);
    }

    tiles.forEach(tile => {
        setBurstOffset(tile, "--burst-x", "--burst-y", 30);
        setBurstOffset(tile, "--shard-one-x", "--shard-one-y", 38);
        setBurstOffset(tile, "--shard-two-x", "--shard-two-y", 34);
        tile.style.setProperty("--burst-rotation", `${Math.random() * 40 - 20}deg`);
        tile.style.setProperty("--shard-one-rotation", `${Math.random() * 180 - 90}deg`);
        tile.style.setProperty("--shard-two-rotation", `${Math.random() * 180 - 90}deg`);
        tile.style.setProperty("--burst-delay", `${Math.random() * 70}ms`);
        tile.classList.add("is-shattering");
    });

    window.setTimeout(() => tiles.forEach(tile => tile.remove()), 570);
}

function setSiteTheme(theme, persist = false) {
    const nextTheme = theme === "dark" ? "dark" : "light";
    rootElement.dataset.theme = nextTheme;
    if (persist) {
        try { localStorage.setItem(themeStorageKey, nextTheme); } catch (error) {}
    }
}

function updateThemeToggle(button = document.querySelector(".theme-toggle")) {
    if (!button) return;

    const nextTheme = rootElement.dataset.theme === "dark" ? "light" : "dark";
    button.querySelector(".theme-label").textContent = `${nextTheme === "light" ? "Light" : "Dark"} theme`;
    button.querySelector(".theme-icon").textContent = nextTheme === "light" ? "☼" : "☾";
    button.setAttribute("aria-label", `Switch to ${nextTheme} theme`);
}

function saveFileThemeToUrl(theme) {
    if (window.location.protocol !== "file:") return;
    try {
        const currentUrl = new URL(window.location.href);
        currentUrl.searchParams.set("mut-theme", theme);
        history.replaceState(history.state, "", currentUrl.href);
    } catch (error) {}
}

const themeFromUrl = new URLSearchParams(window.location.search).get("mut-theme");
if (themeFromUrl === "light" || themeFromUrl === "dark") {
    setSiteTheme(themeFromUrl, true);
} else {
    try {
        const savedTheme = localStorage.getItem(themeStorageKey);
        setSiteTheme(savedTheme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
    } catch (error) {
        setSiteTheme(matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    }
}

// localStorage is shared by all same-origin pages and persists until cleared.
// The storage event keeps other open site tabs in sync with theme changes.
window.addEventListener("storage", event => {
    if (event.key !== themeStorageKey || !["light", "dark"].includes(event.newValue)) return;
    setSiteTheme(event.newValue);
    updateThemeToggle();
});

class SiteHeader extends HTMLElement {
    connectedCallback() {
        const currentPage = this.getAttribute("page");
        const title = this.getAttribute("title") || "Magic Utilities";
        const links = navigationItems.map(item => {
            const current = item.page === currentPage;
            if (current) {
                return `<a class="active-page" aria-current="page">${item.label}</a>`;
            }
            if (item.disabled) {
                return `<a class="nav-button dead-link" aria-disabled="true">${item.label}</a>`;
            }
            return `<a class="nav-button" href="${item.href}">${item.label}</a>`;
        }).join("");

        this.outerHTML = `<header class="site-header"><a class="site-brand" href="cards.html" aria-label="M.U.T. home"><span class="brand-mark">M.U.T.</span><span class="brand-caption">Magic Utility Tools</span></a><nav class="top-nav" aria-label="Main navigation"><div class="nav-links">${links}</div></nav><button class="theme-toggle" type="button" aria-label="Switch theme"><span class="theme-icon" aria-hidden="true"></span><span class="theme-label"></span></button></header><div class="page-intro"><p>Magic Utility Tools</p><h1>${title}</h1><span class="intro-spark" aria-hidden="true">✦</span></div>`;

        const themeButton = document.querySelector(".theme-toggle");
        if (window.location.protocol === "file:") {
            document.querySelectorAll(".site-header a[href]").forEach(link => {
                link.addEventListener("click", () => {
                    const destination = new URL(link.href);
                    destination.searchParams.set("mut-theme", rootElement.dataset.theme);
                    link.href = destination.href;
                });
            });
        }
        themeButton.addEventListener("click", () => {
            const nextTheme = rootElement.dataset.theme === "dark" ? "light" : "dark";
            setSiteTheme(nextTheme, true);
            saveFileThemeToUrl(nextTheme);
            updateThemeToggle(themeButton);
        });
        updateThemeToggle(themeButton);
    }
}

class SiteFooter extends HTMLElement {
    connectedCallback() {
        this.outerHTML = `<footer class="footer"><p>Playing card images from <a target="_blank" rel="noopener noreferrer" href="https://code.google.com/archive/p/vector-playing-cards/">Google Code Archive</a>. Favicon by <a target="_blank" rel="noopener noreferrer" href="https://www.flaticon.com/free-icons/playing-cards">Flaticon</a>.</p></footer>`;
    }
}

customElements.define("site-header", SiteHeader);
customElements.define("site-footer", SiteFooter);
