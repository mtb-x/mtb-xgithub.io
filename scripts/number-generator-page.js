const minimumInput = document.getElementById("minimumNumber");
const maximumInput = document.getElementById("maximumNumber");
const numberResult = document.getElementById("numberResult");
const numberHistory = document.getElementById("numberHistory");
const presetButtons = [...document.querySelectorAll(".preset-range-buttons button")];

function clearActivePreset() {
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
}

presetButtons.forEach(button => {
    button.addEventListener("click", () => {
        minimumInput.value = button.dataset.min;
        maximumInput.value = button.dataset.max;
        clearActivePreset();
        button.setAttribute("aria-pressed", "true");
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
    });
});

[minimumInput, maximumInput].forEach(input => {
    input.addEventListener("input", clearActivePreset);
});

document.getElementById("generateNumber").addEventListener("click", generateNumber);
document.getElementById("clearNumberHistory").addEventListener("click", () => {
    clearHistoryWithEffect(numberHistory);
});
