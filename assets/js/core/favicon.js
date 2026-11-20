// {{ $faviconDarkExists := fileExists (path.Join "static" "favicon-dark.svg") }}{{ $lightFavicon := "favicon.svg" | relURL }}{{ $darkFavicon := "favicon-dark.svg" | relURL }}{{ $favicon := partial "utils/favicon.html" . }}{{ with $favicon.path }}{{ $lightFavicon = . }}{{ $faviconDarkExists = false }}{{ end }}{{ with $favicon.dark }}{{ $darkFavicon = . }}{{ $faviconDarkExists = true }}{{ end }}
(function () {
  const faviconEl = document.getElementById("favicon-svg");
  const faviconDarkExists = "{{ $faviconDarkExists }}" === "true";

  if (faviconEl && faviconDarkExists) {
    const lightFavicon = '{{ $lightFavicon }}';
    const darkFavicon = '{{ $darkFavicon }}';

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
