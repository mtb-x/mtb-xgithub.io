(() => {
    const tabList = document.querySelector(".stack-mode-tabs");
    if (!tabList) return;

    const allTabs = [...tabList.querySelectorAll('[role="tab"]')];
    const tabs = allTabs.filter(tab => tab.getAttribute("aria-disabled") !== "true");
    const indicator = tabList.querySelector(".stack-mode-indicator");
    const panels = tabs.map(tab => document.getElementById(tab.getAttribute("aria-controls")));
    const disabledTabs = allTabs.filter(tab => tab.getAttribute("aria-disabled") === "true");
    const tooltipContainer = tabList.parentElement;

    function setComingSoonVisible(disabledTab, tooltip, isVisible) {
        if (!tooltip || !disabledTab) return;
        if (isVisible) {
            const tabRect = disabledTab.getBoundingClientRect();
            const containerRect = tooltipContainer.getBoundingClientRect();
            tooltip.style.left = `${tabRect.left - containerRect.left + tabRect.width / 2}px`;
            tooltip.hidden = false;
        } else {
            tooltip.hidden = true;
        }
    }

    disabledTabs.forEach(disabledTab => {
        const tooltip = document.getElementById(disabledTab.getAttribute("aria-describedby"));
        disabledTab.addEventListener("pointerenter", () => setComingSoonVisible(disabledTab, tooltip, true));
        disabledTab.addEventListener("pointerleave", () => setComingSoonVisible(disabledTab, tooltip, false));
        disabledTab.addEventListener("focus", () => setComingSoonVisible(disabledTab, tooltip, true));
        disabledTab.addEventListener("blur", () => setComingSoonVisible(disabledTab, tooltip, false));
        disabledTab.addEventListener("click", event => event.preventDefault());
    });

    function moveIndicator(tab) {
        indicator.style.left = `${tab.offsetLeft}px`;
        indicator.style.top = `${tab.offsetTop}px`;
        indicator.style.width = `${tab.offsetWidth}px`;
        indicator.style.height = `${tab.offsetHeight}px`;
    }

    function activateTab(selectedTab, moveFocus = false) {
        const selectedIndex = tabs.indexOf(selectedTab);
        tabs.forEach((tab, index) => {
            const isSelected = index === selectedIndex;
            tab.classList.toggle("is-active", isSelected);
            tab.setAttribute("aria-selected", String(isSelected));
            tab.tabIndex = isSelected ? 0 : -1;
            panels[index].hidden = !isSelected;
            panels[index].classList.toggle("is-active", isSelected);
        });
        moveIndicator(selectedTab);
        document.dispatchEvent(new Event("stack-mode-change"));
        if (selectedTab.id === "tab-manual-input" && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
            const storageKey = "mut-stack-manual-keyboard-modal-seen-v1";
            let alreadySeen = false;
            try { alreadySeen = localStorage.getItem(storageKey) === "true"; } catch { /* Help can still appear for this visit. */ }
            if (!alreadySeen) {
                const modal = document.getElementById("manualKeyboardModal");
                const closeButton = document.getElementById("closeManualKeyboardModal");
                modal.classList.add("show");
                document.body.style.overflow = "hidden";
                closeButton.focus();
                const onBackdrop = event => { if (event.target === modal) closeModal(); };
                const onEscape = event => { if (event.key === "Escape") closeModal(); };
                const closeModal = () => {
                    modal.classList.remove("show");
                    document.body.style.overflow = "";
                    selectedTab.focus();
                    modal.removeEventListener("click", onBackdrop);
                    document.removeEventListener("keydown", onEscape);
                    closeButton.removeEventListener("click", closeModal);
                };
                closeButton.addEventListener("click", closeModal, { once: true });
                modal.addEventListener("click", onBackdrop);
                document.addEventListener("keydown", onEscape);
                try { localStorage.setItem(storageKey, "true"); } catch { /* Avoid blocking mode selection when storage is unavailable. */ }
            }
        }
        if (moveFocus) selectedTab.focus();
    }

    tabs.forEach((tab, index) => {
        tab.addEventListener("click", () => activateTab(tab));
        tab.addEventListener("keydown", event => {
            let nextIndex = index;
            if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
            else if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
            else if (event.key === "Home") nextIndex = 0;
            else if (event.key === "End") nextIndex = tabs.length - 1;
            else return;
            event.preventDefault();
            activateTab(tabs[nextIndex], true);
        });
    });

    const activeTab = tabs.find(tab => tab.getAttribute("aria-selected") === "true") || tabs[0];
    requestAnimationFrame(() => {
        moveIndicator(activeTab);
        requestAnimationFrame(() => tabList.classList.add("is-ready"));
    });
    if ("ResizeObserver" in window) new ResizeObserver(() => moveIndicator(activeTabForResize())).observe(tabList);
    else window.addEventListener("resize", () => moveIndicator(activeTabForResize()));

    function activeTabForResize() {
        return tabs.find(tab => tab.getAttribute("aria-selected") === "true") || tabs[0];
    }
})();
