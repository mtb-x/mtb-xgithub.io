const minimumWaitInput = document.getElementById("minimumWait");
const maximumWaitInput = document.getElementById("maximumWait");
const stopDisplay = document.getElementById("stopDisplay");
const stopMessage = document.getElementById("stopMessage");
const startStopButton = document.getElementById("startStop");
const stopScreenFlash = document.getElementById("stopScreenFlash");
const stopRangeFill = document.getElementById("stopRangeFill");
const stopRangeValue = document.getElementById("stopRangeValue");
const stopRangeControl = document.getElementById("stopRangeControl");
const minimumWaitThumb = document.getElementById("minimumWaitThumb");
const maximumWaitThumb = document.getElementById("maximumWaitThumb");
const stopPresetButtons = [...document.querySelectorAll(".stop-preset-buttons button")];
let stopTimer;
let stopIsWaiting = false;

function updateStopRange(activeInput) {
    let minimum = Number(minimumWaitInput.value);
    let maximum = Number(maximumWaitInput.value);

    if (activeInput === minimumWaitInput && minimum >= maximum) {
        minimum = maximum - 1;
        minimumWaitInput.value = String(minimum);
    } else if (activeInput === maximumWaitInput && maximum <= minimum) {
        maximum = minimum + 1;
        maximumWaitInput.value = String(maximum);
    }

    minimumWaitInput.setAttribute("aria-valuetext", `${minimum} second${minimum === 1 ? "" : "s"}`);
    maximumWaitInput.setAttribute("aria-valuetext", `${maximum} seconds`);
    stopRangeValue.textContent = `${minimum}–${maximum} seconds`;
    const minimumPosition = ((minimum - 1) / 19) * 100;
    const maximumPosition = ((maximum - 1) / 19) * 100;
    stopRangeFill.style.left = `${minimumPosition}%`;
    stopRangeFill.style.width = `${maximumPosition - minimumPosition}%`;
    minimumWaitThumb.style.left = `calc(${minimumPosition}% + ${10 - minimumPosition * .2}px)`;
    maximumWaitThumb.style.left = `calc(${maximumPosition}% + ${10 - maximumPosition * .2}px)`;
}

function setTimingDisabled(disabled) {
    minimumWaitInput.disabled = disabled;
    maximumWaitInput.disabled = disabled;
    stopPresetButtons.forEach(button => { button.disabled = disabled; });
    stopRangeControl.classList.toggle("is-disabled", disabled);
}

function clearSelectedPreset() {
    stopPresetButtons.forEach(button => {
        button.setAttribute("aria-pressed", "false");
        button.classList.remove("is-selected");
    });
}

function revealStop() {
    stopIsWaiting = false;
    stopDisplay.textContent = "STOP";
    stopDisplay.removeAttribute("aria-label");
    stopDisplay.classList.remove("is-waiting");
    stopDisplay.classList.add("is-stopped");
    stopMessage.textContent = "";
    startStopButton.disabled = false;
    startStopButton.textContent = "Start again";
    startStopButton.classList.remove("is-cancel");
    setTimingDisabled(false);

    stopScreenFlash.classList.remove("is-flashing");
    void stopScreenFlash.offsetWidth;
    stopScreenFlash.classList.add("is-flashing");
}

function cancelStopTimer() {
    window.clearTimeout(stopTimer);
    stopIsWaiting = false;
    stopDisplay.textContent = "Ready";
    stopDisplay.removeAttribute("aria-label");
    stopDisplay.classList.remove("is-waiting", "is-stopped");
    stopMessage.textContent = "";
    startStopButton.textContent = "Start";
    startStopButton.classList.remove("is-cancel");
    setTimingDisabled(false);
}

function startStopTimer() {
    if (stopIsWaiting) {
        cancelStopTimer();
        return;
    }

    const minimum = minimumWaitInput.valueAsNumber;
    const maximum = maximumWaitInput.valueAsNumber;
    const delaySeconds = minimum + Math.random() * (maximum - minimum);

    const waitingDots = document.createElement("span");
    waitingDots.className = "waiting-dots";
    waitingDots.setAttribute("aria-hidden", "true");
    for (let index = 0; index < 3; index += 1) {
        const dot = document.createElement("span");
        dot.textContent = ".";
        waitingDots.append(dot);
    }

    stopDisplay.replaceChildren(waitingDots);
    stopDisplay.setAttribute("aria-label", "Waiting for the stop signal");
    stopDisplay.classList.remove("is-stopped");
    stopDisplay.classList.add("is-waiting");
    stopMessage.textContent = "";
    startStopButton.disabled = false;
    startStopButton.textContent = "Cancel";
    startStopButton.classList.add("is-cancel");
    stopIsWaiting = true;
    setTimingDisabled(true);
    window.clearTimeout(stopTimer);
    stopTimer = window.setTimeout(revealStop, delaySeconds * 1000);
}

stopPresetButtons.forEach(button => {
    button.addEventListener("click", () => {
        stopRangeControl.classList.add("is-animating");
        minimumWaitInput.value = button.dataset.min;
        maximumWaitInput.value = button.dataset.max;
        requestAnimationFrame(() => requestAnimationFrame(updateStopRange));
        clearSelectedPreset();
        button.setAttribute("aria-pressed", "true");
        button.classList.add("is-selected");
        window.setTimeout(() => stopRangeControl.classList.remove("is-animating"), 360);
    });
});

[minimumWaitInput, maximumWaitInput].forEach(input => {
    input.addEventListener("input", () => {
        stopRangeControl.classList.remove("is-animating");
        updateStopRange(input);
        clearSelectedPreset();
    });
    input.addEventListener("focus", () => stopRangeControl.classList.add(input === minimumWaitInput ? "is-min-focused" : "is-max-focused"));
    input.addEventListener("blur", () => stopRangeControl.classList.remove(input === minimumWaitInput ? "is-min-focused" : "is-max-focused"));
});

startStopButton.addEventListener("click", startStopTimer);
stopScreenFlash.addEventListener("animationend", () => stopScreenFlash.classList.remove("is-flashing"));
updateStopRange();
