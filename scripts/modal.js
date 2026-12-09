/** Shared modal open/close behaviour. Page-specific validation stays with the page. */
(() => {
    const modal = document.getElementById("modal");
    if (!modal) return;

    const openButton = document.getElementById("settingsBtn");
    const closeButton = document.getElementById("closeModal");

    function setModalOpen(isOpen) {
        modal.classList.toggle("show", isOpen);
        document.body.style.overflow = isOpen ? "hidden" : "";
        if (isOpen) closeButton?.focus();
        else openButton?.focus();
    }

    openButton?.addEventListener("click", () => setModalOpen(true));
    closeButton?.addEventListener("click", () => setModalOpen(false));
    modal.addEventListener("click", event => {
        if (event.target === modal && modal.dataset.closeOnBackdrop !== "false") setModalOpen(false);
    });
    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && modal.classList.contains("show") && modal.dataset.closeOnEscape !== "false") {
            setModalOpen(false);
        }
    });
})();
