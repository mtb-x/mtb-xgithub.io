const cardDisplay = document.getElementById("cardDisplay");
const valueInfo = document.getElementById("valueInfo");
const colourInfo = document.getElementById("colourInfo");
const cardInfo = document.getElementById("cardInfo");
const valueButton = document.getElementById("valueBtn");
const colourButton = document.getElementById("colourBtn");
const cardButton = document.getElementById("cardBtn");

let currentCard;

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
    valueButton.disabled = false;
    colourButton.disabled = true;
    cardButton.disabled = true;
}

function valueName(value) {
    if (value === 1) return "Ace";
    if (value === 11) return "Jack";
    if (value === 12) return "Queen";
    if (value === 13) return "King";
    return String(value);
}

valueButton.addEventListener("click", () => {
    valueInfo.textContent = `Value: ${currentCard.value}`;
    valueButton.disabled = true;
    colourButton.disabled = false;
});

colourButton.addEventListener("click", () => {
    colourInfo.textContent = `Colour: ${currentCard.colour}`;
    colourButton.disabled = true;
    cardButton.disabled = false;
});

cardButton.addEventListener("click", () => {
    const cardName = document.createElement("strong");
    cardName.textContent = `${valueName(currentCard.value)} of ${currentCard.s.label}`;
    cardInfo.replaceChildren("Card: ", cardName);

    cardDisplay.className = "revealed-card";
    cardDisplay.replaceChildren(createCardImage(currentCard));
    cardButton.disabled = true;
});

document.getElementById("newBtn").addEventListener("click", drawCard);

drawCard();
