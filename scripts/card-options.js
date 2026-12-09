/** Build and wire the shared suit/rank selection controls. */
function setupCardOptionControls(onChange = () => {}) {
    const rankBox = document.getElementById("rankCheckboxes");
    if (!rankBox) return;

    rankBox.replaceChildren(...ranks.map(rank => {
        const label = document.createElement("label");
        const input = document.createElement("input");
        input.type = "checkbox";
        input.className = "rank";
        input.value = rank.v;
        input.checked = true;
        label.append(input, ` ${rank.l}`);
        return label;
    }));

    const setChecks = (selector, predicate) => {
        document.querySelectorAll(selector).forEach(input => {
            input.checked = predicate(input);
        });
        onChange();
    };

    const actions = {
        selectAllSuits: () => setChecks(".suit", () => true),
        deselectAllSuits: () => setChecks(".suit", () => false),
        selectReds: () => setChecks(".suit", input => input.value === "hearts" || input.value === "diamonds"),
        selectBlacks: () => setChecks(".suit", input => input.value === "clubs" || input.value === "spades"),
        selectAllRanks: () => setChecks(".rank", () => true),
        deselectAllRanks: () => setChecks(".rank", () => false),
        selectAllCourtsRanks: () => setChecks(".rank", input => Number(input.value) >= 11 && Number(input.value) <= 13),
        selectAllNumsRanks: () => setChecks(".rank", input => Number(input.value) <= 10 || Number(input.value) === 14)
    };

    Object.entries(actions).forEach(([id, action]) => {
        document.getElementById(id)?.addEventListener("click", action);
    });
    rankBox.addEventListener("change", onChange);
    document.querySelectorAll(".suit").forEach(input => input.addEventListener("change", onChange));
}
