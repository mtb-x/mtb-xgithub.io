const minimumInput = document.getElementById("minimumNumber");
const maximumInput = document.getElementById("maximumNumber");
const numberResult = document.getElementById("numberResult");
const numberHistory = document.getElementById("numberHistory");
const presetButtons = [...document.querySelectorAll(".preset-range-buttons button")];
const numberGeneratorStorageKey = "mut-number-generator-state";
const numberGeneratorStorageLifetime = 30 * 60 * 1000;
let lastGeneratedNumber = null;
let generatedNumberHistory = [];
let activePresetRange = null;

function saveNumberGeneratorState() {
    const state = {
        savedAt: Date.now(),
        latest: lastGeneratedNumber,
        history: generatedNumberHistory,
        minimum: minimumInput.valueAsNumber,
        maximum: maximumInput.valueAsNumber,
        activePreset: activePresetRange
    };
    try { localStorage.setItem(numberGeneratorStorageKey, JSON.stringify(state)); } catch (error) {}
}

function restoreNumberGeneratorState() {
    let state;
    try {
        state = JSON.parse(localStorage.getItem(numberGeneratorStorageKey) || "null");
    } catch (error) {
        return;
    }
    if (!state || !Number.isFinite(state.savedAt) || Date.now() - state.savedAt >= numberGeneratorStorageLifetime) {
        try { localStorage.removeItem(numberGeneratorStorageKey); } catch (error) {}
        return;
    }

    clearActivePreset();
    if (Number.isSafeInteger(state.minimum) && Number.isSafeInteger(state.maximum) && state.minimum <= state.maximum) {
        minimumInput.value = String(state.minimum);
        maximumInput.value = String(state.maximum);
    }
    if (Number.isSafeInteger(state.latest)) {
        lastGeneratedNumber = state.latest;
        numberResult.textContent = String(lastGeneratedNumber);
    }
    generatedNumberHistory = Array.isArray(state.history)
        ? state.history.filter(Number.isSafeInteger)
        : [];
    generatedNumberHistory.forEach(number => {
        const historyItem = document.createElement("li");
        historyItem.textContent = String(number);
        numberHistory.append(historyItem);
    });

    if (state.activePreset) {
        const matchingPreset = presetButtons.find(button =>
            Number(button.dataset.min) === Number(state.activePreset.minimum) &&
            Number(button.dataset.max) === Number(state.activePreset.maximum) &&
            Number(button.dataset.min) === minimumInput.valueAsNumber &&
            Number(button.dataset.max) === maximumInput.valueAsNumber
        );
        if (matchingPreset) {
            activePresetRange = { minimum: matchingPreset.dataset.min, maximum: matchingPreset.dataset.max };
            matchingPreset.setAttribute("aria-pressed", "true");
        }
    }
}

function clearActivePreset() {
    activePresetRange = null;
    presetButtons.forEach(button => button.setAttribute("aria-pressed", "false"));
}

function generateNumber() {
    const minimum = minimumInput.valueAsNumber;
    const maximum = maximumInput.valueAsNumber;

    if (!Number.isSafeInteger(minimum) || !Number.isSafeInteger(maximum)) {
        showSiteMessage("Enter a whole number for both ends of the range.", "Check the number range");
        return;
    }

    if (minimum > maximum) {
        showSiteMessage("The minimum must be less than or equal to the maximum.", "Check the number range");
        return;
    }

    const number = Math.floor(Math.random() * (maximum - minimum + 1)) + minimum;
    numberResult.textContent = String(number);
    numberResult.classList.remove("number-pop");
    void numberResult.offsetWidth;
    numberResult.classList.add("number-pop");

    const historyItem = document.createElement("li");
    historyItem.textContent = String(number);
    numberHistory.append(historyItem);
    lastGeneratedNumber = number;
    generatedNumberHistory.push(number);
    saveNumberGeneratorState();
}

presetButtons.forEach(button => {
    button.addEventListener("click", () => {
        minimumInput.value = button.dataset.min;
        maximumInput.value = button.dataset.max;
        clearActivePreset();
        button.setAttribute("aria-pressed", "true");
        activePresetRange = { minimum: Number(button.dataset.min), maximum: Number(button.dataset.max) };
        saveNumberGeneratorState();
    });
});

[...document.querySelectorAll(".range-stepper")].forEach(button => {
    button.addEventListener("click", () => {
        const input = document.getElementById(button.dataset.input);
        const current = input.valueAsNumber;
        const next = current + Number(button.dataset.change);
        if (!Number.isSafeInteger(current) || !Number.isSafeInteger(next)) return;
        input.value = String(next);
        clearActivePreset();
        saveNumberGeneratorState();
    });
});

[minimumInput, maximumInput].forEach(input => {
    input.addEventListener("input", () => {
        clearActivePreset();
        saveNumberGeneratorState();
    });
});

document.getElementById("generateNumber").addEventListener("click", generateNumber);
document.getElementById("clearNumberHistory").addEventListener("click", () => {
    generatedNumberHistory = [];
    lastGeneratedNumber = null;
    numberResult.textContent = "—";
    numberResult.classList.remove("number-pop");
    saveNumberGeneratorState();
    clearHistoryWithEffect(numberHistory);
});

restoreNumberGeneratorState();
