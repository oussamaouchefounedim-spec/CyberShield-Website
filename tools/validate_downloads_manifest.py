#!/usr/bin/env python3
"""Validate the public download manifest and optionally probe public assets."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from datetime import datetime
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlparse
from urllib.request import HTTPRedirectHandler, Request, build_opener

REPOSITORY = "oussamaouchefounedim-spec/CyberShield-Website"
VERSION = re.compile(r"\d+\.\d+\.\d+\Z")
TAG = re.compile(r"v\d+\.\d+\.\d+\Z")
SHA256 = re.compile(r"[a-fA-F0-9]{64}\Z")
KINDS = {
    "windows-msi": ("windows", "x64", "CyberShield-Setup-x64.msi"),
    "windows-zip": ("windows", "x64", "CyberShield-Windows-x64.zip"),
    "ubuntu-deb": ("ubuntu", "amd64", None),
}
PUBLIC_ASSET_HOSTS = {"github.com", "release-assets.githubusercontent.com", "objects.githubusercontent.com"}


def fail(message: str) -> None:
    raise ValueError(message)


def valid_date(value: object, field: str) -> None:
    if not isinstance(value, str):
        fail(f"{field} must be an ISO-8601 timestamp")
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        fail(f"{field} must be an ISO-8601 timestamp")
    if parsed.utcoffset() is None:
        fail(f"{field} must include a UTC offset")


def validate_manifest(path: Path, require_public_verification: bool = True) -> list[dict[str, object]]:
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        fail(f"cannot read manifest: {exc}")
    if not isinstance(data, dict) or data.get("schema_version") != 1:
        fail("schema_version must be 1")
    releases = data.get("releases")
    if not isinstance(releases, list) or len(releases) > 20:
        fail("releases must be a list with at most 20 entries")
    if data.get("status") != ("available" if releases else "unavailable"):
        fail("top-level status must match whether releases are present")
    valid_date(data.get("generated_at"), "generated_at")

    for release in releases:
        if not isinstance(release, dict):
            fail("each release must be an object")
        version, tag = release.get("version"), release.get("tag")
        if not isinstance(version, str) or not VERSION.fullmatch(version):
            fail("release version must be stable MAJOR.MINOR.PATCH")
        if not isinstance(tag, str) or not TAG.fullmatch(tag) or tag != f"v{version}":
            fail(f"release tag must be v{version}")
        if release.get("status") != "available" or release.get("channel") != "stable":
            fail(f"{tag}: only explicitly available stable releases may be listed")
        valid_date(release.get("published_at"), f"{tag}.published_at")
        verified_at = release.get("public_access_verified_at")
        if verified_at is not None:
            valid_date(verified_at, f"{tag}.public_access_verified_at")
        elif require_public_verification:
            fail(f"{tag}.public_access_verified_at is required before the site can enable its buttons")
        notes = release.get("notes")
        if not isinstance(notes, str) or len(notes) > 6000:
            fail(f"{tag}.notes must be plain text of at most 6000 characters")
        artifacts = release.get("artifacts")
        if not isinstance(artifacts, list) or not 1 <= len(artifacts) <= 3:
            fail(f"{tag}.artifacts must contain 1 to 3 files")
        seen: set[str] = set()
        for artifact in artifacts:
            if not isinstance(artifact, dict):
                fail(f"{tag}: each artifact must be an object")
            kind = artifact.get("kind")
            if kind not in KINDS or kind in seen:
                fail(f"{tag}: unknown or duplicate artifact kind {kind!r}")
            seen.add(kind)
            platform, architecture, expected_name = KINDS[kind]
            filename = artifact.get("filename")
            if artifact.get("platform") != platform or artifact.get("architecture") != architecture:
                fail(f"{tag}/{kind}: platform and architecture do not match the supported target")
            if not isinstance(filename, str) or "/" in filename or "\\" in filename:
                fail(f"{tag}/{kind}: unsafe filename")
            if expected_name and filename != expected_name:
                fail(f"{tag}/{kind}: filename must be {expected_name}")
            if kind == "ubuntu-deb" and not re.fullmatch(r"cybershield_\d+\.\d+\.\d+_amd64\.deb", filename):
                fail(f"{tag}/{kind}: unexpected DEB filename")
            size = artifact.get("size_bytes")
            if not isinstance(size, int) or isinstance(size, bool) or size <= 0:
                fail(f"{tag}/{kind}: size_bytes must be a positive integer")
            digest = artifact.get("sha256")
            if not isinstance(digest, str) or not SHA256.fullmatch(digest):
                fail(f"{tag}/{kind}: invalid SHA-256")
            url = artifact.get("url")
            expected_url = f"https://github.com/{REPOSITORY}/releases/download/{tag}/{filename}"
            if url != expected_url:
                fail(f"{tag}/{kind}: URL must be the exact public website-repository release asset URL")
    return releases


def check_url(artifact: dict[str, object]) -> None:
    class SafePublicAssetRedirects(HTTPRedirectHandler):
        def redirect_request(self, request, response, code, message, headers, new_url):
            target = urlparse(new_url)
            if target.scheme != "https" or (target.hostname or "").lower() not in PUBLIC_ASSET_HOSTS:
                fail("GitHub redirected the asset check to a host outside the public GitHub asset allowlist")
            return super().redirect_request(request, response, code, message, headers, new_url)

    opener = build_opener(SafePublicAssetRedirects())
    url = str(artifact["url"])
    response = opener.open(Request(url, method="HEAD", headers={"User-Agent": "CyberShield-download-check/1"}), timeout=20)
    with response:
        host = (response.url or "").split("/", 3)[2].split(":", 1)[0].lower()
        if response.status != 200 or host not in PUBLIC_ASSET_HOSTS:
            fail(f"public URL did not return HTTP 200 from an allowed GitHub asset host: {url}")
        content_length = response.headers.get("Content-Length")
        if content_length is None:
            fail(f"public URL did not return Content-Length; size could not be verified for {artifact['filename']}")
        if int(content_length) != artifact["size_bytes"]:
            fail(f"public Content-Length does not match manifest for {artifact['filename']}")


def check_local_artifact(artifact: dict[str, object], directory: Path) -> None:
    path = directory / str(artifact["filename"])
    if not path.is_file():
        fail(f"local artifact is missing: {path}")
    if path.stat().st_size != artifact["size_bytes"]:
        fail(f"local byte size does not match manifest: {path.name}")
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(block)
    if digest.hexdigest().lower() != str(artifact["sha256"]).lower():
        fail(f"local SHA-256 does not match manifest: {path.name}")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--manifest", type=Path, default=Path(__file__).resolve().parents[1] / "downloads.json")
    parser.add_argument("--check-urls", action="store_true", help="make anonymous HTTPS HEAD requests for listed public assets")
    parser.add_argument("--artifact-dir", type=Path, help="also check each listed file's local byte size and SHA-256")
    args = parser.parse_args()
    try:
        releases = validate_manifest(args.manifest, require_public_verification=not args.check_urls)
        artifacts = [artifact for release in releases for artifact in release["artifacts"]]
        if args.artifact_dir:
            for artifact in artifacts:
                check_local_artifact(artifact, args.artifact_dir)
        if args.check_urls:
            for artifact in artifacts:
                check_url(artifact)
        print(f"Manifest schema valid; {len(releases)} public stable release(s), {len(artifacts)} artifact(s).")
        if not artifacts:
            print("No package is currently advertised; no URL or package integrity claim was made.")
        elif not args.check_urls:
            print("Anonymous URL accessibility has not been checked by this invocation.")
        return 0
    except (ValueError, HTTPError, URLError, OSError) as exc:
        print(f"MANIFEST VALIDATION FAILED: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
