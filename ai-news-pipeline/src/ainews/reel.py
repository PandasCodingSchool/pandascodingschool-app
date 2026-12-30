"""Build 1080x1920 vertical reels from social slides or an embedded architecture clip."""

from __future__ import annotations

import json
import logging
import shutil
import subprocess
import tempfile
from dataclasses import dataclass
from pathlib import Path

from .config import ROOT, Settings

log = logging.getLogger("ainews.reel")

REEL_W = 1080
REEL_H = 1920


class ReelError(Exception):
    """Raised when reel inputs, ffprobe, or ffmpeg fail."""


@dataclass
class ClipInfo:
    path: Path
    width: int
    height: int
    duration: float
    has_audio: bool


def check_ffmpeg() -> tuple[str, str]:
    """Return (ffmpeg_path, ffprobe_path) or raise ReelError with install instructions."""
    ffmpeg = shutil.which("ffmpeg")
    ffprobe = shutil.which("ffprobe")
    if not ffmpeg or not ffprobe:
        raise ReelError(
            "ffmpeg/ffprobe not found. Install ffmpeg (e.g. `sudo dnf install -y ffmpeg` or `brew install ffmpeg`) and retry."
        )
    return ffmpeg, ffprobe


def pick_video_encoder(ffmpeg_bin: str = "ffmpeg") -> list[str]:
    """Pick libx264 if available, else libopenh264, else mpeg4."""
    try:
        out = subprocess.check_output([ffmpeg_bin, "-encoders"], text=True, stderr=subprocess.DEVNULL)
    except (OSError, subprocess.SubprocessError):
        out = ""
    if "libx264" in out:
        return ["-c:v", "libx264", "-preset", "veryfast", "-crf", "18"]
    if "libopenh264" in out:
        return ["-c:v", "libopenh264", "-b:v", "4M"]
    return ["-c:v", "mpeg4", "-q:v", "3"]


def probe_clip(path: Path, ffprobe_bin: str = "ffprobe") -> ClipInfo:
    """Validate a video clip with ffprobe and return its metadata."""
    if not path.is_file():
        raise ReelError(f"clip not found: {path}")
    try:
        raw = subprocess.check_output(
            [
                ffprobe_bin,
                "-v",
                "quiet",
                "-print_format",
                "json",
                "-show_streams",
                "-show_format",
                str(path),
            ],
            text=True,
        )
    except subprocess.SubprocessError as exc:
        raise ReelError(f"ffprobe failed on {path}: {exc}") from exc

    data = json.loads(raw or "{}")
    streams = data.get("streams") or []
    v_stream = next((s for s in streams if s.get("codec_type") == "video"), None)
    if not v_stream:
        raise ReelError(f"clip has no video stream: {path}")

    width = int(v_stream.get("width") or 0)
    height = int(v_stream.get("height") or 0)
    if width <= 0 or height <= 0:
        raise ReelError(f"clip has invalid dimensions ({width}x{height}): {path}")
    if width > height:
        raise ReelError(f"clip must be portrait (got {width}x{height}): {path}")
    if (width, height) != (REEL_W, REEL_H):
        log.warning("clip %s is %dx%d (not 1080x1920); scaling with padding", path.name, width, height)

    has_audio = any(s.get("codec_type") == "audio" for s in streams)
    dur_raw = v_stream.get("duration") or (data.get("format") or {}).get("duration") or 0
    duration = float(dur_raw)
    if duration <= 0:
        raise ReelError(f"clip has non-positive duration ({duration}s): {path}")

    return ClipInfo(path=path, width=width, height=height, duration=duration, has_audio=has_audio)


def _hex_for_ffmpeg(color: str) -> str:
    c = (color or "#131317").strip()
    return c if c.startswith("#") else "#131317"


def build_clip_filter_graph(
    info: ClipInfo,
    settings: Settings,
    *,
    has_logo: bool,
    tint_clip: bool = False,
) -> str:
    """Build the ffmpeg filter_complex string to brand, mask, scale, progress-bar, and fade a clip."""
    rcfg = settings.reel
    ccfg = rcfg.clip
    scfg = settings.social
    bg = _hex_for_ffmpeg(scfg.bg_from)
    accent = _hex_for_ffmpeg(scfg.accent)
    fade_d = rcfg.fade_duration
    fade_out_st = max(0.0, info.duration - fade_d)

    scaled_w = int(round(REEL_W * ccfg.scale))
    scaled_h = int(round(REEL_H * ccfg.scale))
    pad_x = (REEL_W - scaled_w) // 2
    pad_y = ccfg.offset_y

    # Mask top `mask_top` px in clip pixels before scaling
    clip_chain = [
        f"fps={rcfg.fps}",
        f"scale={REEL_W}:{REEL_H}:force_original_aspect_ratio=decrease",
        f"pad={REEL_W}:{REEL_H}:(ow-iw)/2:(oh-ih)/2:color={bg}",
        f"drawbox=x=0:y=0:w=iw:h={ccfg.mask_top}:color={bg}:t=fill",
    ]
    if tint_clip:
        clip_chain.append("eq=saturation=0.88:brightness=-0.02,colorbalance=bs=-0.04:gs=0.02")

    clip_chain.extend(
        [
            f"scale={scaled_w}:{scaled_h}",
            f"pad={REEL_W}:{REEL_H}:{pad_x}:{pad_y}:color={bg}",
        ]
    )

    parts = [f"[0:v]{','.join(clip_chain)}[base]"]
    cur = "[base]"

    # Optional logo overlay at top-left inside safe margins (height 72px)
    if has_logo:
        parts.append("[1:v]scale=-1:72[logo]")
        parts.append(f"{cur}[logo]overlay=x=64:y=42[with_logo]")
        cur = "[with_logo]"

    # Brand name text + 3px bottom progress bar + 0.25s fade-in/out
    brand = scfg.brand_name.replace(":", r"\:").replace("'", r"\'")
    prog_y = REEL_H - 120
    fade_filters = (
        f"drawtext=text='{brand}':x=152:y=62:fontsize=30:fontcolor=white,"
        f"drawbox=x=80:y={prog_y}:w='(iw-160)*min(1,t/{info.duration:.3f})':h=3:color={accent}:t=fill,"
        f"fade=t=in:st=0:d={fade_d:.3f}:color={bg},"
        f"fade=t=out:st={fade_out_st:.3f}:d={fade_d:.3f}:color={bg},"
        f"format=yuv420p"
    )
    parts.append(f"{cur}{fade_filters}[vout]")
    return ";".join(parts)


def build_clip_ffmpeg_cmd(
    info: ClipInfo,
    out_path: Path,
    settings: Settings,
    *,
    ffmpeg_bin: str = "ffmpeg",
    logo_path: Path | None = None,
    tint_clip: bool = False,
) -> list[str]:
    """Return the full ffmpeg command to process `info.path` into a normalised branded segment."""
    has_logo = bool(logo_path and logo_path.is_file())
    fc = build_clip_filter_graph(info, settings, has_logo=has_logo, tint_clip=tint_clip)
    cmd = [ffmpeg_bin, "-y", "-v", "error", "-i", str(info.path)]
    if has_logo and logo_path is not None:
        cmd.extend(["-i", str(logo_path)])
    if not info.has_audio:
        cmd.extend(["-f", "lavfi", "-t", f"{info.duration:.3f}", "-i", "anullsrc=r=48000:cl=stereo"])
        audio_map = "2:a" if has_logo else "1:a"
    else:
        audio_map = "0:a"

    cmd.extend(["-filter_complex", fc, "-map", "[vout]", "-map", audio_map])
    cmd.extend(pick_video_encoder(ffmpeg_bin))
    cmd.extend(["-c:a", "aac", "-b:a", "192k", "-shortest", str(out_path)])
    return cmd


def _make_still_segment(
    image_path: Path,
    duration: float,
    out_path: Path,
    settings: Settings,
    ffmpeg_bin: str,
) -> None:
    bg = _hex_for_ffmpeg(settings.social.bg_from)
    fade_d = settings.reel.fade_duration
    fade_out_st = max(0.0, duration - fade_d)
    vf = (
        f"scale={REEL_W}:{REEL_H}:force_original_aspect_ratio=decrease,"
        f"pad={REEL_W}:{REEL_H}:(ow-iw)/2:(oh-ih)/2:color={bg},"
        f"fps={settings.reel.fps},"
        f"fade=t=in:st=0:d={fade_d:.3f}:color={bg},"
        f"fade=t=out:st={fade_out_st:.3f}:d={fade_d:.3f}:color={bg},"
        f"format=yuv420p"
    )
    cmd = [
        ffmpeg_bin, "-y", "-v", "error",
        "-loop", "1", "-t", f"{duration:.3f}", "-i", str(image_path),
        "-f", "lavfi", "-t", f"{duration:.3f}", "-i", "anullsrc=r=48000:cl=stereo",
        "-vf", vf,
        *pick_video_encoder(ffmpeg_bin),
        "-c:a", "aac", "-b:a", "192k", "-shortest",
        str(out_path),
    ]
    subprocess.run(cmd, check=True)


def _concat_segments(segments: list[Path], out_path: Path, ffmpeg_bin: str, tmp_dir: Path) -> None:
    concat_file = tmp_dir / "concat.txt"
    concat_file.write_text(
        "\n".join(f"file '{seg.resolve()}'" for seg in segments) + "\n",
        encoding="utf-8",
    )
    out_path.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        ffmpeg_bin, "-y", "-v", "error",
        "-f", "concat", "-safe", "0", "-i", str(concat_file),
        "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
        str(out_path),
    ]
    subprocess.run(cmd, check=True)


def compute_total_duration(durations: list[float], max_warn: float = 45.0) -> tuple[float, bool]:
    total = round(sum(durations), 2)
    return total, total > max_warn


def _resolve_logo(settings: Settings) -> Path | None:
    raw = (settings.social.logo_path or "").strip()
    if not raw:
        return None
    p = Path(raw)
    full = p if p.is_absolute() else (ROOT / p)
    return full if full.is_file() else None


def run_reel(
    social_dir: Path,
    settings: Settings,
    *,
    clip_path: Path | None = None,
    out_path: Path | None = None,
    tint_clip: bool = False,
    keep_frames: bool = False,
) -> tuple[Path, float, bool]:
    """Build a reel from `social_dir` (Hook -> Clip -> Outro when `--clip` is given)."""
    ffmpeg_bin, ffprobe_bin = check_ffmpeg()
    if not social_dir.is_dir():
        raise ReelError(f"social folder not found: {social_dir}")

    slide1 = social_dir / "slide-1.png"
    if not slide1.is_file():
        raise ReelError(f"missing {slide1}; run `ainews social` first")

    target = out_path or (social_dir / "reel.mp4")
    tmp_ctx = tempfile.TemporaryDirectory(prefix="ainews_reel_")
    tmp_dir = Path(tmp_ctx.name)
    try:
        segments: list[Path] = []
        durations: list[float] = []

        hook_seg = tmp_dir / "hook.mp4"
        _make_still_segment(slide1, settings.reel.hook_duration, hook_seg, settings, ffmpeg_bin)
        segments.append(hook_seg)
        durations.append(settings.reel.hook_duration)

        if clip_path is not None:
            info = probe_clip(clip_path, ffprobe_bin)
            if tint_clip:
                log.info("Note: --tint-clip softens shadows only and does not recolour diagrams.")
            clip_seg = tmp_dir / "clip.mp4"
            cmd = build_clip_ffmpeg_cmd(
                info,
                clip_seg,
                settings,
                ffmpeg_bin=ffmpeg_bin,
                logo_path=_resolve_logo(settings),
                tint_clip=tint_clip,
            )
            subprocess.run(cmd, check=True)
            segments.append(clip_seg)
            durations.append(info.duration)
        else:
            for idx, dur in ((2, settings.reel.facts_duration), (3, settings.reel.takeaway_duration)):
                s_path = social_dir / f"slide-{idx}.png"
                if s_path.is_file():
                    seg = tmp_dir / f"slide_{idx}.mp4"
                    _make_still_segment(s_path, dur, seg, settings, ffmpeg_bin)
                    segments.append(seg)
                    durations.append(dur)

        # Outro from last available slide
        outro_src = next(
            (p for p in (social_dir / "slide-6.png", social_dir / "slide-3.png", slide1) if p.is_file()),
            slide1,
        )
        outro_seg = tmp_dir / "outro.mp4"
        _make_still_segment(outro_src, settings.reel.outro_duration, outro_seg, settings, ffmpeg_bin)
        segments.append(outro_seg)
        durations.append(settings.reel.outro_duration)

        _concat_segments(segments, target, ffmpeg_bin, tmp_dir)
        total, over = compute_total_duration(durations, settings.reel.max_duration_warn)
        return target, total, over
    finally:
        if keep_frames:
            kept_dir = target.parent / f"{target.stem}_frames"
            if kept_dir.exists():
                shutil.rmtree(kept_dir)
            shutil.copytree(tmp_dir, kept_dir)
        tmp_ctx.cleanup()


def run_reel_join(
    *,
    intro_path: Path | None,
    clip_path: Path,
    outro_path: Path | None,
    out_path: Path,
    settings: Settings,
    tint_clip: bool = False,
    keep_frames: bool = False,
) -> tuple[Path, float, bool]:
    """Join intro, branded architecture clip, and outro into `out_path`."""
    ffmpeg_bin, ffprobe_bin = check_ffmpeg()
    tmp_ctx = tempfile.TemporaryDirectory(prefix="ainews_join_")
    tmp_dir = Path(tmp_ctx.name)
    try:
        segments: list[Path] = []
        durations: list[float] = []

        if intro_path is not None:
            intro_info = probe_clip(intro_path, ffprobe_bin)
            segments.append(intro_path)
            durations.append(intro_info.duration)

        clip_info = probe_clip(clip_path, ffprobe_bin)
        clip_seg = tmp_dir / "clip.mp4"
        cmd = build_clip_ffmpeg_cmd(
            clip_info,
            clip_seg,
            settings,
            ffmpeg_bin=ffmpeg_bin,
            logo_path=_resolve_logo(settings),
            tint_clip=tint_clip,
        )
        subprocess.run(cmd, check=True)
        segments.append(clip_seg)
        durations.append(clip_info.duration)

        if outro_path is not None:
            outro_info = probe_clip(outro_path, ffprobe_bin)
            segments.append(outro_path)
            durations.append(outro_info.duration)

        _concat_segments(segments, out_path, ffmpeg_bin, tmp_dir)
        total, over = compute_total_duration(durations, settings.reel.max_duration_warn)
        return out_path, total, over
    finally:
        if keep_frames:
            kept_dir = out_path.parent / f"{out_path.stem}_frames"
            if kept_dir.exists():
                shutil.rmtree(kept_dir)
            shutil.copytree(tmp_dir, kept_dir)
        tmp_ctx.cleanup()
