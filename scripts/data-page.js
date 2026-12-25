(() => {
    const FORMAT = "mut-browser-data";
    const FORMAT_VERSION = 1;
    const HOLD_DURATION = 1200;
    const importButton = document.getElementById("importDataButton");
    const importFile = document.getElementById("importDataFile");
    const exportButton = document.getElementById("exportDataButton");
    const status = document.getElementById("dataStatus");
    const deleteButton = document.getElementById("deleteDataButton");
    const holdFill = document.getElementById("deleteHoldFill");
    const holdLabel = document.getElementById("deleteHoldLabel");
    const holdStatus = document.getElementById("deleteHoldStatus");
    const toastRegion = document.getElementById("dataToasts");
    let holdStartedAt = 0;
    let holdFrame = 0;
    let deleteCompleted = false;

    function readStorage(storage) {
        const entries = [];
        for (let index = 0; index < storage.length; index += 1) {
            const key = storage.key(index);
            if (key !== null) entries.push([key, storage.getItem(key)]);
        }
        return entries;
    }

    function showToast(messageText) {
        const toast = document.createElement("div");
        toast.className = "data-toast";
        toast.setAttribute("role", "status");
        const icon = document.createElement("strong");
        icon.className = "data-toast-icon";
        icon.setAttribute("aria-hidden", "true");
        icon.textContent = "✓";
        const message = document.createElement("span");
        message.textContent = messageText;
        toast.append(icon, message);
        toastRegion.appendChild(toast);
        window.setTimeout(() => {
            toast.classList.add("is-leaving");
            toast.addEventListener("animationend", () => toast.remove(), { once: true });
            window.setTimeout(() => toast.remove(), 400);
        }, 2800);
    }

    function makeExport() {
        return {
            format: FORMAT,
            version: FORMAT_VERSION,
            exportedAt: new Date().toISOString(),
            localStorage: readStorage(window.localStorage),
            sessionStorage: readStorage(window.sessionStorage)
        };
    }

    function isStorageEntries(value) {
        return Array.isArray(value) && value.every(entry => Array.isArray(entry) && entry.length === 2 && typeof entry[0] === "string" && (typeof entry[1] === "string" || entry[1] === null));
    }

    function validateImport(data) {
        if (!data || data.format !== FORMAT || data.version !== FORMAT_VERSION || !isStorageEntries(data.localStorage) || !isStorageEntries(data.sessionStorage)) {
            throw new Error("This file is not a supported MUT data export.");
        }
        return data;
    }

    function replaceStorage(storage, entries) {
        storage.clear();
        entries.forEach(([key, value]) => {
            if (value !== null) storage.setItem(key, value);
        });
    }

    function resetThemeAfterStorageChange() {
        const savedTheme = window.localStorage.getItem("mut-site-theme");
        if (savedTheme === "light" || savedTheme === "dark") {
            setSiteTheme(savedTheme);
        } else {
            setSiteTheme(matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
        }
        updateThemeToggle();
    }

    importButton.addEventListener("click", () => importFile.click());
    importFile.addEventListener("change", async () => {
        const file = importFile.files?.[0];
        if (!file) return;
        status.textContent = "Reading data file…";
        try {
            const imported = validateImport(JSON.parse(await file.text()));
            const previousLocal = readStorage(window.localStorage);
            const previousSession = readStorage(window.sessionStorage);
            try {
                replaceStorage(window.localStorage, imported.localStorage);
                replaceStorage(window.sessionStorage, imported.sessionStorage);
            } catch (error) {
                replaceStorage(window.localStorage, previousLocal);
                replaceStorage(window.sessionStorage, previousSession);
                throw error;
            }
            resetThemeAfterStorageChange();
            status.textContent = "";
            showToast("Your data was imported successfully.");
        } catch (error) {
            status.textContent = error instanceof SyntaxError
                ? "That file could not be read as JSON. Your current data is unchanged."
                : `${error.message || "The data could not be imported."} Your current data is unchanged.`;
        } finally {
            importFile.value = "";
        }
    });

    exportButton.addEventListener("click", () => {
        try {
            const file = new Blob([JSON.stringify(makeExport(), null, 2)], { type: "application/json" });
            const url = URL.createObjectURL(file);
            const link = document.createElement("a");
            link.href = url;
            link.download = `mut-browser-data-${new Date().toISOString().slice(0, 10)}.json`;
            document.body.append(link);
            link.click();
            link.remove();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
            status.textContent = "Your browser data was exported.";
        } catch (error) {
            status.textContent = "Your browser data could not be exported.";
        }
    });

    function resetHoldButton() {
        if (deleteCompleted) return;
        if (holdFrame) cancelAnimationFrame(holdFrame);
        holdFrame = 0;
        holdFill.style.transition = "width .2s";
        holdFill.style.width = "0%";
        holdStatus.textContent = "Released too soon — try again";
        window.setTimeout(() => { holdFill.style.transition = ""; }, 220);
    }

    function finishDelete() {
        if (deleteCompleted) return;
        deleteCompleted = true;
        if (holdFrame) cancelAnimationFrame(holdFrame);
        holdFrame = 0;
        try {
            window.localStorage.clear();
            window.sessionStorage.clear();
            resetThemeAfterStorageChange();
            deleteButton.classList.add("is-done");
            holdFill.style.width = "100%";
            holdLabel.textContent = "Deleted";
            holdStatus.textContent = "Browser data cleared";
            status.textContent = "";
            showToast("Your browser data was deleted.");
        } catch (error) {
            deleteCompleted = false;
            holdLabel.textContent = "Hold to delete";
            holdStatus.textContent = "Browser data could not be cleared. Try again.";
            holdFill.style.width = "0%";
        }
    }

    function updateHold(now) {
        const progress = Math.min(1, (now - holdStartedAt) / HOLD_DURATION);
        holdFill.style.width = `${progress * 100}%`;
        if (progress >= 1) {
            finishDelete();
        } else {
            holdFrame = requestAnimationFrame(updateHold);
        }
    }

    function startHold() {
        if (deleteCompleted) {
            deleteCompleted = false;
            deleteButton.classList.remove("is-done");
            holdFill.style.width = "0%";
            holdLabel.textContent = "Hold to delete";
            holdStatus.textContent = "Press and hold to delete";
        }
        holdStartedAt = performance.now();
        holdStatus.textContent = "Keep holding…";
        holdFrame = requestAnimationFrame(updateHold);
    }

    deleteButton.addEventListener("pointerdown", event => {
        if (event.button !== 0 && event.pointerType === "mouse") return;
        deleteButton.setPointerCapture(event.pointerId);
        startHold();
    });
    deleteButton.addEventListener("pointerup", resetHoldButton);
    deleteButton.addEventListener("pointercancel", resetHoldButton);
    deleteButton.addEventListener("pointerleave", () => { if (holdFrame) resetHoldButton(); });
    deleteButton.addEventListener("keydown", event => {
        if ((event.key === "Enter" || event.key === " ") && !event.repeat && !holdFrame) {
            event.preventDefault();
            startHold();
        }
    });
    deleteButton.addEventListener("keyup", event => {
        if (event.key === "Enter" || event.key === " ") resetHoldButton();
    });
    deleteButton.addEventListener("blur", () => { if (holdFrame) resetHoldButton(); });
})();
