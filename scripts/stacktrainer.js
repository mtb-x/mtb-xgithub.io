// DOM
const stackSelector = document.getElementById("stack-selector")
const quickStackSelector = document.getElementById("quick-stack-selector");
const stackMinInput = document.getElementById("stackRangeMin");
const stackMaxInput = document.getElementById("stackRangeMax");
const correctGuessDelayInput = document.getElementById("correctGuessDelay");
const incorrectGuessDelayInput = document.getElementById("incorrectGuessDelay");


// Card picker settings
let stackRange = null; // init later
let stackRangeLower = 1;
let stackRangeUpper = 52;
let correctGuessDelayMs = 500;
let incorrectGuessDelayMs = 1000;

// Stack settings
let current_stack = particle_stack;
updateStackRange();
quickStackSelector.value = stackSelector.value;

function selectStack(selected) {
    stackSelector.value = selected;
    quickStackSelector.value = selected;
    current_stack = selected === "newdeck" ? new_deck_stack : particle_stack;
    updateStackRange();
    document.dispatchEvent(new Event("stack-trainer-config-change"));
}

stackSelector.addEventListener("change", () => selectStack(stackSelector.value));
quickStackSelector.addEventListener("change", () => selectStack(quickStackSelector.value));

function updateStackRange(){
    // Reverse the keys and values of the stack dict
    // stackRange = stack number -> card
    stackRange = Object.fromEntries(
        Object.entries(current_stack).map(([key, value]) => [value, key])
    );
}

function saveSettings(){
    stackRangeLower = Number(stackMinInput.value);
    stackRangeUpper = Number(stackMaxInput.value);
    correctGuessDelayMs = Number(correctGuessDelayInput.value) * 1000;
    incorrectGuessDelayMs = Number(incorrectGuessDelayInput.value) * 1000;
    document.dispatchEvent(new Event("stack-trainer-config-change"));
}


