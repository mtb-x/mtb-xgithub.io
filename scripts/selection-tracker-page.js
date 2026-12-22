const selectionList = document.getElementById("selectionList");
        const suitButtons = document.getElementById("suitButtons");
        const rankButtons = document.getElementById("rankButtons");
        const activeSelectionHint = document.getElementById("activeSelectionHint");
        const selections = [];
        let activeSelectionId = null;
        let nextSelectionId = 1;

        const storageKey = "mut-selection-tracker-state";
        const storageLifetime = 30 * 60 * 1000;
        const addSelectionButton = document.getElementById("addSelection");
        const clearSelectionsButton = document.getElementById("clearSelections");
        let clearAllInProgress = false;

        function attachJellyPress(button) {
            if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

            const state = { scaleX: 1, scaleY: 1, velocityX: 0, velocityY: 0 };
            let targetScaleX = 1;
            let targetScaleY = 1;
            let isAnimating = false;

            function animate() {
                const stiffness = .28;
                const damping = .62;
                state.velocityX = (state.velocityX + (targetScaleX - state.scaleX) * stiffness) * damping;
                state.velocityY = (state.velocityY + (targetScaleY - state.scaleY) * stiffness) * damping;
                state.scaleX += state.velocityX;
                state.scaleY += state.velocityY;
                button.style.transform = `scale(${state.scaleX.toFixed(4)}, ${state.scaleY.toFixed(4)})`;

                const atRest = Math.abs(state.velocityX) < .0006 && Math.abs(state.velocityY) < .0006 &&
                    Math.abs(targetScaleX - state.scaleX) < .001 && Math.abs(targetScaleY - state.scaleY) < .001;
                if (atRest) {
                    state.scaleX = targetScaleX;
                    state.scaleY = targetScaleY;
                    if (targetScaleX === 1 && targetScaleY === 1) button.style.removeProperty("transform");
                    else button.style.transform = `scale(${targetScaleX}, ${targetScaleY})`;
                    isAnimating = false;
                    return;
                }
                requestAnimationFrame(animate);
            }

            function wake() {
                if (isAnimating) return;
                isAnimating = true;
                requestAnimationFrame(animate);
            }

            button.addEventListener("pointerdown", () => {
                targetScaleX = 1.16;
                targetScaleY = .78;
                wake();
            });
            const release = () => {
                targetScaleX = 1;
                targetScaleY = 1;
                wake();
            };
            button.addEventListener("pointerup", release);
            button.addEventListener("pointerleave", release);
            button.addEventListener("pointercancel", release);
        }

        document.querySelectorAll(".selection-tracker button").forEach(attachJellyPress);

        function getSelectionSlots() {
            return [...selectionList.querySelectorAll(":scope > .selection-slot:not(.is-removing)")];
        }

        function captureSelectionPositions() {
            return new Map(getSelectionSlots().map(slot => [slot, slot.getBoundingClientRect()]));
        }

        function animateSelectionReflow(previousPositions) {
            if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
            requestAnimationFrame(() => {
                getSelectionSlots().forEach(slot => {
                    const previous = previousPositions.get(slot);
                    if (!previous) return;
                    const current = slot.getBoundingClientRect();
                    const x = previous.left - current.left;
                    const y = previous.top - current.top;
                    const scaleX = previous.width / current.width;
                    const scaleY = previous.height / current.height;
                    if (Math.abs(x) < 1 && Math.abs(y) < 1 && Math.abs(scaleX - 1) < .01 && Math.abs(scaleY - 1) < .01) return;
                    slot.animate([
                        { transform: `translate(${x}px, ${y}px) scale(${scaleX}, ${scaleY})`, transformOrigin: "top left" },
                        { transform: "translate(0, 0) scale(1, 1)", transformOrigin: "top left" }
                    ], { duration: 300, easing: "cubic-bezier(.2,.75,.3,1)" });
                });
            });
        }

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

        function addSelection(initial = {}, persist = true, animate = true) {
            const previousPositions = animate ? captureSelectionPositions() : null;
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
            attachJellyPress(deleteButton);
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
            if (animate) {
                animateSelectionReflow(previousPositions);
                if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
                    slot.animate([
                        { opacity: 0, transform: "translateY(8px) scale(.96)" },
                        { opacity: 1, transform: "translateY(0) scale(1)" }
                    ], { duration: 260, easing: "cubic-bezier(.2,.75,.3,1)" });
                }
            }
        }

        function updateDeleteButtons() {
            selectionList.querySelectorAll(".selection-slot:not(.is-removing) .delete-selection").forEach(button => {
                button.disabled = selections.length === 1;
            });
        }

        function deleteSelection(selectionId) {
            if (clearAllInProgress) return;
            if (selections.length === 1) return;
            const deletedIndex = selections.findIndex(item => item.id === selectionId);
            const wasActive = activeSelectionId === selectionId;
            const previouslyActive = selections.find(item => item.id === activeSelectionId);
            const previousPositions = captureSelectionPositions();
            const removedSlot = selectionList.querySelector(`.selection-slot[data-selection-id="${selectionId}"]`);
            const listRect = selectionList.getBoundingClientRect();
            const slotRect = removedSlot.getBoundingClientRect();
            const focusWasInside = removedSlot.contains(document.activeElement);

            removedSlot.classList.add("is-removing");
            removedSlot.style.position = "absolute";
            removedSlot.style.left = `${slotRect.left - listRect.left}px`;
            removedSlot.style.top = `${slotRect.top - listRect.top}px`;
            removedSlot.style.width = `${slotRect.width}px`;
            removedSlot.removeAttribute("data-selection-id");
            removedSlot.inert = true;

            selections.splice(deletedIndex, 1);

            const remainingSlots = getSelectionSlots();
            selections.forEach((selection, index) => {
                selection.id = index + 1;
                const slot = remainingSlots[index];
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
                if (focusWasInside) selectionList.querySelector(`[data-selection-id="${next.id}"]`)?.focus();
            } else {
                setActiveSelection(previouslyActive.id);
            }
            animateSelectionReflow(previousPositions);
            if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
                removedSlot.remove();
            } else {
                removedSlot.animate([
                    { opacity: 1, transform: "scale(1)" },
                    { opacity: 0, transform: "scale(.9)" }
                ], { duration: 190, easing: "ease-in", fill: "forwards" }).onfinish = () => removedSlot.remove();
            }
            saveSelections();
        }

        function setActiveSelection(selectionId, persist = true) {
            activeSelectionId = selectionId;
            const selection = selections.find(item => item.id === selectionId);
            getSelectionSlots().forEach(slot => {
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
            attachJellyPress(button);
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

        addSelectionButton.addEventListener("click", () => {
            if (!clearAllInProgress) addSelection();
        });
        clearSelectionsButton.addEventListener("click", () => {
            if (clearAllInProgress) return;
            const finishClear = () => {
                selections.length = 0;
                selectionList.replaceChildren();
                activeSelectionId = null;
                nextSelectionId = 1;
                selectionList.inert = false;
                suitButtons.inert = false;
                rankButtons.inert = false;
                addSelectionButton.disabled = false;
                clearSelectionsButton.disabled = false;
                clearAllInProgress = false;
                addSelection({}, true, false);
            };

            if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
                finishClear();
                return;
            }

            clearAllInProgress = true;
            selectionList.inert = true;
            suitButtons.inert = true;
            rankButtons.inert = true;
            addSelectionButton.disabled = true;
            clearSelectionsButton.disabled = true;
            getSelectionSlots().forEach(slot => slot.classList.add("is-clearing"));
            window.setTimeout(finishClear, 150);
        });

        const savedState = loadSavedState();
        if (savedState?.selections.length) {
            savedState.selections.forEach(selection => addSelection(selection, false, false));
            const activeIndex = Math.min(Math.max(Number(savedState.activeSelectionId) - 1, 0), selections.length - 1);
            setActiveSelection(selections[activeIndex].id, false);
        } else {
            addSelection({}, true, false);
        }
