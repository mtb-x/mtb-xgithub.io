const stackSelector = document.getElementById("stack-selector");
const quickStackSelector = document.getElementById("quick-stack-selector");
const stackMinInput = document.getElementById("stackRangeMin");
const stackMaxInput = document.getElementById("stackRangeMax");
const quickStackMinInput = document.getElementById("quick-stack-range-min");
const quickStackMaxInput = document.getElementById("quick-stack-range-max");
const correctGuessDelayInput = document.getElementById("correctGuessDelay");
const incorrectGuessDelayInput = document.getElementById("incorrectGuessDelay");
const guessingTypeInput = document.getElementById("stack-guessing-type");
const quickTimerToggle = document.getElementById("quick-timer-toggle");
const modalTimerToggle = document.getElementById("modal-timer-toggle");
const quickTimerDuration = document.getElementById("quick-timer-duration");
const modalTimerDuration = document.getElementById("modal-timer-duration");
const autoRevealDelayInput = document.getElementById("stackAutoRevealDelay");
const SETTINGS_STORAGE_KEY = "mut-stack-trainer-settings-v1";
const DEFAULT_STACK_SETTINGS = {
    stack: "ps",
    rangeMin: 1,
    rangeMax: 52,
    guessingType: "both",
    timerEnabled: false,
    timerSeconds: 5,
    autoRevealSeconds: 3,
    randomMode: "true-random",
    manualAutoSubmit: false,
    manualButtonVisibility: "show",
    correctDelay: 0.5,
    incorrectDelay: 1
};

let stackRange = null;
let stackRangeLower = DEFAULT_STACK_SETTINGS.rangeMin;
let stackRangeUpper = DEFAULT_STACK_SETTINGS.rangeMax;
let correctGuessDelayMs = DEFAULT_STACK_SETTINGS.correctDelay * 1000;
let incorrectGuessDelayMs = DEFAULT_STACK_SETTINGS.incorrectDelay * 1000;
let current_stack = particle_stack;
let appliedStackSettings = { ...DEFAULT_STACK_SETTINGS };

function readSavedStackSettings() {
    try {
        const stored = JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY) || "{}");
        return stored && typeof stored === "object" ? { ...DEFAULT_STACK_SETTINGS, ...stored } : { ...DEFAULT_STACK_SETTINGS };
    } catch {
        return { ...DEFAULT_STACK_SETTINGS };
    }
}

function updateStackRange() {
    stackRange = Object.fromEntries(Object.entries(current_stack).map(([key, value]) => [value, key]));
}

function updateTimerControlState() {
    const enabled = appliedStackSettings.timerEnabled;
    const seconds = appliedStackSettings.timerSeconds;
    [quickTimerToggle, modalTimerToggle].forEach(toggle => {
        toggle.setAttribute("aria-checked", String(enabled));
        toggle.setAttribute("aria-label", enabled ? "Timer on" : "Timer off");
    });
    [quickTimerDuration, modalTimerDuration].forEach(input => {
        input.value = String(seconds);
        input.disabled = !enabled;
    });
    document.querySelectorAll(".stack-timer-setting, .stack-setting-timer").forEach(row => row.classList.toggle("is-disabled", !enabled));
    document.querySelectorAll(".stack-timer-step, .stack-setting-step").forEach(button => {
        const change = Number(button.dataset.change);
        button.disabled = !enabled || (change < 0 && seconds <= 1) || (change > 0 && seconds >= 60);
    });
}

function applyStackTrainerSettings(nextSettings, { persist = true, dispatch = true } = {}) {
    const candidate = { ...DEFAULT_STACK_SETTINGS, ...nextSettings };
    const stack = candidate.stack === "newdeck" ? "newdeck" : "ps";
    let min = Number(candidate.rangeMin);
    let max = Number(candidate.rangeMax);
    if (!Number.isInteger(min) || min < 1 || min > 49) min = DEFAULT_STACK_SETTINGS.rangeMin;
    if (!Number.isInteger(max) || max < 4 || max > 52) max = DEFAULT_STACK_SETTINGS.rangeMax;
    if (max - min < 3) {
        min = DEFAULT_STACK_SETTINGS.rangeMin;
        max = DEFAULT_STACK_SETTINGS.rangeMax;
    }
    const guessingType = ["both", "cards", "positions"].includes(candidate.guessingType) ? candidate.guessingType : "both";
    const timerSeconds = Number(candidate.timerSeconds);
    const autoRevealSeconds = Number(candidate.autoRevealSeconds);
    const correctDelay = Number(candidate.correctDelay);
    const incorrectDelay = Number(candidate.incorrectDelay);
    appliedStackSettings = {
        stack,
        rangeMin: min,
        rangeMax: max,
        guessingType,
        timerEnabled: candidate.timerEnabled === true,
        timerSeconds: Number.isInteger(timerSeconds) && timerSeconds >= 1 && timerSeconds <= 60 ? timerSeconds : 5,
        autoRevealSeconds: Number.isFinite(autoRevealSeconds) && autoRevealSeconds >= .5 && autoRevealSeconds <= 60 ? autoRevealSeconds : 3,
        randomMode: candidate.randomMode === "intelligent" ? "intelligent" : "true-random",
        manualAutoSubmit: candidate.manualAutoSubmit === true,
        manualButtonVisibility: candidate.manualButtonVisibility === "hide" ? "hide" : "show",
        correctDelay: Number.isFinite(correctDelay) && correctDelay >= 0 && correctDelay <= 10 ? correctDelay : .5,
        incorrectDelay: Number.isFinite(incorrectDelay) && incorrectDelay >= 0 && incorrectDelay <= 10 ? incorrectDelay : 1
    };

    stackSelector.value = appliedStackSettings.stack;
    quickStackSelector.value = appliedStackSettings.stack;
    current_stack = appliedStackSettings.stack === "newdeck" ? new_deck_stack : particle_stack;
    updateStackRange();
    stackRangeLower = appliedStackSettings.rangeMin;
    stackRangeUpper = appliedStackSettings.rangeMax;
    correctGuessDelayMs = appliedStackSettings.correctDelay * 1000;
    incorrectGuessDelayMs = appliedStackSettings.incorrectDelay * 1000;

    stackMinInput.value = String(appliedStackSettings.rangeMin);
    stackMaxInput.value = String(appliedStackSettings.rangeMax);
    quickStackMinInput.value = String(appliedStackSettings.rangeMin);
    quickStackMaxInput.value = String(appliedStackSettings.rangeMax);
    guessingTypeInput.value = appliedStackSettings.guessingType;
    autoRevealDelayInput.value = String(appliedStackSettings.autoRevealSeconds);
    correctGuessDelayInput.value = String(appliedStackSettings.correctDelay);
    incorrectGuessDelayInput.value = String(appliedStackSettings.incorrectDelay);
    document.querySelectorAll("[data-random-mode]").forEach(button => {
        button.setAttribute("aria-pressed", String(button.dataset.randomMode === appliedStackSettings.randomMode));
    });
    updateTimerControlState();

    if (persist) {
        try {
            localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(appliedStackSettings));
        } catch {
            // Settings still apply for this page session if browser storage is unavailable.
        }
    }
    if (dispatch) document.dispatchEvent(new Event("stack-trainer-config-change"));
}

function adjustQuickRange(changedInput) {
    let min = Number(quickStackMinInput.value);
    let max = Number(quickStackMaxInput.value);
    if (!Number.isInteger(min)) min = appliedStackSettings.rangeMin;
    if (!Number.isInteger(max)) max = appliedStackSettings.rangeMax;
    min = Math.min(49, Math.max(1, min));
    max = Math.min(52, Math.max(4, max));
    if (changedInput === quickStackMinInput && min > max - 3) min = max - 3;
    if (changedInput === quickStackMaxInput && max < min + 3) max = min + 3;
    applyStackTrainerSettings({ ...appliedStackSettings, rangeMin: min, rangeMax: max });
}

window.getStackTrainerSettings = () => ({ ...appliedStackSettings });
window.applyStackTrainerSettings = applyStackTrainerSettings;
window.persistQuickStackSettings = (updates, options = {}) => applyStackTrainerSettings({ ...appliedStackSettings, ...updates }, { dispatch: false, ...options });

quickStackSelector.addEventListener("change", () => applyStackTrainerSettings({ ...appliedStackSettings, stack: quickStackSelector.value }));
[quickStackMinInput, quickStackMaxInput].forEach(input => input.addEventListener("change", () => adjustQuickRange(input)));

applyStackTrainerSettings(readSavedStackSettings(), { persist: false, dispatch: false });
