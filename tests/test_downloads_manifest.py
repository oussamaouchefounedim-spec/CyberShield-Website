import json
import tempfile
import unittest
from pathlib import Path

from tools.validate_downloads_manifest import check_local_artifact, validate_manifest


def manifest_with_release():
    filename = "CyberShield-Setup-x64.msi"
    return {
        "schema_version": 1,
        "status": "available",
        "generated_at": "2026-12-31T12:00:00Z",
        "releases": [
            {
                "version": "4.1.0",
                "tag": "v4.1.0",
                "channel": "stable",
                "status": "available",
                "published_at": "2026-12-31T12:00:00Z",
                "public_access_verified_at": "2026-12-31T12:05:00Z",
                "notes": "Maintenance release.",
                "artifacts": [
                    {
                        "kind": "windows-msi",
                        "platform": "windows",
                        "architecture": "x64",
                        "filename": filename,
                        "size_bytes": 4,
                        "sha256": "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08",
                        "url": f"https://github.com/oussamaouchefounedim-spec/CyberShield-Website/releases/download/v4.1.0/{filename}",
                    }
                ],
            }
        ],
    }


class DownloadManifestTests(unittest.TestCase):
    def write_manifest(self, data, directory):
        path = Path(directory) / "downloads.json"
        path.write_text(json.dumps(data), encoding="utf-8")
        return path

    def test_empty_manifest_is_valid_and_unavailable(self):
        path = Path(__file__).resolve().parents[1] / "downloads.json"
        self.assertEqual(validate_manifest(path), [])

    def test_stable_public_release_manifest_is_valid(self):
        with tempfile.TemporaryDirectory() as directory:
            path = self.write_manifest(manifest_with_release(), directory)
            releases = validate_manifest(path)
            self.assertEqual(releases[0]["version"], "4.1.0")
            self.assertEqual(releases[0]["artifacts"][0]["kind"], "windows-msi")

    def test_private_core_release_url_is_rejected(self):
        data = manifest_with_release()
        artifact = data["releases"][0]["artifacts"][0]
        artifact["url"] = "https://github.com/example/private-source/releases/download/v4.1.0/CyberShield-Setup-x64.msi"
        with tempfile.TemporaryDirectory() as directory:
            path = self.write_manifest(data, directory)
            with self.assertRaisesRegex(ValueError, "exact public website-repository"):
                validate_manifest(path)

    def test_release_without_anonymous_access_verification_is_rejected(self):
        data = manifest_with_release()
        data["releases"][0]["public_access_verified_at"] = None
        with tempfile.TemporaryDirectory() as directory:
            path = self.write_manifest(data, directory)
            with self.assertRaisesRegex(ValueError, "public_access_verified_at"):
                validate_manifest(path)

    def test_unverified_release_can_be_probed_before_adding_verification_time(self):
        data = manifest_with_release()
        data["releases"][0]["public_access_verified_at"] = None
        with tempfile.TemporaryDirectory() as directory:
            path = self.write_manifest(data, directory)
            self.assertEqual(len(validate_manifest(path, require_public_verification=False)), 1)

    def test_local_size_and_sha256_are_checked(self):
        artifact = manifest_with_release()["releases"][0]["artifacts"][0]
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / artifact["filename"]
            path.write_bytes(b"test")
            check_local_artifact(artifact, Path(directory))
            path.write_bytes(b"bad!")
            with self.assertRaisesRegex(ValueError, "SHA-256"):
                check_local_artifact(artifact, Path(directory))


if __name__ == "__main__":
    unittest.main()
