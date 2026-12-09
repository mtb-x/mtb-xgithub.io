/** Shared card image lookup and accessible image creation. */
function getCardImageSource(card) {
    if (card.joker) return `images/${card.color}_joker.png`;

    const rankNames = {
        11: "jack",
        12: "queen",
        13: "king",
        14: "ace"
    };
    const rankName = rankNames[card.r.v] || String(card.r.v);
    const faceCard = ["jack", "queen", "king"].includes(rankName);
    const alternateFaceImage = faceCard ? "2" : "";
    return `images/${rankName}_of_${card.s.name}${alternateFaceImage}.png`;
}

function createCardImage(card) {
    const image = document.createElement("img");
    image.className = "playing-card-image";
    image.src = getCardImageSource(card);
    image.alt = card.joker
        ? `${card.color} Joker`
        : `${card.r.l} of ${card.s.label}`;
    return image;
}
