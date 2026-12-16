#!/usr/bin/env python3
"""
FLX4 DJ Academy — Local Web & Media Import Server
Zero external dependencies required to run.
- Serves the DDJ-FLX4 web application from ./public
- Handles direct audio URL imports (.mp3, .wav, .m4a, .ogg, .flac) natively
- Handles YouTube / SoundCloud / etc. URL imports automatically if yt-dlp is installed
"""

import hashlib
import json
import mimetypes
import os
import re
import shutil
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
PUBLIC_DIR = BASE_DIR / "public"
CACHE_DIR = BASE_DIR / "cache"
CACHE_DIR.mkdir(exist_ok=True)

PORT = int(os.environ.get("PORT", "8765"))

AUDIO_EXTENSIONS = {".mp3", ".wav", ".m4a", ".ogg", ".flac", ".aac", ".webm", ".opus"}


def check_yt_dlp():
    """Return ('module', None), ('cli', path), or (None, None)."""
    try:
        import yt_dlp  # noqa: F401
        return ("module", None)
    except ImportError:
        pass
    cli = shutil.which("yt-dlp")
    if cli:
        return ("cli", cli)
    return (None, None)


def sanitize_filename(name: str) -> str:
    cleaned = re.sub(r"[^\w\s\-\.\(\)\[\]가-힣]", "", name).strip()
    return cleaned[:90] or "imported_track"


def is_direct_audio_url(url: str) -> bool:
    parsed = urllib.parse.urlparse(url)
    ext = Path(parsed.path).suffix.lower()
    return ext in AUDIO_EXTENSIONS


def download_direct_audio(url: str) -> dict:
    url_hash = hashlib.sha1(url.encode("utf-8")).hexdigest()[:12]
    parsed = urllib.parse.urlparse(url)
    raw_name = urllib.parse.unquote(Path(parsed.path).stem) or f"track_{url_hash}"
    ext = Path(parsed.path).suffix.lower() or ".mp3"
    if ext not in AUDIO_EXTENSIONS:
        ext = ".mp3"

    filename = f"{url_hash}_{sanitize_filename(raw_name)}{ext}"
    dest = CACHE_DIR / filename

    if not dest.exists():
        req = urllib.request.Request(
            url,
            headers={
                "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) FLX4-DJ-Academy/1.0"
            },
        )
        with urllib.request.urlopen(req, timeout=30) as resp:
            content_type = resp.headers.get("Content-Type", "")
            if not is_direct_audio_url(url) and "audio" not in content_type and "octet-stream" not in content_type:
                raise ValueError(
                    "이 링크는 직접 오디오 파일이 아닙니다. 유튜브/사운드클라우드 링크를 가져오려면 yt-dlp를 설치해 주세요: pip3 install --user yt-dlp"
                )
            with open(dest, "wb") as f:
                shutil.copyfileobj(resp, f)

    return {
        "title": raw_name.replace("_", " ").replace("-", " ").strip(),
        "artist": parsed.netloc.replace("www.", ""),
        "audioUrl": f"/cache/{urllib.parse.quote(filename)}",
        "sourceUrl": url,
        "sourceType": "url-direct",
    }


def download_with_yt_dlp(url: str, mode: str, cli_path: str = None) -> dict:
    url_hash = hashlib.sha1(url.encode("utf-8")).hexdigest()[:12]
    out_template = str(CACHE_DIR / f"{url_hash}.%(ext)s")

    if mode == "module":
        import yt_dlp

        ydl_opts = {
            "format": "bestaudio[ext=m4a]/bestaudio[ext=webm]/bestaudio/best",
            "outtmpl": out_template,
            "noplaylist": True,
            "quiet": True,
            "no_warnings": True,
        }
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=True)
            title = info.get("title") or f"Imported {url_hash}"
            artist = info.get("uploader") or info.get("artist") or "Web Import"
            ext = info.get("ext") or "m4a"
            filepath = CACHE_DIR / f"{url_hash}.{ext}"
            if not filepath.exists():
                # Fallback scan
                matches = list(CACHE_DIR.glob(f"{url_hash}.*"))
                if not matches:
                    raise RuntimeError("오디오 파일 저장에 실패했습니다.")
                filepath = matches[0]
            return {
                "title": title,
                "artist": artist,
                "audioUrl": f"/cache/{urllib.parse.quote(filepath.name)}",
                "sourceUrl": url,
                "sourceType": "url-ytdlp",
            }
    else:
        cmd = [
            cli_path,
            "--no-playlist",
            "-f",
            "bestaudio[ext=m4a]/bestaudio[ext=webm]/bestaudio/best",
            "--print-json",
            "-o",
            out_template,
            url,
        ]
        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=120)
        if proc.returncode != 0:
            raise RuntimeError(proc.stderr.strip() or "yt-dlp 실행 중 오류가 발생했습니다.")
        info = json.loads(proc.stdout.strip().splitlines()[-1])
        title = info.get("title") or f"Imported {url_hash}"
        artist = info.get("uploader") or info.get("artist") or "Web Import"
        matches = list(CACHE_DIR.glob(f"{url_hash}.*"))
        if not matches:
            raise RuntimeError("다운로드된 오디오 파일을 찾을 수 없습니다.")
        filepath = matches[0]
        return {
            "title": title,
            "artist": artist,
            "audioUrl": f"/cache/{urllib.parse.quote(filepath.name)}",
            "sourceUrl": url,
            "sourceType": "url-ytdlp",
        }


class FLX4Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(PUBLIC_DIR), **kwargs)

    def log_message(self, format, *args):
        # Clean concise server logs
        sys.stderr.write(f"[FLX4] {self.address_string()} - {format % args}\n")

    def send_json(self, data: dict, status: int = 200):
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)

        if parsed.path == "/api/capabilities":
            mode, _ = check_yt_dlp()
            self.send_json(
                {
                    "ok": True,
                    "ytDlpAvailable": mode is not None,
                    "ytDlpMode": mode,
                    "ffmpegAvailable": shutil.which("ffmpeg") is not None,
                    "installCommand": "pip3 install --user yt-dlp",
                }
            )
            return

        if parsed.path.startswith("/cache/"):
            rel_name = urllib.parse.unquote(parsed.path[len("/cache/"):])
            # Prevent path traversal
            if "/" in rel_name or "\\" in rel_name or rel_name.startswith("."):
                self.send_error(403, "Forbidden")
                return
            file_path = CACHE_DIR / rel_name
            if not file_path.exists() or not file_path.is_file():
                self.send_error(404, "Not Found")
                return
            mime, _ = mimetypes.guess_type(str(file_path))
            data = file_path.read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", mime or "application/octet-stream")
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Accept-Ranges", "bytes")
            self.end_headers()
            self.wfile.write(data)
            return

        super().do_GET()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path != "/api/import-url":
            self.send_json({"ok": False, "error": "Unknown endpoint"}, status=404)
            return

        try:
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(length)
            payload = json.loads(raw.decode("utf-8"))
            url = (payload.get("url") or "").strip()
            if not url or not (url.startswith("http://") or url.startswith("https://")):
                self.send_json({"ok": False, "error": "올바른 http:// 또는 https:// 링크를 입력해 주세요."}, status=400)
                return

            if is_direct_audio_url(url):
                result = download_direct_audio(url)
                self.send_json({"ok": True, "track": result})
                return

            mode, cli = check_yt_dlp()
            if mode is not None:
                result = download_with_yt_dlp(url, mode, cli)
                self.send_json({"ok": True, "track": result})
                return

            # Try direct audio fallback in case URL redirects to audio
            try:
                result = download_direct_audio(url)
                self.send_json({"ok": True, "track": result})
                return
            except Exception:
                self.send_json(
                    {
                        "ok": False,
                        "needsYtDlp": True,
                        "error": "유튜브/사운드클라우드 링크를 가져오려면 터미널에서 'pip3 install --user yt-dlp'를 한 번 설치해 주세요. (.mp3/.wav 직접 링크나 로컬 파일 드래그 앤 드롭은 지금 바로 가능합니다!)",
                    },
                    status=400,
                )
        except urllib.error.URLError as e:
            self.send_json({"ok": False, "error": f"네트워크 오류: {e.reason}"}, status=502)
        except Exception as e:
            self.send_json({"ok": False, "error": str(e)}, status=500)


def main():
    if not PUBLIC_DIR.exists():
        PUBLIC_DIR.mkdir(parents=True, exist_ok=True)
    server = ThreadingHTTPServer(("127.0.0.1", PORT), FLX4Handler)
    print(f"🎧 FLX4 DJ Academy running at http://127.0.0.1:{PORT}")
    mode, _ = check_yt_dlp()
    print(f"   yt-dlp: {'enabled (' + mode + ')' if mode else 'not installed (direct audio URLs + local files ready)'}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down FLX4 DJ Academy...")
        server.server_close()


if __name__ == "__main__":
    main()
