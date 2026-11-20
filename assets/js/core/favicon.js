// The favicon link carries its own dark variant, so each page swaps the icon it actually links.
(function () {
  const faviconEl = document.getElementById("favicon-svg");
  const darkFavicon = faviconEl && faviconEl.dataset.darkHref;

  if (darkFavicon) {
    const lightFavicon = faviconEl.getAttribute("href");

    const darkModeQuery = window.matchMedia("(prefers-color-scheme: dark)");

    function updateFavicon(e) {
      faviconEl.href = e.matches ? darkFavicon : lightFavicon;
    }

    // Set favicon on load
    updateFavicon(darkModeQuery);

    // Listen for system preference changes
    darkModeQuery.addEventListener("change", updateFavicon);
  }
})();
