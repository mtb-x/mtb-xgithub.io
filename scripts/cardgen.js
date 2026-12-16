const cardsDiv = document.getElementById("cards");

function generateCards(count, suitNames, rankVals, noDupes, jokers){
    if (!Number.isInteger(count) || count < 1) {
        showSiteMessage("Enter a whole number of cards greater than zero.", "Check the card count");
        return;
    }

    // const count = +document.getElementById("count").value;
    // const suitNames = [...document.querySelectorAll(".suit:checked")].map(s=>s.value);
    // const rankVals = [...document.querySelectorAll(".rank:checked")].map(r=>+r.value);
    // const noDupes = document.getElementById("noDupes").checked;
    // const jokers = document.getElementById("jokers").checked;

    let deck = [];
    suits.forEach(s=>{
        if(!suitNames.includes(s.name)) return;
        ranks.forEach(r=>{
            if(!rankVals.includes(r.v)) return;
            deck.push({s,r});
        });
    });

    if(jokers){
        deck.push({joker:true,color:"red"});
        deck.push({joker:true,color:"black"});
    }

    if (deck.length === 0) {
        showSiteMessage("Select at least one suit and one rank.", "Choose cards to generate");
        return;
    }

    if(noDupes && count > deck.length){
        showSiteMessage("There aren’t enough cards matching your settings to generate that many without duplicates.", "Not enough matching cards");
        return;
    }

    cardsDiv.replaceChildren();
    const generatedCards = [];
    for(let i=0;i<count;i++){
        const idx = Math.floor(Math.random()*deck.length);
        const card = deck[idx];
        if(noDupes) deck.splice(idx,1);
        const stackNumber = get_stack_number_for_card(card);
        renderCard(card, cardsDiv, stackNumber);
        log(card, stackNumber);
        generatedCards.push({ card, stackNumber });
        // get_stack_number_for_card(card)
    }
    if (typeof saveGeneratedCardBatch === "function") saveGeneratedCardBatch(generatedCards);
}

function renderCard(c, div, stackNumber = get_stack_number_for_card(c)){
    const d = document.createElement("div");
    d.className = "card"; // keep the card styling for size/shadow

    const img = createCardImage(c);

    // Create stack label for card
    const stack_label = document.createElement("p");
    stack_label.className = "stack-label";
    stack_label.textContent = "stack position: " + stackNumber
    stack_label.classList.toggle("is-visible", showStack);

    d.appendChild(img);
    d.appendChild(stack_label);
    div.appendChild(d);

}

function getCardName(c){
    return capitalizeFirstLetter(get_rank_name(c)) + ` of ${c.s.label}`;
}
