/** Shared site chrome for the static pages. */
const navigationCategories = [
    {
        id: "virtual-spectator",
        label: "Virtual Spectator",
        pages: [
            { page: "cards", label: "Card Generator", href: "cards.html", description: "Generate playing cards with custom settings." },
            { page: "number-generator", label: "Number Generator", href: "number-generator.html", description: "Pick random numbers from a range you choose." },
            { page: "stop-tool", label: "Stop Tool", href: "stop-tool.html", description: "Wait for a random signal, then say stop." },
            { page: "ak47", label: "Slow card reveal", href: "ak47Card.html", description: "Reveal a card one clue at a time." }
        ]
    },
    {
        id: "training-tools",
        label: "Training tools",
        pages: [
            { page: "stack", label: "Stack trainer", href: "stack.html", description: "Practice recalling card positions in a stack." },
            { page: "acaan", label: "ACAAN calculator", href: "acaan.html", description: "Work out a named card at a chosen number." },
            { page: "selection-tracker", label: "Selection tracker", href: "selection-tracker.html", description: "Track selected cards across multiple choices." }
        ]
    }
];

const directNavigationItems = [
    navigationCategories[1].pages.find(item => item.page === "selection-tracker"),
    navigationCategories[0].pages.find(item => item.page === "cards"),
    navigationCategories[0].pages.find(item => item.page === "number-generator"),
    navigationCategories[1].pages.find(item => item.page === "stack")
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

    const currentTheme = rootElement.dataset.theme === "dark" ? "dark" : "light";
    button.querySelector(".theme-icon").textContent = currentTheme === "light" ? "☼" : "☾";
    button.dataset.themeState = currentTheme;
    button.setAttribute("aria-checked", String(currentTheme === "dark"));
    button.setAttribute("aria-label", `${currentTheme === "dark" ? "Dark" : "Light"} theme`);
}

if (new URLSearchParams(window.location.search).has("mut-theme")) {
    try {
        const cleanUrl = new URL(window.location.href);
        cleanUrl.searchParams.delete("mut-theme");
        history.replaceState(history.state, "", cleanUrl.href);
    } catch (error) {}
}

try {
    const savedTheme = localStorage.getItem(themeStorageKey);
    setSiteTheme(savedTheme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
} catch (error) {
    setSiteTheme(matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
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
        const currentCategory = navigationCategories.find(category => category.pages.some(item => item.page === currentPage));
        const eyebrow = currentCategory?.label || "Magic Utility Tools";
        const renderPageCard = item => {
            const current = item.page === currentPage;
            if (item.disabled) {
                return `<div class="nav-page-card nav-page-card-disabled"><span class="nav-page-card-heading"><strong>${item.label}</strong><span class="coming-soon-pill">${item.badge || "Coming soon"}</span></span><span class="nav-page-card-description">${item.description || "Coming soon."}</span></div>`;
            }
            return `<a class="nav-page-card${current ? " active-page" : ""}" href="${item.href}"${current ? ' aria-current="page"' : ""}><span class="nav-page-card-heading"><strong>${item.label}</strong><span class="nav-page-card-arrow" aria-hidden="true">↗</span></span><span class="nav-page-card-description">${item.description || ""}</span></a>`;
        };
        const directLinks = directNavigationItems.map(item => {
            const current = item.page === currentPage;
            if (item.disabled) {
                return `<a class="nav-direct-link nav-disabled-link" role="link" aria-disabled="true" tabindex="0" data-tooltip="${item.badge || "Coming soon"}">${item.label}</a>`;
            }
            return `<a class="nav-direct-link${current ? " active-page" : ""}" data-page="${item.page}" href="${item.href}"${current ? ' aria-current="page"' : ""}>${item.label}</a>`;
        }).join("");
        const categorySections = navigationCategories.map(category =>
            `<section class="more-tools-section"><h2>${category.label}</h2><div class="more-tools-cards">${category.pages.map(renderPageCard).join("")}</div></section>`
        ).join("");
        this.outerHTML = `<header class="site-header"><button class="mobile-menu-button" type="button" aria-label="Open tools menu" aria-expanded="false" aria-controls="more-tools-panel"><span class="mobile-menu-icon" aria-hidden="true"><i></i><i></i><i></i></span></button><a class="site-brand" href="cards.html" aria-label="M.U.T. home"><span class="brand-mark">M.U.T.</span><span class="brand-caption">Magic Utility Tools</span></a><nav class="top-nav" aria-label="Main navigation"><div class="nav-links">${directLinks}<div class="more-tools" data-more-tools><button class="more-tools-button" type="button" aria-expanded="false" aria-controls="more-tools-panel"><span>All tools</span><span class="all-tools-icon" aria-hidden="true"><i></i><i></i><i></i></span></button><div class="more-tools-panel" id="more-tools-panel" role="region" aria-label="All tools" aria-hidden="true" inert><div class="more-tools-content">${categorySections}</div></div></div></div></nav><div class="header-actions"><a class="feedback-nav-button${currentPage === "feedback" ? " is-current" : ""}" href="feedback.html" aria-label="Feedback" title="Feedback"${currentPage === "feedback" ? ' aria-current="page"' : ""}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H6l-3 2v-5.1A7.5 7.5 0 1 1 20 11.5Z"/><path d="M8 11.5h.01M12 11.5h.01M16 11.5h.01"/></svg><span>Feedback</span></a><button class="theme-toggle" type="button" role="switch" aria-checked="false" aria-label="Light theme"><span class="theme-toggle-thumb"><span class="theme-icon" aria-hidden="true"></span></span></button></div></header><div class="page-intro"><p>${eyebrow}</p><h1>${title}</h1><span class="intro-spark" aria-hidden="true">✦</span></div>`;

        const themeButton = document.querySelector(".theme-toggle");
        const moreTools = document.querySelector("[data-more-tools]");
        const moreToolsButton = moreTools.querySelector(".more-tools-button");
        const mobileMenuButton = document.querySelector(".mobile-menu-button");
        const moreToolsPanel = moreTools.querySelector(".more-tools-panel");
        const setMoreToolsOpen = isOpen => {
            moreTools.classList.toggle("is-open", isOpen);
            document.body.classList.toggle("has-all-tools-open", isOpen);
            mobileMenuButton.classList.toggle("is-open", isOpen);
            moreToolsButton.setAttribute("aria-expanded", String(isOpen));
            mobileMenuButton.setAttribute("aria-expanded", String(isOpen));
            mobileMenuButton.setAttribute("aria-label", isOpen ? "Close tools menu" : "Open tools menu");
            moreToolsPanel.setAttribute("aria-hidden", String(!isOpen));
            moreToolsPanel.inert = !isOpen;
        };
        moreToolsButton.addEventListener("click", () => setMoreToolsOpen(!moreTools.classList.contains("is-open")));
        mobileMenuButton.addEventListener("click", () => setMoreToolsOpen(!moreTools.classList.contains("is-open")));
        document.addEventListener("click", event => {
            if (!moreTools.contains(event.target) && !mobileMenuButton.contains(event.target)) setMoreToolsOpen(false);
        });
        document.addEventListener("keydown", event => {
            if (event.key === "Escape" && moreTools.classList.contains("is-open")) {
                setMoreToolsOpen(false);
                (mobileMenuButton.getClientRects().length ? mobileMenuButton : moreToolsButton).focus();
            }
        });
        themeButton.addEventListener("click", () => {
            const nextTheme = rootElement.dataset.theme === "dark" ? "light" : "dark";
            setSiteTheme(nextTheme, true);
            updateThemeToggle(themeButton);
        });
        updateThemeToggle(themeButton);
        const feedbackButton = document.querySelector(".feedback-nav-button");
        const feedbackStrength = 30;
        feedbackButton.addEventListener("pointermove", event => {
            if (event.pointerType === "touch" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
            const rect = feedbackButton.getBoundingClientRect();
            const dx = event.clientX - (rect.left + rect.width / 2);
            const dy = event.clientY - (rect.top + rect.height / 2);
            const distance = Math.hypot(dx, dy);
            const maxDistance = Math.max(rect.width, rect.height) * 1.2;
            if (distance < maxDistance) {
                const factor = (1 - distance / maxDistance) * feedbackStrength / maxDistance;
                feedbackButton.style.transform = `translate(${dx * factor}px, ${dy * factor}px)`;
            }
        });
        feedbackButton.addEventListener("pointerleave", () => { feedbackButton.style.transform = "translate(0, 0)"; });
    }
}

class SiteFooter extends HTMLElement {
    connectedCallback() {
        const version = typeof window.MUT_SITE_VERSION === "string" ? window.MUT_SITE_VERSION : "development";
        this.outerHTML = `<footer class="footer"><p>Playing card images from <a target="_blank" rel="noopener noreferrer" href="https://code.google.com/archive/p/vector-playing-cards/">Google Code Archive</a>. Favicon by <a target="_blank" rel="noopener noreferrer" href="https://www.flaticon.com/free-icons/playing-cards">Flaticon</a>. <a href="data.html">Click here to manage local site data</a>.</p><p class="footer-version">Version: <span class="site-version">${version}</span></p></footer>`;
    }
}

customElements.define("site-header", SiteHeader);
customElements.define("site-footer", SiteFooter);
