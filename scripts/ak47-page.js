const cardDisplay = document.getElementById("cardDisplay");
const valueInfo = document.getElementById("valueInfo");
const colourInfo = document.getElementById("colourInfo");
const cardInfo = document.getElementById("cardInfo");
const revealButton = document.getElementById("revealBtn");

let currentCard;
let revealStep = 0;

function drawCard() {
    const value = Math.floor(Math.random() * 13) + 1;
    const rankValue = value === 1 ? 14 : value;
    const rank = ranks.find(item => item.v === rankValue);
    const suit = suits[Math.floor(Math.random() * suits.length)];

    currentCard = {
        value,
        s: suit,
        r: rank,
        colour: suit.color === "red" ? "Red" : "Black"
    };

    cardDisplay.className = "card-back";
    cardDisplay.textContent = "?";
    valueInfo.textContent = "Value: Hidden";
    colourInfo.textContent = "Colour: Hidden";
    cardInfo.textContent = "Card: Hidden";
    revealStep = 0;
    revealButton.disabled = false;
    revealButton.textContent = "Reveal Value";
    revealButton.classList.remove("label-change");
}

function valueName(value) {
    if (value === 1) return "Ace";
    if (value === 11) return "Jack";
    if (value === 12) return "Queen";
    if (value === 13) return "King";
    return String(value);
}

revealButton.addEventListener("click", () => {
    if (revealStep === 0) {
        valueInfo.textContent = `Value: ${valueName(currentCard.value)}`;
        revealButton.textContent = "Reveal Colour";
    } else if (revealStep === 1) {
        colourInfo.textContent = `Colour: ${currentCard.colour}`;
        revealButton.textContent = "Reveal Card";
    } else if (revealStep === 2) {
        const cardName = document.createElement("strong");
        cardName.textContent = `${valueName(currentCard.value)} of ${currentCard.s.label}`;
        cardInfo.replaceChildren("Card: ", cardName);

        cardDisplay.className = "revealed-card";
        cardDisplay.replaceChildren(createCardImage(currentCard));
        revealButton.textContent = "Card Revealed";
        revealButton.disabled = true;
    }

    revealStep += 1;
    revealButton.classList.remove("label-change");
    void revealButton.offsetWidth;
    revealButton.classList.add("label-change");
});

document.getElementById("newBtn").addEventListener("click", drawCard);

drawCard();
