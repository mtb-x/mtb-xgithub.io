(() => {
    const modal = document.getElementById("modal");
    const openButton = document.getElementById("settingsBtn");
    const saveButton = document.getElementById("applySettingsBtn");
    const restoreButton = document.getElementById("restoreSettingsBtn");
    const errorMessage = document.getElementById("validation-error-msg");
    const settingsScroll = document.getElementById("stackSettingsScroll");
    const defaultSettings = {
        stack: "ps", rangeMin: 1, rangeMax: 52, guessingType: "both", timerEnabled: false,
        timerSeconds: 5, autoRevealSeconds: 3, randomMode: "true-random", correctDelay: .5, incorrectDelay: 1,
        manualAutoSubmit: false, manualButtonVisibility: "show"
    };

    function readDraft() {
        return {
            stack: document.getElementById("stack-selector").value,
            rangeMin: Number(document.getElementById("stackRangeMin").value),
            rangeMax: Number(document.getElementById("stackRangeMax").value),
            guessingType: document.getElementById("stack-guessing-type").value,
            timerEnabled: document.getElementById("modal-timer-toggle").getAttribute("aria-checked") === "true",
            timerSeconds: Number(document.getElementById("modal-timer-duration").value),
            autoRevealSeconds: Number(document.getElementById("stackAutoRevealDelay").value),
            randomMode: document.querySelector('[data-random-mode][aria-pressed="true"]')?.dataset.randomMode || "true-random",
            manualAutoSubmit: document.querySelector('[data-manual-setting="autoSubmit"][aria-pressed="true"]')?.dataset.value === "on",
            manualButtonVisibility: document.querySelector('[data-manual-setting="buttonVisibility"][aria-pressed="true"]')?.dataset.value || "show",
            correctDelay: Number(document.getElementById("correctGuessDelay").value),
            incorrectDelay: Number(document.getElementById("incorrectGuessDelay").value)
        };
    }

    function validateDraft() {
        const settings = readDraft();
        let message = "";
        if (!Number.isInteger(settings.rangeMin) || !Number.isInteger(settings.rangeMax) || settings.rangeMin < 1 || settings.rangeMax > 52 || settings.rangeMin > settings.rangeMax) {
            message = "Choose a valid stack range from 1 to 52.";
        } else if (settings.rangeMax - settings.rangeMin + 1 < 4) {
            message = "Choose a range containing at least four positions.";
        } else if (![settings.correctDelay, settings.incorrectDelay].every(delay => Number.isFinite(delay) && delay >= 0 && delay <= 10)) {
            message = "Both answer delays must be between 0 and 10 seconds.";
        } else if (settings.timerEnabled && (!Number.isInteger(settings.timerSeconds) || settings.timerSeconds < 1 || settings.timerSeconds > 60)) {
            message = "The timer duration must be between 1 and 60 seconds.";
        } else if (!Number.isFinite(settings.autoRevealSeconds) || settings.autoRevealSeconds < .5 || settings.autoRevealSeconds > 60) {
            message = "The Auto play reveal delay must be between 0.5 and 60 seconds.";
        }
        errorMessage.textContent = message;
        saveButton.disabled = Boolean(message);
        return !message;
    }

    function setDraft(settings) {
        document.getElementById("stack-selector").value = settings.stack;
        document.getElementById("stackRangeMin").value = String(settings.rangeMin);
        document.getElementById("stackRangeMax").value = String(settings.rangeMax);
        document.getElementById("stack-guessing-type").value = settings.guessingType;
        document.getElementById("modal-timer-toggle").setAttribute("aria-checked", String(settings.timerEnabled));
        document.getElementById("modal-timer-toggle").setAttribute("aria-label", settings.timerEnabled ? "Timer on" : "Timer off");
        document.getElementById("modal-timer-duration").value = String(settings.timerSeconds);
        document.getElementById("stackAutoRevealDelay").value = String(settings.autoRevealSeconds);
        document.getElementById("correctGuessDelay").value = String(settings.correctDelay);
        document.getElementById("incorrectGuessDelay").value = String(settings.incorrectDelay);
        document.querySelectorAll("[data-random-mode]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.randomMode === settings.randomMode)));
        document.querySelectorAll('[data-manual-setting="autoSubmit"]').forEach(button => button.setAttribute("aria-pressed", String((button.dataset.value === "on") === settings.manualAutoSubmit)));
        document.querySelectorAll('[data-manual-setting="buttonVisibility"]').forEach(button => button.setAttribute("aria-pressed", String(button.dataset.value === settings.manualButtonVisibility)));
        updateTimerDraftState();
    }

    function syncDraftFromApplied() {
        setDraft(window.getStackTrainerSettings());
        validateDraft();
        settingsScroll.scrollTop = 0;
        document.querySelectorAll(".stack-settings-navigation button").forEach((button, index) => button.classList.toggle("is-active", index === 0));
    }

    function closeAndSave() {
        if (!validateDraft()) return;
        window.applyStackTrainerSettings(readDraft());
        modal.classList.remove("show");
        document.body.style.overflow = "";
        openButton.focus();
        window.showStackToast?.("Settings saved");
    }

    function updateTimerDraftState() {
        const enabled = document.getElementById("modal-timer-toggle").getAttribute("aria-checked") === "true";
        const duration = document.getElementById("modal-timer-duration");
        duration.disabled = !enabled;
        duration.closest(".stack-setting-timer").classList.toggle("is-disabled", !enabled);
        document.querySelectorAll(".stack-setting-step[data-target='modal-timer-duration']").forEach(button => {
            const value = Number(duration.value);
            const change = Number(button.dataset.change);
            button.disabled = !enabled || (change < 0 && value <= 1) || (change > 0 && value >= 60);
        });
    }

    openButton.addEventListener("click", () => {
        syncDraftFromApplied();
        window.setTimeout(() => document.getElementById("stack-guessing-type").focus(), 0);
    });

    saveButton.addEventListener("click", closeAndSave);
    restoreButton.addEventListener("click", () => {
        setDraft(defaultSettings);
        validateDraft();
    });

    modal.addEventListener("click", event => {
        if (event.target === modal) closeAndSave();
    });
    document.addEventListener("keydown", event => {
        if (event.key !== "Escape" || !modal.classList.contains("show")) return;
        event.preventDefault();
        closeAndSave();
    }, true);

    modal.addEventListener("input", validateDraft);
    modal.addEventListener("change", validateDraft);
    document.getElementById("modal-timer-toggle").addEventListener("click", event => {
        const toggle = event.currentTarget;
        toggle.setAttribute("aria-checked", String(toggle.getAttribute("aria-checked") !== "true"));
        toggle.setAttribute("aria-label", toggle.getAttribute("aria-checked") === "true" ? "Timer on" : "Timer off");
        updateTimerDraftState();
        validateDraft();
    });

    document.querySelectorAll("[data-random-mode]").forEach(button => {
        button.addEventListener("click", () => {
            if (button.disabled) return;
            document.querySelectorAll("[data-random-mode]").forEach(option => option.setAttribute("aria-pressed", String(option === button)));
            validateDraft();
        });
    });

    document.querySelectorAll("[data-manual-setting]").forEach(button => {
        button.addEventListener("click", () => {
            const setting = button.dataset.manualSetting;
            document.querySelectorAll(`[data-manual-setting="${setting}"]`).forEach(option => option.setAttribute("aria-pressed", String(option === button)));
            validateDraft();
        });
    });

    document.querySelectorAll("[data-target][data-change]").forEach(button => {
        button.addEventListener("click", () => {
            const input = document.getElementById(button.dataset.target);
            if (!input || button.disabled) return;
            const current = Number(input.value);
            const step = Number(input.step) || 1;
            const next = Math.min(Number(input.max), Math.max(Number(input.min), current + Number(button.dataset.change) * step));
            input.value = String(Number(next.toFixed(2)));
            input.dispatchEvent(new Event("input", { bubbles: true }));
            if (input.id.startsWith("quick-stack-range-") || input.id === "stackAutoRevealDelay") input.dispatchEvent(new Event("change", { bubbles: true }));
            if (input.id === "modal-timer-duration") updateTimerDraftState();
        });
    });

    document.querySelectorAll(".stack-settings-navigation button").forEach(button => {
        button.addEventListener("click", () => {
            document.querySelectorAll(".stack-settings-navigation button").forEach(item => item.classList.toggle("is-active", item === button));
            const section = document.getElementById(button.dataset.settingsTarget);
            const targetTop = section.getBoundingClientRect().top - settingsScroll.getBoundingClientRect().top + settingsScroll.scrollTop;
            settingsScroll.scrollTo({ top: Math.max(0, targetTop), behavior: "smooth" });
            const heading = section.querySelector("h3");
            heading.classList.remove("is-pulsing");
            void heading.offsetWidth;
            heading.classList.add("is-pulsing");
            heading.addEventListener("animationend", () => heading.classList.remove("is-pulsing"), { once: true });
        });
    });

    updateTimerDraftState();
    validateDraft();
})();
