// =========================================================================
// Site Data Loader — Satkhira Cyber Crime Alert Team
// =========================================================================

window.SiteData = (function () {
  async function loadAllData() {
    const cfg = window.SITE_CONFIG;
    const fallback = cfg.FALLBACK_DATA;

    if (!cfg.DATA_SOURCE_URL || cfg.DATA_SOURCE_URL.trim() === "") {
      return fallback;
    }

    try {
      const requestUrl = new URL(cfg.DATA_SOURCE_URL, window.location.href);
      requestUrl.searchParams.set("t", Date.now().toString());

      const response = await fetch(requestUrl.toString(), {
        method: "GET",
        redirect: "follow"
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const json = await response.json();
      if (!json || typeof json !== "object" || json.status === "error") {
        throw new Error(json && json.message ? json.message : "The content service returned an invalid response.");
      }

      const settingsMap = { ...fallback.settings };
      if (Array.isArray(json.settings)) {
        json.settings.forEach((row) => {
          if (row.key && row.value) {
            settingsMap[row.key.trim()] = String(row.value).trim();
          }
        });
      }

      return {
        settings: settingsMap,
        gallery: Array.isArray(json.gallery) && json.gallery.length > 0 ? json.gallery : fallback.gallery,
        team: Array.isArray(json.team) && json.team.length > 0 ? json.team : fallback.team,
        notices: Array.isArray(json.notices) && json.notices.length > 0 ? json.notices : fallback.notices
      };
    } catch (err) {
      console.error("Site data load error:", err);
      return fallback;
    }
  }

  return { loadAllData };
})();