
/* ---------- DOM ---------- */
const revStackBox = document.getElementById("rev-stack-chkbx");
const c1 = document.getElementById("c1");
const c2 = document.getElementById("c2");
const c1op = document.getElementById("c1-opperator");
const keycardDiv = document.getElementById("keycard-slot");
// const c1res = document.getElementById("c1-res");
// const c2res = document.getElementById("c2-res");

/* ---------- INSTRUCTION STRINGS ---------- */
const c1reved = 'Add the stack number to the selected number';
const c1norm = 'Subtract the stack number from the selected number';
const c2reved = 'If the result is outside 1–52, wrap it back into the stack range';



/* ---------- INIT ---------- */
let keycard = null;
updateInstructions();
document.getElementById("c2-calc-alt-2").hidden = true;
hideKeyCard();

function updateInstructions(){
    if (revStackBox.checked){
        c1.textContent = c1reved;
        c1op.textContent = "+";
        c2.textContent = c2reved;
    } else {
        c1.textContent = c1norm;
        c1op.textContent = "-";
        c2.textContent = c2reved;
    }
}

function updateCalculations(){
    let result;
    if (revStackBox.checked){
        // First calculation: stack num + gen num
        result = lastGenCardStackNum + lastGenNum;
    } else {
        // First calculation: gen num - stack num
        result = lastGenNum - lastGenCardStackNum;
    }
    updateSecretField("c1-res", result);
    const needsWrap = result < 1 || result > 52;
    const wrappedResult = ((result - 1) % 52 + 52) % 52 + 1;
    if (needsWrap) {
        const adjustmentOperator = document.getElementById("c2-adjustment-op");
        adjustmentOperator.textContent = result < 1 ? "+" : "−";
        if (!showingSecrets){
            document.getElementById("c2-calc-alt-1").hidden = false;
            document.getElementById("c2-calc-alt-2").hidden = true;
        } else {
           document.getElementById("c2-calc-alt-2").hidden = false;
           document.getElementById("c2-calc-alt-1").hidden = true; 
        }
        updateSecretField("c2-res", wrappedResult);
    } else {
        document.getElementById("c2-calc-alt-2").hidden = true;
        document.getElementById("c2-calc-alt-1").hidden = false;
        updateSecretField("c2-res", "Nothing required");
    }
    keycard = get_card_from_stack_number(wrappedResult);
    updateSecretField("keycard-txt", getCardName(keycard));
    // renderCard(keycard, keycardDiv);
    renderKeyCard();
}

function runAlgorithm(){
    if(lastGenCard && lastGenNum) {
        updateCalculations();
    }
}

function renderKeyCard(){
    if (showingSecrets && keycard){
        keycardDiv.replaceChildren();
        renderCard(keycard, keycardDiv);
        return;
    }
    if (!showingSecrets && keycard) hideKeyCard();
}

function hideKeyCard(){
    const placeholder = document.createElement("span");
    placeholder.className = "keycard-slot-txt";
    placeholder.textContent = "?";
    keycardDiv.replaceChildren(placeholder);
}

// function showKeyCard(){
//    renderCard(keycard, keycardDiv); 
// }


function updateSecretField(name, val) {
    // Select element by ID (if it exists)
    const byId = document.getElementById(name);

    // Select elements by class
    const byClass = document.querySelectorAll("." + name);

    // Combine into one array (avoids duplicate code)
    const elements = [
        ...(byId ? [byId] : []),
        ...byClass
    ];

    elements.forEach(el => {
        // Store the real value
        el.data = val;

        // Show or hide based on state
        if (showingSecrets) {
            el.textContent = val;
        } else {
            el.textContent = "???";
        }
    });
}

/* ---------- CHECKBOX LISTENER ---------- */
revStackBox.addEventListener('change', () => {
    updateInstructions();
    runAlgorithm();
})
