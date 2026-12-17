/* ---------- DOM ---------- */
const historyList = document.getElementById("history");
const generateBtn = document.getElementById("generateBtn");
const cardCountDisplay = document.getElementById("cardCountDisplay");
const clearHistBtn = document.getElementById("clearhist");
const toggleStackBtn = document.getElementById("stackToggleBtn");
const cardCountInput = document.getElementById("count");
const decreaseCountButton = document.getElementById("decreaseCount");
const increaseCountButton = document.getElementById("increaseCount");
const cardStackSelect = document.getElementById("stack-lst");
const cardGeneratorStorageKey = "mut-card-generator-state";
const cardGeneratorStorageLifetime = 30 * 60 * 1000;
let lastGeneratedCards = [];
let cardHistoryEntries = [];

function encodeCard(card) {
    return card.joker
        ? { joker: true, color: card.color }
        : { suit: card.s.name, rank: card.r.v };
}

function decodeCard(data) {
    if (data?.joker && ["red", "black"].includes(data.color)) return { joker: true, color: data.color };
    const suit = suits.find(item => item.name === data?.suit);
    const rank = ranks.find(item => item.v === Number(data?.rank));
    return suit && rank ? { s: suit, r: rank } : null;
}

function encodeCardEntry(entry) {
    return { card: encodeCard(entry.card), stackNumber: entry.stackNumber ?? null };
}

function decodeCardEntry(data) {
    const card = decodeCard(data?.card);
    return card ? { card, stackNumber: data.stackNumber ?? undefined } : null;
}

function saveCardGeneratorState() {
    const state = {
        savedAt: Date.now(),
        lastGeneratedCards: lastGeneratedCards.map(encodeCardEntry),
        history: cardHistoryEntries.map(encodeCardEntry),
        showStack,
        stack: cardStackSelect.value
    };
    try { localStorage.setItem(cardGeneratorStorageKey, JSON.stringify(state)); } catch (error) {}
}

function saveGeneratedCardBatch(cards) {
    lastGeneratedCards = cards;
    cardHistoryEntries.push(...cards);
    saveCardGeneratorState();
}

function restoreCardGeneratorState() {
    let state;
    try {
        state = JSON.parse(localStorage.getItem(cardGeneratorStorageKey) || "null");
    } catch (error) {
        return;
    }
    if (!state || !Number.isFinite(state.savedAt) || Date.now() - state.savedAt >= cardGeneratorStorageLifetime) {
        try { localStorage.removeItem(cardGeneratorStorageKey); } catch (error) {}
        return;
    }

    lastGeneratedCards = (Array.isArray(state.lastGeneratedCards) ? state.lastGeneratedCards : [])
        .map(decodeCardEntry).filter(Boolean);
    cardHistoryEntries = (Array.isArray(state.history) ? state.history : [])
        .map(decodeCardEntry).filter(Boolean);
    showStack = state.showStack === true;
    toggleStackBtn.textContent = showStack ? "Hide stack info" : "Show stack info";

    if (["ps", "newdeck"].includes(state.stack)) {
        cardStackSelect.value = state.stack;
        current_stack = state.stack === "newdeck" ? new_deck_stack : particle_stack;
    }

    lastGeneratedCards.forEach(entry => renderCard(entry.card, cardsDiv, entry.stackNumber));
    cardHistoryEntries.forEach(entry => log(entry.card, entry.stackNumber));
}

function updateCountStepperState() {
    const count = Number(cardCountInput.value);
    const validCount = Number.isInteger(count);
    decreaseCountButton.disabled = !validCount || count <= Number(cardCountInput.min);
    increaseCountButton.disabled = !validCount || count >= Number(cardCountInput.max);
}

function adjustCardCount(change) {
    const currentCount = Number(cardCountInput.value);
    const startCount = Number.isInteger(currentCount) ? currentCount : 1;
    const minCount = Number(cardCountInput.min);
    const maxCount = Number(cardCountInput.max);
    cardCountInput.value = Math.min(maxCount, Math.max(minCount, startCount + change));
    updateCountStepperState();
}

decreaseCountButton.addEventListener("click", () => adjustCardCount(-1));
increaseCountButton.addEventListener("click", () => adjustCardCount(1));
cardCountInput.addEventListener("input", updateCountStepperState);
cardCountInput.addEventListener("change", () => {
    const value = Number(cardCountInput.value);
    const count = Number.isFinite(value) ? Math.trunc(value) : 1;
    cardCountInput.value = Math.min(Number(cardCountInput.max), Math.max(Number(cardCountInput.min), count));
    updateCountStepperState();
});
updateCountStepperState();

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

function log(c, stackNumber = get_stack_number_for_card(c)){
    const li = document.createElement("li");
    const cardName = c.joker
        ? `${c.color} Joker` 
        : `${c.r.l} of ${c.s.label}`;
    li.className = `card-history-tile ${c.joker ? c.color : c.s.color}`;
    li.setAttribute("aria-label", cardName);

    const face = document.createElement("span");
    face.className = "card-history-face";
    const rank = document.createElement("span");
    rank.className = "card-history-rank";
    rank.textContent = c.joker ? "Joker" : c.r.l;
    const suit = document.createElement("span");
    suit.className = "card-history-suit";
    suit.textContent = c.joker ? "★" : c.s.symbol;
    face.append(rank, suit);

    const stackLabel = document.createElement("span");
    stackLabel.className = "hist-log-stack-txt";
    stackLabel.textContent = `Stack ${stackNumber}`;
    stackLabel.classList.toggle("is-visible", showStack);
    li.append(face, stackLabel);
    historyList.appendChild(li);
}

clearHistBtn.addEventListener("click", () => {
  cardHistoryEntries = [];
  lastGeneratedCards = [];
  cardsDiv.replaceChildren();
  saveCardGeneratorState();
  clearHistoryWithEffect(historyList);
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
  saveCardGeneratorState();
});

cardStackSelect.addEventListener("change", saveCardGeneratorState);
restoreCardGeneratorState();
