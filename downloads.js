(function () {
  "use strict";

  const EXPECTED = Object.freeze({
    "windows-msi": { platform: "windows", architecture: "x64", filename: "CyberShield-Setup-x64.msi" },
    "windows-zip": { platform: "windows", architecture: "x64", filename: "CyberShield-Windows-x64.zip" },
    "ubuntu-deb": { platform: "ubuntu", architecture: "amd64", filenamePattern: /^cybershield_\d+\.\d+\.\d+_amd64\.deb$/ }
  });
  const RELEASE_PATH = /^\/oussamaouchefounedim-spec\/CyberShield-Website\/releases\/download\/(v\d+\.\d+\.\d+)\/([A-Za-z0-9._+-]+)$/;
  const VERSION = /^(\d+)\.(\d+)\.(\d+)$/;
  const SHA256 = /^[a-f0-9]{64}$/i;

  function isDate(value) {
    return typeof value === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) && Number.isFinite(Date.parse(value));
  }

  function validArtifact(artifact, release) {
    if (!artifact || typeof artifact !== "object" || !Object.hasOwn(EXPECTED, artifact.kind)) return false;
    const expected = EXPECTED[artifact.kind];
    if (artifact.platform !== expected.platform || artifact.architecture !== expected.architecture) return false;
    if (typeof artifact.filename !== "string" || artifact.filename.includes("/") || artifact.filename.includes("\\")) return false;
    if (expected.filename && artifact.filename !== expected.filename) return false;
    if (expected.filenamePattern && !expected.filenamePattern.test(artifact.filename)) return false;
    if (!Number.isSafeInteger(artifact.size_bytes) || artifact.size_bytes <= 0) return false;
    if (typeof artifact.sha256 !== "string" || !SHA256.test(artifact.sha256)) return false;
    if (typeof artifact.url !== "string") return false;

    let url;
    try { url = new URL(artifact.url); } catch { return false; }
    const path = RELEASE_PATH.exec(url.pathname);
    return url.protocol === "https:" && url.origin === "https://github.com" &&
      !url.username && !url.password && !url.search && !url.hash &&
      path && path[1] === release.tag && path[2] === artifact.filename &&
      release.tag === `v${release.version}`;
  }

  function validManifest(manifest) {
    if (!manifest || manifest.schema_version !== 1 || !Array.isArray(manifest.releases)) return false;
    if (manifest.status !== (manifest.releases.length ? "available" : "unavailable")) return false;
    if (manifest.releases.length > 20 || !isDate(manifest.generated_at)) return false;

    return manifest.releases.every((release) => {
      if (!release || release.status !== "available" || release.channel !== "stable" ||
          typeof release.version !== "string" || !VERSION.test(release.version) ||
          release.tag !== `v${release.version}` || !isDate(release.published_at) ||
          !isDate(release.public_access_verified_at) || typeof release.notes !== "string" ||
          release.notes.length > 6000 || !Array.isArray(release.artifacts) ||
          release.artifacts.length < 1 || release.artifacts.length > 3) return false;
      const kinds = new Set();
      return release.artifacts.every((artifact) => {
        if (!validArtifact(artifact, release) || kinds.has(artifact.kind)) return false;
        kinds.add(artifact.kind);
        return true;
      });
    });
  }

  function compareVersions(left, right) {
    const a = left.version.split(".").map(Number);
    const b = right.version.split(".").map(Number);
    for (let index = 0; index < 3; index += 1) {
      if (a[index] !== b[index]) return b[index] - a[index];
    }
    return 0;
  }

  function formatDate(value) {
    const locale = document.documentElement.lang || "en";
    return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(value));
  }

  function fillTemplate(template, values) {
    return template.replace(/%([A-Z_]+)%/g, (match, key) => Object.hasOwn(values, key) ? values[key] : match);
  }

  function render(release) {
    const available = new Map(release.artifacts.map((artifact) => [artifact.kind, artifact]));
    for (const option of document.querySelectorAll(".download-option[data-artifact-kind]")) {
      const artifact = available.get(option.dataset.artifactKind);
      if (!artifact) continue;

      const link = option.querySelector("[data-download-button]");
      if (!link) continue;
      link.href = artifact.url;
      link.download = artifact.filename;
      link.rel = "noopener noreferrer";
      link.referrerPolicy = "no-referrer";
      link.removeAttribute("aria-disabled");
      link.removeAttribute("tabindex");
      link.textContent = link.dataset.readyLabel;

      const status = option.querySelector("[data-package-status]");
      if (status) status.textContent = fillTemplate(status.dataset.fileTemplate, { FILE: artifact.filename });
      const heading = option.querySelector(".download-option-heading > span");
      if (heading) heading.textContent = release.version;
      const facts = option.querySelectorAll(".package-facts dd");
      const locale = document.documentElement.lang || "en";
      const formattedSize = new Intl.NumberFormat(locale).format(artifact.size_bytes);
      if (facts[0]) facts[0].textContent = fillTemplate(facts[0].dataset.sizeTemplate, { SIZE: formattedSize });
      if (facts[1]) facts[1].textContent = artifact.sha256.toLowerCase();
    }

    const info = document.querySelector(".download-card--info");
    if (!info) return;
    const status = info.querySelector("[data-release-status]");
    const date = formatDate(release.published_at);
    if (status) status.textContent = fillTemplate(status.dataset.readyTemplate, { VERSION: release.version, DATE: date });
    const values = info.querySelectorAll(".download-facts dd");
    if (values[0]) values[0].textContent = release.version;
    if (values[1]) values[1].textContent = fillTemplate(values[1].dataset.summaryTemplate, { COUNT: String(release.artifacts.length) });
    if (values[2]) values[2].textContent = values[2].dataset.summaryText;
    if (values[4]) values[4].textContent = values[4].dataset.summaryText;
    const notes = info.querySelector("[data-release-notes]");
    if (notes) {
      notes.textContent = release.notes;
      notes.parentElement.hidden = release.notes.trim().length === 0;
    }
  }

  async function start() {
    const script = document.currentScript;
    if (!script || !script.dataset.manifest) return;
    try {
      const response = await fetch(new URL(script.dataset.manifest, document.baseURI), {
        cache: "no-store",
        credentials: "omit",
        headers: { Accept: "application/json" }
      });
      if (!response.ok) return;
      const manifest = await response.json();
      if (!validManifest(manifest) || manifest.status !== "available") return;
      const release = [...manifest.releases].sort(compareVersions)[0];
      if (release) render(release);
    } catch {
      // Static unavailable labels remain in place when the public manifest cannot be read.
    }
  }

  start();
}());
