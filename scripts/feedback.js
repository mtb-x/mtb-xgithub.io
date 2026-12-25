(() => {
    const form = document.getElementById("feedbackForm");
    const toastRegion = document.getElementById("feedbackToasts");
    const status = document.getElementById("feedbackFormStatus");

    function showFeedbackToast(messageText) {
        const toast = document.createElement("div");
        toast.className = "feedback-toast";
        toast.setAttribute("role", "status");
        const icon = document.createElement("strong");
        icon.className = "feedback-toast-icon";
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

    form.addEventListener("submit", async event => {
        event.preventDefault();
        if (!form.reportValidity()) return;

        const nameField = form.elements.namedItem("name");
        const emailField = form.elements.namedItem("email");
        const originalName = nameField.value;
        const originalEmailName = emailField.name;
        nameField.value = originalName.trim() || "Anonymous";
        if (!emailField.value.trim()) emailField.removeAttribute("name");
        status.textContent = "Sending…";
        form.querySelector("[type=submit]").disabled = true;

        let submitted = false;
        try {
            const response = await fetch(form.action, {
                method: form.method,
                body: new FormData(form),
                headers: { Accept: "application/json" }
            });
            if (!response.ok) throw new Error("The feedback could not be sent.");
            form.reset();
            submitted = true;
            status.textContent = "";
            showFeedbackToast("Thanks for your feedback!");
        } catch (error) {
            status.textContent = "Sorry, your feedback could not be sent. Please try again.";
        } finally {
            if (!submitted) nameField.value = originalName;
            emailField.name = originalEmailName;
            form.querySelector("[type=submit]").disabled = false;
        }
    });

    const coffeeButton = document.querySelector(".coffee-button");
    const strength = Number(coffeeButton.dataset.strength) || 40;
    coffeeButton.addEventListener("pointermove", event => {
        if (event.pointerType === "touch" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const rect = coffeeButton.getBoundingClientRect();
        const dx = event.clientX - (rect.left + rect.width / 2);
        const dy = event.clientY - (rect.top + rect.height / 2);
        const distance = Math.hypot(dx, dy);
        const maxDistance = Math.max(rect.width, rect.height) * 1.2;
        if (distance < maxDistance) {
            const factor = (1 - distance / maxDistance) * strength / maxDistance;
            coffeeButton.style.transform = `translate(${dx * factor}px, ${dy * factor}px)`;
        }
    });
    coffeeButton.addEventListener("pointerleave", () => { coffeeButton.style.transform = "translate(0, 0)"; });
})();
