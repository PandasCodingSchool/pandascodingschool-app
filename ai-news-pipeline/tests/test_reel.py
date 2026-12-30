from __future__ import annotations

import json
import shutil
import subprocess
from pathlib import Path

import pytest

from ainews.reel import (
    ClipInfo,
    ReelError,
    build_clip_ffmpeg_cmd,
    build_clip_filter_graph,
    compute_total_duration,
    probe_clip,
    run_reel,
)


def test_filter_graph_contains_scale_pad_mask_logo_and_fades(settings, tmp_path):
    logo = tmp_path / "logo.png"
    logo.write_bytes(b"png")
    clip = tmp_path / "arch.mp4"
    clip.write_bytes(b"mp4")
    info = ClipInfo(path=clip, width=1080, height=1920, duration=28.0, has_audio=False)

    fg = build_clip_filter_graph(info, settings, has_logo=True, tint_clip=True)
    assert "scale=918:1632" in fg
    assert "pad=1080:1920:81:100" in fg
    assert "drawbox=x=0:y=0:w=iw:h=110" in fg
    assert "[1:v]scale=-1:72[logo]" in fg
    assert "overlay=x=64:y=42" in fg
    assert "fade=t=in:st=0:d=0.250" in fg
    assert "fade=t=out:st=27.750:d=0.250" in fg
    assert "eq=saturation=0.88" in fg

    cmd = build_clip_ffmpeg_cmd(info, tmp_path / "out.mp4", settings, logo_path=logo, tint_clip=True)
    assert "anullsrc=r=48000:cl=stereo" in cmd
    assert "-filter_complex" in cmd


def test_duration_maths_and_over_45s_warning():
    total, over = compute_total_duration([3.0, 28.0, 3.5], max_warn=45.0)
    assert total == 34.5 and not over

    total_long, over_long = compute_total_duration([3.0, 40.0, 3.5], max_warn=45.0)
    assert total_long == 46.5 and over_long


def test_probe_clip_validation_errors(tmp_path, monkeypatch):
    with pytest.raises(ReelError, match="clip not found"):
        probe_clip(tmp_path / "missing.mp4")

    dummy = tmp_path / "bad.mp4"
    dummy.write_bytes(b"not-a-video")

    monkeypatch.setattr(subprocess, "check_output", lambda *a, **kw: json.dumps({"streams": []}))
    with pytest.raises(ReelError, match="no video stream"):
        probe_clip(dummy)

    monkeypatch.setattr(
        subprocess,
        "check_output",
        lambda *a, **kw: json.dumps({"streams": [{"codec_type": "video", "width": 1920, "height": 1080, "duration": "2.0"}]}),
    )
    with pytest.raises(ReelError, match="portrait"):
        probe_clip(dummy)


def test_reel_integration_with_ffmpeg(settings, tmp_path):
    ffmpeg = shutil.which("ffmpeg")
    ffprobe = shutil.which("ffprobe")
    if not ffmpeg or not ffprobe:
        pytest.skip("ffmpeg/ffprobe not installed")

    # Create a 2-second 1080x1920 test clip
    clip = tmp_path / "arch_2s.mp4"
    subprocess.run(
        [
            ffmpeg, "-y", "-v", "error",
            "-f", "lavfi", "-i", "color=c=0x090D16:s=1080x1920:d=2.0:r=30",
            "-c:v", "mpeg4", "-q:v", "5",
            str(clip),
        ],
        check=True,
    )

    # Create minimal social folder with slide-1.png and slide-3.png
    social_dir = tmp_path / "topic"
    social_dir.mkdir()
    for name in ("slide-1.png", "slide-3.png"):
        subprocess.run(
            [ffmpeg, "-y", "-v", "error", "-f", "lavfi", "-i", "color=c=0x0a0a0a:s=1080x1920:d=0.1", "-vframes", "1", str(social_dir / name)],
            check=True,
        )

    settings.reel.hook_duration = 1.0
    settings.reel.outro_duration = 1.0
    out_mp4, total, over = run_reel(social_dir, settings, clip_path=clip)
    assert out_mp4.is_file()
    assert total > 2.0 and not over

    info = probe_clip(out_mp4, ffprobe)
    assert (info.width, info.height) == (1080, 1920)
    assert info.duration > 2.0
