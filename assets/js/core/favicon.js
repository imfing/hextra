// {{ $faviconDarkExists := fileExists (path.Join "static" "favicon-dark.svg") }}
// The favicon link carries its own dark variant, so each page swaps the icon it actually links.
(function () {
  const faviconEl = document.getElementById("favicon-svg");
  // A favicons.html override that predates data-dark-href links favicon.svg without it, so keep swapping in favicon-dark.svg there.
  const isLegacyFavicon = faviconEl && "{{ $faviconDarkExists }}" === "true" && faviconEl.getAttribute("href") === '{{ "favicon.svg" | relURL }}';
  const darkFavicon = faviconEl && (faviconEl.dataset.darkHref || (isLegacyFavicon && '{{ "favicon-dark.svg" | relURL }}'));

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
