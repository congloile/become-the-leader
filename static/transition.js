/* Shared page navigation for Become the Leader. */
(() => {
    "use strict";

    const root = document.documentElement;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const exitDuration = 150; // Keep in sync with style.css.
    let navigating = false;
    let navigationTimer = null;

    function resetTransition() {
        if (navigationTimer !== null) {
            window.clearTimeout(navigationTimer);
            navigationTimer = null;
        }
        navigating = false;
        root.classList.remove("game-page-leaving");
    }

    // Call only after validation / successful API requests.
    function navigateTo(url) {
        if (navigating) return;
        navigating = true;

        if (reducedMotion.matches || !root.classList.contains("game-page-transition") ||
            !document.querySelector("body > main")) {
            window.location.assign(url);
            return;
        }

        root.classList.add("game-page-leaving");
        navigationTimer = window.setTimeout(() => {
            navigationTimer = null;
            window.location.assign(url);
        }, exitDuration);
    }

    window.navigateTo = navigateTo;

    // Also support ordinary internal links, without breaking new tabs,
    // downloads, external links, or same-page anchors.
    document.addEventListener("click", (event) => {
        if (navigating) {
            event.preventDefault();
            event.stopImmediatePropagation();
            return;
        }
        if (event.defaultPrevented || event.button !== 0 || event.ctrlKey ||
            event.metaKey || event.shiftKey || event.altKey) return;
        if (!(event.target instanceof Element)) return;
        const link = event.target.closest("a[href]");
        if (!link || link.hasAttribute("download") ||
            (link.target && link.target.toLowerCase() !== "_self")) return;
        const href = link.getAttribute("href");
        if (!href || href.startsWith("#")) return;
        const destination = new URL(link.href, window.location.href);
        if (destination.origin !== window.location.origin ||
            !["http:", "https:"].includes(destination.protocol)) return;
        if (destination.pathname === window.location.pathname &&
            destination.search === window.location.search && destination.hash) return;
        event.preventDefault();
        navigateTo(destination.href);
    });

    // Capture repeated clicks/submissions while a transition is running.
    function blockRepeatedAction(event) {
        if (!navigating) return;
        event.preventDefault();
        event.stopImmediatePropagation();
    }
    document.addEventListener("click", blockRepeatedAction, true);
    document.addEventListener("submit", blockRepeatedAction, true);

    // Restore visibility and controls when returning with browser Back/Forward.
    window.addEventListener("pageshow", (event) => {
        if (event.persisted) resetTransition();
    });
})();
