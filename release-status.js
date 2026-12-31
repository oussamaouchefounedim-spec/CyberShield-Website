(() => {
  "use strict";
  const owner = "oussamaouchefounedim-spec";
  const repository = "CyberShield-Distribution";
  const apiUrl = "https://api.github.com/repos/" + owner + "/" + repository + "/releases?per_page=100";
  const language = (document.documentElement.lang || "fr").toLowerCase().split("-")[0];
  const messages = {
    fr: {
      date: "Publi\u00e9e le", notes: "Notes de version",
      noRelease: "T\u00e9l\u00e9chargement en pr\u00e9paration. Aucun paquet public n'est actuellement disponible.",
      loadError: "Les informations de version ne peuvent pas \u00eatre charg\u00e9es. Les liens de t\u00e9l\u00e9chargement restent d\u00e9sactiv\u00e9s.",
      preview: "Pr\u00e9version publi\u00e9e", public: "Version publi\u00e9e",
      latestPreview: "Derni\u00e8re pr\u00e9version", latestPublic: "Derni\u00e8re version publique",
      noDigest: "Consultez SHA256SUMS.txt", bytes: "octets",
      missing: "Fichier absent de cette publication.", unavailable: "T\u00e9l\u00e9chargement indisponible.",
      previewLead: "Pr\u00e9version TAG publi\u00e9e. Consultez les notes et v\u00e9rifiez SHA256SUMS.txt avant l'installation.",
      publicLead: "Version TAG publi\u00e9e. Consultez les notes et v\u00e9rifiez SHA256SUMS.txt avant l'installation.",
    },
    en: {
      date: "Published on", notes: "Release notes",
      noRelease: "Downloads are being prepared. No public package is currently available.",
      loadError: "Release information could not be loaded. Download links remain disabled.",
      preview: "Preview published", public: "Version published",
      latestPreview: "Latest preview", latestPublic: "Latest public version",
      noDigest: "See SHA256SUMS.txt", bytes: "bytes",
      missing: "File is not included in this release.", unavailable: "Download unavailable.",
      previewLead: "Preview TAG published. Read the notes and verify SHA256SUMS.txt before installation.",
      publicLead: "Version TAG published. Read the notes and verify SHA256SUMS.txt before installation.",
    },
    es: {
      date: "Publicada el", notes: "Notas de versi\u00f3n",
      noRelease: "Las descargas est\u00e1n en preparaci\u00f3n. No hay ning\u00fan paquete p\u00fablico disponible.",
      loadError: "No se pudo cargar la informaci\u00f3n de la versi\u00f3n. Las descargas permanecen desactivadas.",
      preview: "Versi\u00f3n preliminar publicada", public: "Versi\u00f3n publicada",
      latestPreview: "\u00daltima versi\u00f3n preliminar", latestPublic: "\u00daltima versi\u00f3n p\u00fablica",
      noDigest: "Consulta SHA256SUMS.txt", bytes: "bytes",
      missing: "El archivo no est\u00e1 incluido en esta publicaci\u00f3n.", unavailable: "Descarga no disponible.",
      previewLead: "Versi\u00f3n preliminar TAG publicada. Lee las notas y verifica SHA256SUMS.txt antes de instalar.",
      publicLead: "Versi\u00f3n TAG publicada. Lee las notas y verifica SHA256SUMS.txt antes de instalar.",
    },
    ar: {
      date: "\u0646\u064f\u0634\u0631\u062a \u0641\u064a", notes: "\u0645\u0644\u0627\u062d\u0638\u0627\u062a \u0627\u0644\u0625\u0635\u062f\u0627\u0631",
      noRelease: "\u0627\u0644\u062a\u0646\u0632\u064a\u0644\u0627\u062a \u0642\u064a\u062f \u0627\u0644\u062a\u062d\u0636\u064a\u0631. \u0644\u0627 \u062a\u062a\u0648\u0641\u0631 \u062d\u0632\u0645\u0629 \u0639\u0627\u0645\u0629 \u062d\u0627\u0644\u064a\u0627\u064b.",
      loadError: "\u062a\u0639\u0630\u0631 \u062a\u062d\u0645\u064a\u0644 \u0645\u0639\u0644\u0648\u0645\u0627\u062a \u0627\u0644\u0625\u0635\u062f\u0627\u0631. \u062a\u0645 \u062a\u0639\u0637\u064a\u0644 \u0631\u0648\u0627\u0628\u0637 \u0627\u0644\u062a\u0646\u0632\u064a\u0644.",
      preview: "\u0646\u0633\u062e\u0629 \u0645\u0639\u0627\u064a\u0646\u0629 \u0645\u0646\u0634\u0648\u0631\u0629", public: "\u0646\u0633\u062e\u0629 \u0645\u0646\u0634\u0648\u0631\u0629",
      latestPreview: "\u0623\u062d\u062f\u062b \u0645\u0639\u0627\u064a\u0646\u0629", latestPublic: "\u0623\u062d\u062f\u062b \u0646\u0633\u062e\u0629 \u0639\u0627\u0645\u0629",
      noDigest: "SHA256SUMS.txt", bytes: "\u0628\u0627\u064a\u062a",
      missing: "\u0627\u0644\u0645\u0644\u0641 \u063a\u064a\u0631 \u0645\u062a\u0648\u0641\u0631 \u0641\u064a \u0647\u0630\u0627 \u0627\u0644\u0625\u0635\u062f\u0627\u0631.",
      unavailable: "\u0627\u0644\u062a\u0646\u0632\u064a\u0644 \u063a\u064a\u0631 \u0645\u062a\u0627\u062d.",
      previewLead: "\u0646\u0633\u062e\u0629 \u0645\u0639\u0627\u064a\u0646\u0629 TAG \u0645\u0646\u0634\u0648\u0631\u0629. \u0631\u0627\u062c\u0639 \u0627\u0644\u0645\u0644\u0627\u062d\u0638\u0627\u062a \u0648\u062a\u062d\u0642\u0642 \u0645\u0646 SHA256SUMS.txt \u0642\u0628\u0644 \u0627\u0644\u062a\u062b\u0628\u064a\u062a.",
      publicLead: "\u0627\u0644\u0646\u0633\u062e\u0629 TAG \u0645\u0646\u0634\u0648\u0631\u0629. \u0631\u0627\u062c\u0639 \u0627\u0644\u0645\u0644\u0627\u062d\u0638\u0627\u062a \u0648\u062a\u062d\u0642\u0642 \u0645\u0646 SHA256SUMS.txt \u0642\u0628\u0644 \u0627\u0644\u062a\u062b\u0628\u064a\u062a.",
    }
  };
  const copy = messages[language] || messages.fr;
  const main = document.querySelector("main");
  if (!main) return;

  const downloadSelector = 'a[href*="/CyberShield-Distribution/releases/download/"]';

  function setUnavailable(message) {
    for (const link of main.querySelectorAll(downloadSelector)) {
      link.removeAttribute("href");
      link.setAttribute("aria-disabled", "true");
      link.textContent = copy.unavailable;
    }
    const section = main.querySelector(".preview-downloads");
    if (section) section.hidden = true;
    const aside = main.querySelector("aside.download-empty");
    if (aside) {
      aside.setAttribute("role", "status");
      aside.setAttribute("aria-live", "polite");
      const strong = aside.querySelector("strong");
      if (strong) strong.textContent = message;
    }
    const currentRelease = main.querySelector(".cs-current-release");
    if (currentRelease) currentRelease.textContent = message;
  }

  function addNotes(container, body) {
    if (!body || !body.trim()) return;
    let details = document.getElementById("cs-release-notes");
    if (!details) {
      details = document.createElement("details");
      details.id = "cs-release-notes";
      details.className = "faq-item";
      const summary = document.createElement("summary");
      summary.textContent = copy.notes;
      const paragraph = document.createElement("p");
      paragraph.className = "release-notes-text";
      paragraph.style.whiteSpace = "pre-wrap";
      details.append(summary, paragraph);
      container.appendChild(details);
    }
    details.querySelector(".release-notes-text").textContent = body;
  }

  function formatDate(value) {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return "";
    const locale = {fr:"fr-FR", en:"en-GB", es:"es-ES", ar:"ar-DZ"}[language] || "fr-FR";
    return new Intl.DateTimeFormat(locale, {dateStyle:"long", timeZone:"UTC"}).format(date);
  }

  function updateVersionText(release) {
    const versionPattern = /v?\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?/g;
    for (const node of main.querySelectorAll("h1, h2, h3, p, strong, span")) {
      if (node.closest("a") || node.closest("script")) continue;
      node.textContent = node.textContent.replace(versionPattern, release.tag_name);
    }
    const heading = main.querySelector(".page-hero h1");
    if (heading) {
      const isLatest = location.pathname.toLowerCase().endsWith("latest.html");
      heading.textContent = isLatest
        ? (release.prerelease ? copy.latestPreview : copy.latestPublic)
        : (release.prerelease ? copy.preview : copy.public);
    }
    const lead = main.querySelector(".page-hero .lead");
    if (lead) lead.textContent = (release.prerelease ? copy.previewLead : copy.publicLead).replace("TAG", release.tag_name);
    const currentRelease = main.querySelector(".cs-current-release");
    if (currentRelease) currentRelease.textContent = copy.releaseSummary.replace("TAG", release.tag_name);
  }

  function updateDownloads(release) {
    const section = main.querySelector(".preview-downloads");
    if (section) section.hidden = false;
    const assets = new Map((release.assets || []).map(asset => [asset.name.toLowerCase(), asset]));
    for (const link of main.querySelectorAll(downloadSelector)) {
      const filename = decodeURIComponent(new URL(link.href).pathname.split("/").pop()).toLowerCase();
      const asset = assets.get(filename);
      const card = link.closest(".download-card");
      if (!asset) {
        link.removeAttribute("href");
        link.setAttribute("aria-disabled", "true");
        if (card) card.dataset.releaseUnavailable = "true";
        link.textContent = copy.missing;
        continue;
      }
      let assetUrl;
      try { assetUrl = new URL(asset.browser_download_url); } catch { assetUrl = null; }
      const expectedPath = "/" + owner + "/" + repository + "/releases/download/";
      if (!assetUrl || assetUrl.protocol !== "https:" || assetUrl.hostname !== "github.com" || !assetUrl.pathname.startsWith(expectedPath)) {
        link.removeAttribute("href");
        link.setAttribute("aria-disabled", "true");
        link.textContent = copy.missing;
        continue;
      }
      link.href = assetUrl.href;
      link.removeAttribute("aria-disabled");
      if (card) {
        delete card.dataset.releaseUnavailable;
        const version = card.querySelector(".arch");
        if (version) version.textContent = release.tag_name;
        const size = card.querySelector(".hash b");
        if (size) size.textContent = asset.size + " " + copy.bytes;
        const digest = card.querySelector(".hash code");
        if (digest) {
          const value = typeof asset.digest === "string" && /^sha256:[0-9a-f]{64}$/i.test(asset.digest)
            ? asset.digest.slice(7).toLowerCase()
            : "";
          digest.textContent = value || copy.noDigest;
        }
      }
    }
    const aside = main.querySelector("aside.download-empty");
    if (aside) {
      const strong = aside.querySelector("strong");
      if (strong) strong.textContent = (release.prerelease ? copy.preview : copy.public) + ": " + release.tag_name;
      aside.setAttribute("role", "status");
      aside.setAttribute("aria-live", "polite");
      const releaseLink = aside.querySelector("a");
      if (releaseLink) releaseLink.href = "https://github.com/" + owner + "/" + repository + "/releases";
    }
  }

  async function load() {
    try {
      const response = await fetch(apiUrl, {headers:{Accept:"application/vnd.github+json"}, cache:"no-store"});
      if (!response.ok) {
        if (response.status === 404) {
          setUnavailable(copy.noRelease);
          return;
        }
        throw new Error("release API " + response.status);
      }
      const releases = await response.json();
      if (!Array.isArray(releases)) throw new Error("release API schema");
      const release = releases
        .filter(item => !item.draft && item.published_at && /^v?\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(item.tag_name || ""))
        .sort((a,b) => Date.parse(b.published_at) - Date.parse(a.published_at))[0];
      if (!release) {
        setUnavailable(copy.noRelease);
        return;
      }
      updateVersionText(release);
      updateDownloads(release);
      const date = formatDate(release.published_at);
      const container = main.querySelector(".page-content") || main;
      let dateNode = document.getElementById("cs-release-date");
      if (!dateNode) {
        dateNode = document.createElement("p");
        dateNode.id = "cs-release-date";
        dateNode.className = "section-lead";
        dateNode.setAttribute("role", "status");
        dateNode.setAttribute("aria-live", "polite");
        container.appendChild(dateNode);
      }
      dateNode.textContent = copy.date + " " + date;
      addNotes(container, release.body || "");
    } catch (error) {
      setUnavailable(copy.loadError);
    }
  }

  load();
})();