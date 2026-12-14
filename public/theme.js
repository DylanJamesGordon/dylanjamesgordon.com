// Light/dark theme. Defaults to the OS setting; a visitor's choice is saved.
(function () {
    var KEY = "theme";
    var root = document.documentElement;
    var media = window.matchMedia("(prefers-color-scheme: dark)");

    function stored() {
        try { return localStorage.getItem(KEY); } catch (e) { return null; }
    }

    function apply(theme) {
        root.setAttribute("data-theme", theme);
        var button = document.querySelector(".theme-toggle");
        if (button) {
            var next = theme === "dark" ? "Light" : "Dark";
            button.textContent = next;
            button.setAttribute("aria-label", "Switch to " + next.toLowerCase() + " theme");
        }
    }

    function current() {
        var saved = stored();
        if (saved === "light" || saved === "dark") return saved;
        return media.matches ? "dark" : "light";
    }

    apply(current());

    // Follow OS changes until the visitor picks a theme.
    media.addEventListener("change", function () {
        if (!stored()) apply(current());
    });

    document.addEventListener("DOMContentLoaded", function () {
        var button = document.querySelector(".theme-toggle");
        if (!button) return;
        button.hidden = false;
        apply(root.getAttribute("data-theme"));
        button.addEventListener("click", function () {
            var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
            try { localStorage.setItem(KEY, next); } catch (e) { /* storage blocked */ }
            apply(next);
        });
    });
})();
