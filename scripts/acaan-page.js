/* ---------- DOM ---------- */
const generateBtn = document.getElementById("cardGenBut");
const keycardBtn = document.getElementById("keyCardRevBtn");

setupCardOptionControls();

// Handle key card reveal
let showingSecrets = false;
keycardBtn.addEventListener("click", ()=>{
    showingSecrets = !showingSecrets;
    document.querySelectorAll(".secret").forEach(span => {
        if (showingSecrets) {
            runAlgorithm()
            if (lastGenCard === null){
                span.textContent = "???";
            } else {
                span.textContent = span.data;
            }
        } else {
        span.textContent = "???";
        document.getElementById("c2-calc-alt-2").hidden = true;
        document.getElementById("c2-calc-alt-1").hidden = false;
        }
    });
    if (showingSecrets){
        keycardBtn.textContent = "Hide key card";
    } else {
        keycardBtn.textContent = "Reveal key card";
    }
    if (!showingSecrets){
        hideKeyCard();
    }
});

let lastGenCard = null;
let lastGenCardStackNum = null;
let lastGenNum = null;

// Initially disable the Reveal Key Card button until both a card and a number exist
function updateKeycardButtonState(){
    const ready = (lastGenCard !== null) && (lastGenNum !== null);
    if (ready){
        keycardBtn.disabled = false;
        keycardBtn.title = '';
        keycardBtn.classList.remove('disabled-btn');
    } else {
        keycardBtn.disabled = true;
        // keycardBtn.title = 'Generate a card + number first';
        keycardBtn.classList.add('disabled-btn');
    }
}
updateKeycardButtonState();



function log(c){
    lastGenCard = c;
    // document.getElementById("selected-card").textContent = `${c.rank} of ${c.suit}`;
    document.getElementById("selected-card").textContent = capitalizeFirstLetter(get_rank_name(c)) + ` of ${c.s.label}`;
    const stackNum = get_stack_number_for_card(c);
    lastGenCardStackNum = stackNum;
    document.querySelectorAll(".selected-card-stack-num").forEach(el => {
        el.data = stackNum;
        if (showingSecrets) {
            el.textContent = stackNum;
        }
    });
    // document.getElementById("selected-card-stack-num").data = stackNum;
    // if (showingSecrets) {
    //     document.getElementById("selected-card-stack-num").textContent = stackNum;
    // }
    updateKeycardButtonState();
}

/* ---------- LOGIC ---------- */
generateBtn.addEventListener("click", genCardsCallLocal);
function genCardsCallLocal(){
    let numOCards = 1;
    let suitNames = [...document.querySelectorAll(".suit:checked")].map(s=>s.value);
    let rankVals = [...document.querySelectorAll(".rank:checked")].map(r=>+r.value);
    let noDupes = false;
    let jokers = false;
    // minimal fallbacks used by cardgen.js
    window.showStack = window.showStack || false;
    // window.log = window.log || function(c){ console.log("card:", c); };
    window.get_stack_number_for_card = window.get_stack_number_for_card || function(){ return 0; };
    generateCards(numOCards, suitNames, rankVals, noDupes, jokers)
    runAlgorithm()
}

/* ---------- NUMBER GENERATOR ---------- */
const numberDisplay = document.getElementById("numberDisplay");
const numGenBtn = document.getElementById("numGenBtn");
const numMinInput = document.getElementById("numMin");
const numMaxInput = document.getElementById("numMax");
const numSetDefault = document.getElementById("numSetDefault");

function clampInt(v, fallback){
    const n = parseInt(v, 10);
    return Number.isFinite(n) ? n : fallback;
}

function showNumber(n){
    numberDisplay.textContent = n;
    numberDisplay.classList.add("acaan-number-display");
    document.getElementById("selected-number").textContent = n;
    lastGenNum = n;
    runAlgorithm()
    updateKeycardButtonState();
}

function generateNumber(){
    let min = clampInt(numMinInput.value, 1);
    let max = clampInt(numMaxInput.value, 52);
    if (min < 1) min = 1;
    if (max < 1) max = 1;
    if (min > max){
        // swap
        const t = min; min = max; max = t;
    }
    const range = max - min + 1;
    const n = Math.floor(Math.random() * range) + min;
    showNumber(n);
}

numGenBtn.addEventListener('click', generateNumber);
numSetDefault.addEventListener('click', ()=>{
    numMinInput.value = 1;
    numMaxInput.value = 52;
});
