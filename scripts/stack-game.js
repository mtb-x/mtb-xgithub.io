(() => {
    const startButton = document.getElementById("startBtn");
    const cardArea = document.getElementById("cards");
    const questionPrompt = document.getElementById("stackQuestionPrompt");
    const guessingTypeSelector = document.getElementById("stack-guessing-type");
    const timerToggle = document.getElementById("quick-timer-toggle");
    const timerDurationInput = document.getElementById("quick-timer-duration");
    const timerStepButtons = [...document.querySelectorAll(".stack-timer-step")];
    const timerSetting = document.querySelector(".stack-timer-setting");
    const autoRevealDelayInput = document.getElementById("stackAutoRevealDelay");
    const autoPrompt = document.getElementById("stackAutoPrompt");
    const autoAnswer = document.getElementById("stackAutoAnswer");
    const autoAnswerText = document.getElementById("stackAutoAnswerText");
    const autoPauseButton = document.getElementById("stackAutoPause");
    const autoRevealButton = document.getElementById("stackAutoReveal");
    const autoFailedButton = document.getElementById("stackAutoFailed");
    const questionTimer = document.getElementById("stackQuestionTimer");
    const questionTimerFill = document.getElementById("stackQuestionTimerFill");
    const screenFlash = document.getElementById("stackScreenFlash");
    const confettiCanvas = document.getElementById("stackConfettiCanvas");
    const fireConfetti = window.confetti?.create(confettiCanvas, {
        resize: true,
        useWorker: true,
        disableForReducedMotion: true
    });
    const perfectOverlay = document.getElementById("stackPerfectOverlay");
    let perfectOverlayTimer = null;
    const answerButtons = [...document.querySelectorAll(".stack-answer")];
    const incorrectCountOutput = document.getElementById("stackIncorrectCount");
    const totalCountOutput = document.getElementById("stackTotalCount");
    const accuracyOutput = document.getElementById("stackAccuracy");
    const accuracyStat = document.getElementById("stackAccuracyStat");
    const playTimeOutput = document.getElementById("stackPlayTime");
    const mistakesList = document.getElementById("stackMistakes");
    const leaderboardList = document.getElementById("stackLeaderboard");
    const clearLeaderboardButton = document.getElementById("clearStackLeaderboard");
    const toastRegion = document.getElementById("stackToasts");
    const LEADERBOARD_STORAGE_KEY = "mut-stack-trainer-leaderboard-v1";

    let isRunning = false;
    let roundAnswered = false;
    let currentRound = null;
    let nextQuestionTimer = null;
    let questionTimerFrame = null;
    let activeGameMode = null;
    let autoPhase = "idle";
    let autoPaused = false;
    let autoFailed = false;
    let autoCountdownTimer = null;
    let autoCountdownDeadline = 0;
    let autoRemainingMs = 0;
    let statsTicker = null;
    let sessionStats = { incorrect: 0, total: 0, mistakes: [], elapsedMs: 0, startedAt: null };

    function readLeaderboard() {
        try {
            const stored = JSON.parse(localStorage.getItem(LEADERBOARD_STORAGE_KEY) || "{}");
            return stored && typeof stored === "object" && !Array.isArray(stored) ? stored : {};
        } catch {
            return {};
        }
    }

    function getElapsedMs() {
        return sessionStats.elapsedMs + (sessionStats.startedAt === null ? 0 : performance.now() - sessionStats.startedAt);
    }

    function formatPlayTime(milliseconds) {
        const totalSeconds = Math.floor(milliseconds / 1000);
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;
        return hours ? `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}` : `${minutes}:${String(seconds).padStart(2, "0")}`;
    }

    function renderStatList(list, items, emptyMessage, renderItem) {
        list.replaceChildren();
        if (!items.length) {
            const empty = document.createElement("li");
            empty.className = "stack-stats-empty";
            empty.textContent = emptyMessage;
            list.appendChild(empty);
            return;
        }
        items.forEach(item => {
            const row = document.createElement("li");
            renderItem(row, item);
            list.appendChild(row);
        });
    }

    function renderStats() {
        const isAutoMode = isAutoPlaySelected();
        accuracyStat.classList.toggle("is-disabled", isAutoMode);
        incorrectCountOutput.textContent = String(sessionStats.incorrect);
        totalCountOutput.textContent = String(sessionStats.total);
        accuracyOutput.textContent = isAutoMode ? "—" : sessionStats.total ? `${Math.round(((sessionStats.total - sessionStats.incorrect) / sessionStats.total) * 100)}%` : "—";
        playTimeOutput.textContent = formatPlayTime(getElapsedMs());
        renderStatList(mistakesList, sessionStats.mistakes, "No incorrect guesses yet.", (row, item) => {
            if (item.isRed) row.classList.add("stack-mistake-red");
            const label = document.createElement("span");
            label.textContent = item.label;
            row.appendChild(label);
        });

        const leaderboard = Object.values(readLeaderboard())
            .filter(item => item && typeof item.cardKey === "string" && Number.isInteger(item.position) && Number.isFinite(item.count))
            .sort((a, b) => b.count - a.count || a.position - b.position || a.cardKey.localeCompare(b.cardKey))
            .slice(0, 5);
        renderStatList(leaderboardList, leaderboard, "No misses recorded yet.", (row, item) => {
            const label = document.createElement("span");
            label.textContent = `${getCardAnswerLabel(item.cardKey)} (position ${item.position})`;
            const count = document.createElement("span");
            count.textContent = `${item.count} ${item.count === 1 ? "miss" : "misses"}`;
            row.append(label, count);
        });
    }

    function recordGuess(wasCorrect) {
        sessionStats.total += 1;
        if (!wasCorrect && currentRound) {
            sessionStats.incorrect += 1;
            const isCard = currentRound.targetType === "Card";
            const targetCard = getCardFromStackKey(currentRound.targetCardKey);
            const item = {
                key: `${currentRound.targetPosition}:${currentRound.targetCardKey}`,
                label: isCard ? `${targetCard?.r.l || "?"}${targetCard?.s.symbol || ""}` : String(currentRound.targetPosition),
                isRed: isCard && targetCard?.s.color === "red"
            };
            sessionStats.mistakes.unshift(item);
            const leaderboard = readLeaderboard();
            const existing = leaderboard[item.key];
            leaderboard[item.key] = {
                cardKey: currentRound.targetCardKey,
                position: currentRound.targetPosition,
                label: `${getCardAnswerLabel(currentRound.targetCardKey)} (position ${currentRound.targetPosition})`,
                count: (Number.isFinite(existing?.count) ? existing.count : 0) + 1
            };
            try {
                localStorage.setItem(LEADERBOARD_STORAGE_KEY, JSON.stringify(leaderboard));
            } catch {
                // Session stats remain available if browser storage is unavailable.
            }
        }
        renderStats();
    }

    function beginStatsSession() {
        sessionStats = { incorrect: 0, total: 0, mistakes: [], elapsedMs: 0, startedAt: performance.now() };
        renderStats();
        window.clearInterval(statsTicker);
        statsTicker = window.setInterval(() => {
            playTimeOutput.textContent = formatPlayTime(getElapsedMs());
        }, 1000);
    }

    function endStatsSession() {
        if (sessionStats.startedAt !== null) {
            sessionStats.elapsedMs += performance.now() - sessionStats.startedAt;
            sessionStats.startedAt = null;
        }
        window.clearInterval(statsTicker);
        statsTicker = null;
        renderStats();
    }

    function fireSideConfetti() {
        if (!fireConfetti) return;
        perfectOverlay.setAttribute("aria-hidden", "false");
        perfectOverlay.classList.add("is-visible");
        window.clearTimeout(perfectOverlayTimer);
        perfectOverlayTimer = window.setTimeout(() => {
            perfectOverlay.classList.remove("is-visible");
            perfectOverlay.setAttribute("aria-hidden", "true");
            perfectOverlayTimer = null;
        }, 2000);
        const colors = ["#f59e0b", "#ec4899", "#818cf8", "#22d3ee", "#5eead4", "#fde047"];
        const end = Date.now() + 1200;
        (function frame() {
            fireConfetti({ particleCount: 4, angle: 60, spread: 60, origin: { x: 0, y: 0.68 }, colors, zIndex: 9999 });
            fireConfetti({ particleCount: 4, angle: 120, spread: 60, origin: { x: 1, y: 0.68 }, colors, zIndex: 9999 });
            if (Date.now() < end) requestAnimationFrame(frame);
        })();
    }

    function showStackToast(messageText) {
        const toast = document.createElement("div");
        toast.className = "stack-toast stack-toast-success";
        toast.setAttribute("role", "status");
        const icon = document.createElement("strong");
        icon.className = "stack-toast-icon";
        icon.setAttribute("aria-hidden", "true");
        icon.textContent = "✓";
        const message = document.createElement("span");
        message.textContent = messageText;
        toast.append(icon, message);
        toastRegion.appendChild(toast);

        window.setTimeout(() => {
            toast.classList.add("is-leaving");
            toast.addEventListener("animationend", () => toast.remove(), { once: true });
            window.setTimeout(() => toast.remove(), 400);
        }, 2800);
    }

    clearLeaderboardButton.addEventListener("click", () => {
        try {
            localStorage.removeItem(LEADERBOARD_STORAGE_KEY);
        } catch {
            renderStats();
            return;
        }
        renderStats();
        showStackToast("Missed guesses history deleted");
    });

    window.showStackToast = showStackToast;

    function isMultipleChoiceSelected() {
        return document.getElementById("tab-multiple-choice").getAttribute("aria-selected") === "true";
    }

    function isAutoPlaySelected() {
        return document.getElementById("tab-auto-play").getAttribute("aria-selected") === "true";
    }

    function updateStartAvailability() {
        startButton.disabled = !isRunning && !isMultipleChoiceSelected() && !isAutoPlaySelected();
    }

    function getAvailableStackEntries() {
        return Object.entries(stackRange)
            .map(([position, cardKey]) => ({ position: Number(position), cardKey }))
            .filter(entry => entry.position >= stackRangeLower && entry.position <= stackRangeUpper)
            .sort((a, b) => a.position - b.position);
    }

    function pickRandom(items) {
        return items[Math.floor(Math.random() * items.length)];
    }

    function shuffle(items) {
        const shuffled = [...items];
        for (let index = shuffled.length - 1; index > 0; index--) {
            const swapIndex = Math.floor(Math.random() * (index + 1));
            [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
        }
        return shuffled;
    }

    function getTimerDurationMs() {
        const seconds = timerDurationInput.valueAsNumber;
        if (!Number.isInteger(seconds) || seconds < 1 || seconds > 60) return 5000;
        return seconds * 1000;
    }

    function isTimerEnabled() {
        return timerToggle.getAttribute("aria-checked") === "true";
    }

    function updateTimerSettingControls() {
        const enabled = isTimerEnabled();
        timerDurationInput.disabled = !enabled;
        timerSetting.classList.toggle("is-disabled", !enabled);
        timerToggle.setAttribute("aria-label", enabled ? "Timer on" : "Timer off");
        const seconds = timerDurationInput.valueAsNumber;
        timerStepButtons.forEach(button => {
            const change = Number(button.dataset.change);
            button.disabled = !enabled || !Number.isInteger(seconds) ||
                (change < 0 && seconds <= Number(timerDurationInput.min)) ||
                (change > 0 && seconds >= Number(timerDurationInput.max));
        });
    }

    function stopQuestionTimer(hide = false) {
        if (questionTimerFrame !== null) cancelAnimationFrame(questionTimerFrame);
        questionTimerFrame = null;
        if (hide) questionTimer.hidden = true;
    }

    function startQuestionTimer() {
        stopQuestionTimer(true);
        if (activeGameMode !== "multiple-choice" || !isTimerEnabled() || !isRunning || roundAnswered) return;

        const durationMs = getTimerDurationMs();
        const durationSeconds = durationMs / 1000;
        const startTime = performance.now();
        questionTimer.hidden = false;
        questionTimer.setAttribute("aria-valuemax", String(durationSeconds));
        questionTimer.setAttribute("aria-valuenow", String(durationSeconds));
        questionTimer.classList.remove("is-low");
        questionTimerFill.style.transform = "scaleX(1)";

        function updateTimer(now) {
            if (!isRunning || roundAnswered || !isTimerEnabled()) {
                stopQuestionTimer(true);
                return;
            }

            const remainingMs = Math.max(0, durationMs - (now - startTime));
            const progress = remainingMs / durationMs;
            questionTimerFill.style.transform = `scaleX(${progress})`;
            questionTimer.setAttribute("aria-valuenow", String((remainingMs / 1000).toFixed(1)));
            questionTimer.classList.toggle("is-low", progress <= .25);

            if (remainingMs === 0) {
                questionTimerFrame = null;
                handleTimerExpired();
                return;
            }
            questionTimerFrame = requestAnimationFrame(updateTimer);
        }

        questionTimerFrame = requestAnimationFrame(updateTimer);
    }

    function flashScreen() {
        screenFlash.classList.remove("is-flashing");
        void screenFlash.offsetWidth;
        screenFlash.classList.add("is-flashing");
    }

    screenFlash.addEventListener("animationend", () => screenFlash.classList.remove("is-flashing"));

    function getCardFromStackKey(cardKey) {
        const match = /^(ace|king|queen|jack|10|[2-9])_of_(hearts|diamonds|clubs|spades)$/.exec(cardKey);
        if (!match) return null;

        const rankValues = { jack: 11, queen: 12, king: 13, ace: 14 };
        const rankValue = rankValues[match[1]] ?? Number(match[1]);
        const rank = ranks.find(item => item.v === rankValue);
        const suit = suits.find(item => item.name === match[2]);
        return rank && suit ? { r: rank, s: suit } : null;
    }

    function getCardAnswerLabel(cardKey) {
        const card = getCardFromStackKey(cardKey);
        if (!card) return cardKey;
        const rankLabels = { 11: "Jack", 12: "Queen", 13: "King", 14: "Ace" };
        const rankLabel = rankLabels[card.r.v] || String(card.r.v);
        return `${rankLabel} of ${card.s.label} ${card.s.symbol}`;
    }

    function setCardArea(type, value) {
        cardArea.replaceChildren();
        cardArea.classList.toggle("is-number", type === "position");
        cardArea.classList.toggle("is-card", type === "card");

        if (type === "position") {
            const number = document.createElement("span");
            number.className = "stack-number-display";
            number.textContent = String(value);
            number.setAttribute("aria-label", `Stack position ${value}`);
            cardArea.appendChild(number);
            return;
        }

        const card = getCardFromStackKey(value);
        if (!card) {
            cardArea.textContent = "Card unavailable";
            return;
        }
        cardArea.appendChild(createCardImage(card));
    }

    function renderAnswers(options, correctValue, answerType) {
        options.forEach((option, index) => {
            const button = answerButtons[index];
            button.replaceChildren();
            button.classList.remove("is-correct", "is-wrong", "is-answer-key", "is-number-answer", "is-card-answer");
            button.classList.add(answerType === "position" ? "is-number-answer" : "is-card-answer");
            button.disabled = false;
            button.dataset.answer = String(answerType === "position" ? option.position : option.cardKey);

            if (answerType === "position") {
                button.textContent = String(option.position);
                button.setAttribute("aria-label", `Position ${option.position}`);
            } else {
                const label = getCardAnswerLabel(option.cardKey);
                button.textContent = label;
                button.setAttribute("aria-label", label);
            }

            if (button.dataset.answer === String(correctValue)) button.dataset.correct = "true";
            else delete button.dataset.correct;
        });
    }

    function showNextQuestion() {
        stopQuestionTimer(true);
        const entries = getAvailableStackEntries();
        if (entries.length < 4) {
            stopGame();
            showSiteMessage("Choose a stack range with at least four positions before starting.", "Stack range too small");
            return;
        }

        roundAnswered = false;
        const guessingType = guessingTypeSelector.value;
        const showCard = guessingType === "positions" || (guessingType === "both" && Math.random() < .5);
        const target = pickRandom(entries);
        currentRound = {
            answerType: showCard ? "position" : "card",
            correctValue: showCard ? target.position : target.cardKey,
            targetType: showCard ? "Card" : "Position",
            targetValue: showCard ? target.cardKey : String(target.position),
            targetPosition: target.position,
            targetCardKey: target.cardKey
        };

        if (showCard) {
            setCardArea("card", target.cardKey);
            questionPrompt.textContent = "Which stack position is this card?";
            const options = shuffle([target, ...shuffle(entries.filter(entry => entry.position !== target.position)).slice(0, 3)]);
            renderAnswers(options, currentRound.correctValue, "position");
        } else {
            setCardArea("position", target.position);
            questionPrompt.textContent = "Which card is at this position?";
            const options = shuffle([target, ...shuffle(entries.filter(entry => entry.cardKey !== target.cardKey)).slice(0, 3)]);
            renderAnswers(options, currentRound.correctValue, "card");
        }
        startQuestionTimer();
    }

    function clearAutoCountdown() {
        window.clearTimeout(autoCountdownTimer);
        autoCountdownTimer = null;
    }

    function beginAutoCountdown(durationMs, phase) {
        clearAutoCountdown();
        autoPhase = phase;
        autoPaused = false;
        autoRemainingMs = Math.max(0, durationMs);
        autoCountdownDeadline = performance.now() + autoRemainingMs;
        autoCountdownTimer = window.setTimeout(() => {
            autoCountdownTimer = null;
            if (!isRunning || activeGameMode !== "auto-play" || autoPaused) return;
            if (autoPhase === "reveal") revealAutoAnswer();
            else if (autoPhase === "next") startAutoCard();
        }, autoRemainingMs);
    }

    function startAutoCard() {
        const entries = getAvailableStackEntries();
        if (entries.length < 4) {
            stopGame();
            showSiteMessage("Choose a stack range with at least four positions before starting.", "Stack range too small");
            return;
        }
        const target = pickRandom(entries);
        const guessingType = guessingTypeSelector.value;
        const showCard = guessingType === "positions" || (guessingType === "both" && Math.random() < .5);
        currentRound = {
            answerType: showCard ? "position" : "card",
            correctValue: showCard ? target.position : target.cardKey,
            targetType: showCard ? "Card" : "Position",
            targetValue: showCard ? target.cardKey : String(target.position),
            targetPosition: target.position,
            targetCardKey: target.cardKey,
            showCard
        };
        roundAnswered = false;
        autoFailed = false;
        setCardArea(showCard ? "card" : "position", showCard ? target.cardKey : target.position);
        autoPrompt.textContent = showCard
            ? "Study this card before its position is revealed."
            : "Study this position before its card is revealed.";
        autoAnswerText.textContent = "";
        autoAnswerText.setAttribute("aria-label", "Answer hidden");
        autoAnswer.classList.remove("is-revealed", "is-paused", "is-counting", "is-card-answer");
        autoAnswer.style.setProperty("--auto-reveal-duration", `${autoRevealDelayInput.valueAsNumber}s`);
        void autoAnswer.offsetWidth;
        autoAnswer.classList.add("is-counting");
        autoPauseButton.disabled = false;
        autoPauseButton.textContent = "Pause";
        autoRevealButton.disabled = false;
        autoFailedButton.disabled = false;
        beginAutoCountdown(autoRevealDelayInput.valueAsNumber * 1000, "reveal");
    }

    function revealAutoAnswer() {
        if (!isRunning || activeGameMode !== "auto-play" || autoPhase !== "reveal") return;
        clearAutoCountdown();
        roundAnswered = true;
        recordGuess(!autoFailed);
        if (currentRound.showCard) {
            autoAnswerText.textContent = String(currentRound.targetPosition);
        } else {
            const card = getCardFromStackKey(currentRound.targetCardKey);
            if (card) autoAnswerText.replaceChildren(createCardImage(card));
            else autoAnswerText.textContent = getCardAnswerLabel(currentRound.targetCardKey);
        }
        autoAnswerText.setAttribute("aria-label", currentRound.showCard
            ? `Position ${currentRound.targetPosition}`
            : getCardAnswerLabel(currentRound.targetCardKey));
        autoAnswer.classList.toggle("is-card-answer", !currentRound.showCard);
        autoAnswer.classList.remove("is-counting", "is-paused");
        autoAnswer.classList.add("is-revealed");
        autoPrompt.textContent = autoFailed ? "Card marked as failed." : "Answer revealed.";
        autoRevealButton.disabled = true;
        autoFailedButton.disabled = true;
        autoPhase = "next";
        autoRemainingMs = incorrectGuessDelayMs;
        if (autoPaused) {
            autoPrompt.textContent = "Paused. Resume when you’re ready for the next card.";
        } else {
            beginAutoCountdown(incorrectGuessDelayMs, "next");
        }
    }

    function pauseOrResumeAutoPlay() {
        if (!isRunning || activeGameMode !== "auto-play") return;
        if (!autoPaused) {
            if (autoPhase === "reveal" || autoPhase === "next") {
                autoRemainingMs = Math.max(0, autoCountdownDeadline - performance.now());
                clearAutoCountdown();
            }
            autoPaused = true;
            if (autoPhase === "reveal") autoAnswer.classList.add("is-paused");
            autoPauseButton.textContent = "Resume";
            autoPrompt.textContent = "Paused.";
            return;
        }
        autoPaused = false;
        autoPauseButton.textContent = "Pause";
        autoAnswer.classList.remove("is-paused");
        if (autoPhase === "reveal" || autoPhase === "next") beginAutoCountdown(autoRemainingMs, autoPhase);
    }

    function resetAutoPlay() {
        clearAutoCountdown();
        autoPhase = "idle";
        autoPaused = false;
        autoFailed = false;
        autoPrompt.textContent = "Press Start to begin Auto play.";
        autoAnswerText.textContent = "Answer appears here";
        autoAnswerText.removeAttribute("aria-label");
        autoAnswer.classList.remove("is-revealed", "is-paused", "is-counting", "is-card-answer");
        autoPauseButton.disabled = true;
        autoPauseButton.textContent = "Pause";
        autoRevealButton.disabled = true;
        autoFailedButton.disabled = true;
    }

    function resetQuestion() {
        stopQuestionTimer(true);
        resetAutoPlay();
        cardArea.classList.remove("is-card", "is-number");
        cardArea.textContent = "Card / number area";
        questionPrompt.textContent = "Press Start to begin a round.";
        answerButtons.forEach(button => {
            button.replaceChildren();
            button.disabled = true;
            button.removeAttribute("data-answer");
            button.removeAttribute("data-correct");
            button.removeAttribute("aria-label");
            button.classList.remove("is-correct", "is-wrong", "is-answer-key", "is-number-answer", "is-card-answer");
        });
        currentRound = null;
        roundAnswered = false;
    }

    function stopGame({ celebrate = false } = {}) {
        const shouldCelebrate = celebrate && activeGameMode === "multiple-choice" && sessionStats.total > 10 && sessionStats.incorrect === 0;
        endStatsSession();
        isRunning = false;
        activeGameMode = null;
        window.clearTimeout(nextQuestionTimer);
        nextQuestionTimer = null;
        startButton.textContent = "Start";
        startButton.classList.remove("is-running");
        startButton.setAttribute("aria-label", "Start game");
        resetQuestion();
        updateStartAvailability();
        if (shouldCelebrate) fireSideConfetti();
    }

    function startGame() {
        if (!isMultipleChoiceSelected() && !isAutoPlaySelected()) return;
        const entries = getAvailableStackEntries();
        if (entries.length < 4) {
            showSiteMessage("Choose a stack range with at least four positions before starting.", "Stack range too small");
            return;
        }
        isRunning = true;
        activeGameMode = isAutoPlaySelected() ? "auto-play" : "multiple-choice";
        beginStatsSession();
        startButton.textContent = "Stop";
        startButton.classList.add("is-running");
        startButton.setAttribute("aria-label", "Stop game");
        if (activeGameMode === "auto-play") startAutoCard();
        else showNextQuestion();
    }

    function submitAnswer(button) {
        if (!isRunning || roundAnswered || button.disabled) return;
        roundAnswered = true;
        stopQuestionTimer();
        const correctButton = answerButtons.find(answer => answer.dataset.correct === "true");
        const wasCorrect = button === correctButton;
        recordGuess(wasCorrect);
        answerButtons.forEach(answer => { answer.disabled = true; });

        if (wasCorrect) {
            button.classList.add("is-correct");
        } else {
            button.classList.add("is-wrong");
            correctButton?.classList.add("is-answer-key");
        }

        nextQuestionTimer = window.setTimeout(() => {
            if (isRunning) showNextQuestion();
        }, wasCorrect ? correctGuessDelayMs : incorrectGuessDelayMs);
    }

    function handleTimerExpired() {
        if (!isRunning || roundAnswered) return;
        roundAnswered = true;
        recordGuess(false);
        stopQuestionTimer();
        answerButtons.forEach(answer => { answer.disabled = true; });
        answerButtons.find(answer => answer.dataset.correct === "true")?.classList.add("is-answer-key");
        flashScreen();
        nextQuestionTimer = window.setTimeout(() => {
            if (isRunning) showNextQuestion();
        }, incorrectGuessDelayMs);
    }

    answerButtons.forEach(button => button.addEventListener("click", () => submitAnswer(button)));
    autoPauseButton.addEventListener("click", pauseOrResumeAutoPlay);
    autoRevealButton.addEventListener("click", revealAutoAnswer);
    autoFailedButton.addEventListener("click", () => {
        if (!isRunning || activeGameMode !== "auto-play" || autoPhase !== "reveal") return;
        autoFailed = true;
        revealAutoAnswer();
    });
    autoRevealDelayInput.addEventListener("change", () => {
        const value = autoRevealDelayInput.valueAsNumber;
        const safeValue = Number.isFinite(value) ? Math.min(60, Math.max(.5, Math.round(value * 2) / 2)) : 3;
        autoRevealDelayInput.value = String(safeValue);
        window.persistQuickStackSettings({ autoRevealSeconds: safeValue });
    });
    startButton.addEventListener("click", () => {
        if (isRunning) stopGame({ celebrate: true });
        else startGame();
    });

    document.addEventListener("stack-trainer-config-change", () => {
        if (isRunning) stopGame();
        else resetQuestion();
    });
    timerToggle.addEventListener("click", () => {
        const enabled = !isTimerEnabled();
        window.persistQuickStackSettings({ timerEnabled: enabled });
        updateTimerSettingControls();
        if (isRunning && !roundAnswered) startQuestionTimer();
        else if (!enabled) stopQuestionTimer(true);
    });
    timerDurationInput.addEventListener("change", () => {
        const value = timerDurationInput.valueAsNumber;
        if (!Number.isInteger(value) || value < 1 || value > 60) timerDurationInput.value = "5";
        window.persistQuickStackSettings({ timerSeconds: timerDurationInput.valueAsNumber });
        updateTimerSettingControls();
        if (isRunning && !roundAnswered) startQuestionTimer();
    });
    timerDurationInput.addEventListener("input", updateTimerSettingControls);
    timerStepButtons.forEach(button => button.addEventListener("click", () => {
        if (!isTimerEnabled()) return;
        const current = timerDurationInput.valueAsNumber;
        const startingValue = Number.isInteger(current) ? current : 5;
        const nextValue = Math.min(60, Math.max(1, startingValue + Number(button.dataset.change)));
        timerDurationInput.value = String(nextValue);
        timerDurationInput.dispatchEvent(new Event("change", { bubbles: true }));
    }));

    document.addEventListener("stack-mode-change", () => {
        const selectedMode = isAutoPlaySelected() ? "auto-play" : "multiple-choice";
        if (isRunning && selectedMode !== activeGameMode) stopGame();
        updateStartAvailability();
        renderStats();
    });
    updateTimerSettingControls();
    renderStats();
    updateStartAvailability();
})();
