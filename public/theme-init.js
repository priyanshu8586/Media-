// Runs before first paint (loaded as a blocking external script so the CSP
// does not need an inline-script exception). Applies the saved theme.
(function () {
  try {
    var saved = localStorage.getItem("mv-theme");
    var theme =
      saved === "light" || saved === "dark"
        ? saved
        : window.matchMedia("(prefers-color-scheme: light)").matches
          ? "light"
          : "dark";
    document.documentElement.setAttribute("data-theme", theme);
  } catch (e) {
    document.documentElement.setAttribute("data-theme", "dark");
  }
})();
