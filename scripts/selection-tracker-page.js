const selectionList = document.getElementById("selectionList");
        const suitButtons = document.getElementById("suitButtons");
        const rankButtons = document.getElementById("rankButtons");
        const activeSelectionHint = document.getElementById("activeSelectionHint");
        const selections = [];
        let activeSelectionId = null;
        let nextSelectionId = 1;

        const storageKey = "mut-selection-tracker-state";
        const storageLifetime = 30 * 60 * 1000;

        function saveSelections() {
            const state = {
                savedAt: Date.now(),
                activeSelectionId,
                selections: selections.map(selection => ({
                    suit: selection.suit?.name ?? null,
                    rank: selection.rank?.v ?? null
                }))
            };
            try {
                localStorage.setItem(storageKey, JSON.stringify(state));
            } catch (error) {
                // Keep the tracker usable when browser storage is unavailable.
            }
        }

        function loadSavedState() {
            try {
                const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
                if (!saved || !Number.isFinite(saved.savedAt) || Date.now() - saved.savedAt >= storageLifetime || !Array.isArray(saved.selections)) {
                    try { localStorage.removeItem(storageKey); } catch (error) {}
                    return null;
                }
                return saved;
            } catch (error) {
                return null;
            }
        }

        function addSelection(initial = {}, persist = true) {
            const selection = {
                id: nextSelectionId++,
                suit: suits.find(suit => suit.name === initial.suit) ?? null,
                rank: ranks.find(rank => rank.v === Number(initial.rank)) ?? null
            };
            selections.push(selection);

            const slot = document.createElement("div");
            slot.className = "selection-slot";
            slot.dataset.selectionId = selection.id;
            slot.tabIndex = 0;
            slot.setAttribute("role", "button");
            slot.setAttribute("aria-pressed", "false");
            slot.setAttribute("aria-label", `Select Selection ${selection.id}`);

            const heading = document.createElement("div");
            heading.className = "selection-heading";
            const label = document.createElement("p");
            label.className = "selection-label";
            label.textContent = `Selection ${selection.id}`;
            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "delete-selection";
            deleteButton.textContent = "×";
            deleteButton.setAttribute("aria-label", `Delete Selection ${selection.id}`);
            deleteButton.title = "Delete selection";
            deleteButton.addEventListener("click", event => {
                event.stopPropagation();
                deleteSelection(selection.id);
            });
            heading.append(label, deleteButton);
            const tray = document.createElement("div");
            tray.className = "tracker-tray";
            const cardDisplay = document.createElement("div");
            cardDisplay.className = "cards";
            cardDisplay.setAttribute("aria-live", "polite");
            const placeholder = document.createElement("span");
            placeholder.className = "selection-placeholder";
            placeholder.textContent = "";
            cardDisplay.appendChild(placeholder);
            tray.appendChild(cardDisplay);
            slot.append(heading, tray);

            slot.addEventListener("click", () => setActiveSelection(selection.id));
            slot.addEventListener("keydown", event => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setActiveSelection(selection.id);
                }
            });
            selectionList.appendChild(slot);
            updateSelectedCard(selection);
            updateDeleteButtons();
            setActiveSelection(selection.id, persist);
        }

        function updateDeleteButtons() {
            selectionList.querySelectorAll(".delete-selection").forEach(button => {
                button.disabled = selections.length === 1;
            });
        }

        function deleteSelection(selectionId) {
            if (selections.length === 1) return;
            const deletedIndex = selections.findIndex(item => item.id === selectionId);
            const wasActive = activeSelectionId === selectionId;
            const previouslyActive = selections.find(item => item.id === activeSelectionId);
            selections.splice(deletedIndex, 1);
            selectionList.querySelector(`[data-selection-id="${selectionId}"]`).remove();

            selections.forEach((selection, index) => {
                selection.id = index + 1;
                const slot = selectionList.children[index];
                slot.dataset.selectionId = selection.id;
                slot.setAttribute("aria-label", `Select Selection ${selection.id}`);
                slot.querySelector(".selection-label").textContent = `Selection ${selection.id}`;
                slot.querySelector(".delete-selection").setAttribute("aria-label", `Delete Selection ${selection.id}`);
            });
            nextSelectionId = selections.length + 1;
            updateDeleteButtons();
            if (wasActive) {
                const next = selections[Math.min(deletedIndex, selections.length - 1)];
                setActiveSelection(next.id);
            } else {
                setActiveSelection(previouslyActive.id);
            }
            saveSelections();
        }

        function setActiveSelection(selectionId, persist = true) {
            activeSelectionId = selectionId;
            const selection = selections.find(item => item.id === selectionId);
            selectionList.querySelectorAll(".selection-slot").forEach(slot => {
                const active = Number(slot.dataset.selectionId) === selectionId;
                slot.classList.toggle("active", active);
                slot.setAttribute("aria-pressed", String(active));
            });
            activeSelectionHint.textContent = `Selection ${selectionId} is active. Choose a suit and rank below.`;
            syncChoiceButtons(suitButtons, selection.suit?.name);
            syncChoiceButtons(rankButtons, selection.rank?.v);
            if (persist) saveSelections();
        }

        function syncChoiceButtons(group, value) {
            group.querySelectorAll("button").forEach(button => {
                button.setAttribute("aria-pressed", String(button.dataset.value === String(value ?? "")));
            });
        }

        function makeChoiceButton(label, value, group, className = "") {
            const button = document.createElement("button");
            button.type = "button";
            button.textContent = label;
            button.dataset.value = value;
            button.setAttribute("aria-pressed", "false");
            if (className) button.className = className;
            button.addEventListener("click", () => {
                const selection = selections.find(item => item.id === activeSelectionId);
                if (group.id === "suitButtons") selection.suit = suits.find(suit => suit.name === value);
                else selection.rank = ranks.find(rank => rank.v === Number(value));
                syncChoiceButtons(group, value);
                updateSelectedCard(selection);
                saveSelections();
            });
            group.appendChild(button);
        }

        suits.forEach(suit => makeChoiceButton(`${suit.symbol} ${suit.label} ${suit.symbol}`, suit.name, document.getElementById("suitButtons"), suit.color === "red" ? "suit-red" : ""));
        [
            { v: 14, l: "Ace" }, { v: 2, l: "2" }, { v: 3, l: "3" }, { v: 4, l: "4" },
            { v: 5, l: "5" }, { v: 6, l: "6" }, { v: 7, l: "7" }, { v: 8, l: "8" },
            { v: 9, l: "9" }, { v: 10, l: "10" }, { v: 11, l: "Jack" }, { v: 12, l: "Queen" }, { v: 13, l: "King" }
        ].forEach(rank => makeChoiceButton(rank.l, rank.v, document.getElementById("rankButtons")));

        function updateSelectedCard(selection) {
            const cardDisplay = selectionList.querySelector(`[data-selection-id="${selection.id}"] .cards`);
            cardDisplay.replaceChildren();
            if (!selection.suit || !selection.rank) {
                const placeholder = document.createElement("span");
                placeholder.className = "selection-placeholder";
                placeholder.textContent = "";
                cardDisplay.appendChild(placeholder);
                return;
            }
            const card = document.createElement("div");
            card.className = "card";
            const image = createCardImage({ s: selection.suit, r: selection.rank });
            card.appendChild(image);
            cardDisplay.appendChild(card);
        }

        document.getElementById("addSelection").addEventListener("click", addSelection);
        document.getElementById("clearSelections").addEventListener("click", () => {
            selections.length = 0;
            selectionList.replaceChildren();
            activeSelectionId = null;
            nextSelectionId = 1;
            addSelection();
        });

        const savedState = loadSavedState();
        if (savedState?.selections.length) {
            savedState.selections.forEach(selection => addSelection(selection, false));
            const activeIndex = Math.min(Math.max(Number(savedState.activeSelectionId) - 1, 0), selections.length - 1);
            setActiveSelection(selections[activeIndex].id, false);
        } else {
            addSelection();
        }
