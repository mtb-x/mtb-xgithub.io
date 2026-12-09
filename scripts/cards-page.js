/* ---------- DOM ---------- */
const historyList = document.getElementById("history");
const generateBtn = document.getElementById("generateBtn");
const cardCountDisplay = document.getElementById("cardCountDisplay");
const clearHistBtn = document.getElementById("clearhist");
const toggleStackBtn = document.getElementById("stackToggleBtn");

/* ---------- MODAL CARD COUNT UPDATE ---------- */
function updateCardCount(){
    const suitsSelected = [...document.querySelectorAll(".suit:checked")].map(s=>s.value);
    const ranksSelected = [...document.querySelectorAll(".rank:checked")].map(r=>+r.value);
    const jokers = document.getElementById("jokers").checked;

    let deckCount = 0;
    suits.forEach(s=>{
        if(!suitsSelected.includes(s.name)) return;
        ranks.forEach(r=>{
            if(!ranksSelected.includes(r.v)) return;
            deckCount++;
        });
    });
    if(jokers){
        deckCount++;
        deckCount++;
    }
    cardCountDisplay.textContent = `Possible cards: ${deckCount}`;
}
setupCardOptionControls(updateCardCount);
document.getElementById("jokers").addEventListener("change", updateCardCount);
updateCardCount();

/* ---------- LOGIC ---------- */
generateBtn.addEventListener("click", genCardsCallLocal);
function genCardsCallLocal(){
    let numOCards = +document.getElementById("count").value;
    let suitNames = [...document.querySelectorAll(".suit:checked")].map(s=>s.value);
    let rankVals = [...document.querySelectorAll(".rank:checked")].map(r=>+r.value);
    let noDupes = document.getElementById("noDupes").checked;
    let jokers = document.getElementById("jokers").checked;
    generateCards(numOCards, suitNames, rankVals, noDupes, jokers)
}

/* ---------- HISTORY LIST ---------- */

function log(c){
    const li = document.createElement("li");
    const cardName = c.joker 
        ? `${c.color} Joker` 
        : capitalizeFirstLetter(get_rank_name(c)) + ` of ${c.s.label}`;
    const stackNumber = get_stack_number_for_card(c);
    const stackLabel = document.createElement("span");
    stackLabel.className = "hist-log-stack-txt";
    stackLabel.textContent = ` (Stack: ${stackNumber})`;
    stackLabel.classList.toggle("is-visible", showStack);
    li.append(document.createTextNode(cardName), stackLabel);
    historyList.appendChild(li);
}

clearHistBtn.addEventListener("click", () => {
  historyList.replaceChildren();
});

/* ---------- STACK NUMBERS ---------- */
// toggle showing stack info
toggleStackBtn.addEventListener("click", () => {
  showStack = !showStack // flip showStack bool
  toggleStackBtn.textContent = showStack ? "Hide stack info" : "Show stack info"
  const sls = document.querySelectorAll("p.stack-label");
    sls.forEach(p => {
        p.classList.toggle("is-visible", showStack);
    });
  const spans = document.querySelectorAll(".hist-log-stack-txt");
    spans.forEach(p => {
        p.classList.toggle("is-visible", showStack);
    });
});
