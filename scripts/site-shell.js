/** Shared site chrome for the static pages. */
const navigationItems = [
    { page: "cards", label: "Card Generator", href: "cards.html" },
    { page: "stack", label: "Stack trainer", href: "stack.html", disabled: true },
    { page: "acaan", label: "ACAAN Calculator", href: "acaan.html" },
    { page: "selection-tracker", label: "Selection tracker", href: "selection-tracker.html" },
    { page: "ak47", label: "Slow card reveal", href: "ak47Card.html" }
];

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

        this.outerHTML = `<header class="site-header"><h1>${title}</h1><nav class="top-nav" aria-label="Main navigation"><div class="nav-links">${links}</div></nav></header>`;
    }
}

class SiteFooter extends HTMLElement {
    connectedCallback() {
        this.outerHTML = `<footer class="footer"><p>Playing card images from <a target="_blank" rel="noopener noreferrer" href="https://code.google.com/archive/p/vector-playing-cards/">Google Code Archive</a>. Favicon by <a target="_blank" rel="noopener noreferrer" href="https://www.flaticon.com/free-icons/playing-cards">Flaticon</a>.</p></footer>`;
    }
}

customElements.define("site-header", SiteHeader);
customElements.define("site-footer", SiteFooter);
