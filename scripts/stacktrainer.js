// DOM
const stackSelector = document.getElementById("stack-selector")
const stackMinInput = document.getElementById("stackRangeMin");
const stackMaxInput = document.getElementById("stackRangeMax");


// Card picker settings
let stackRange = null; // init later
let stackRangeLower = 1;
let stackRangeUpper = 52;

// Stack settings
let current_stack = particle_stack;
updateStackRange();
stackSelector.addEventListener("change", () => {
    const selected = stackSelector.value;

    // Switch current_stack based on the selection
    if (selected === "newdeck") {
        current_stack = new_deck_stack; 
    } else if (selected === "ps") {
        current_stack = particle_stack; // assuming you have this defined
    }
    updateStackRange();
    console.log("Current stack changed to:", selected);
});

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
}


