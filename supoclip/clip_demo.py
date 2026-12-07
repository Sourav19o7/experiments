import asyncio
import shutil
import sys
from pathlib import Path

from src.config import get_config
from src.services.video_service import VideoService

OUT = Path("/demo")


async def progress(percent, message, status="processing"):
    print(f"{percent:3d}% {message}", flush=True)


async def main():
    config = get_config()
    uploads = Path(config.temp_dir) / "uploads"
    uploads.mkdir(parents=True, exist_ok=True)
    source = uploads / "dashboard-demo.mp4"
    for stale in uploads.glob("dashboard-demo*"):
        stale.unlink()
    shutil.copy(OUT / "input.mp4", source)

    print(f"transcription: {config.transcription_provider} ({config.whisper_model}), LLM: {config.llm}", flush=True)
    result = await VideoService.process_video_complete(
        url=f"upload://{source.name}", source_type="upload", progress_callback=progress
    )
    segments = result.get("segments_to_render") or []
    print(f"the model picked {len(segments)} segment(s)", flush=True)
    for s in segments:
        print(f"  {s.get('start_time')} - {s.get('end_time')}  {s.get('hook_title') or s.get('text', '')[:70]}")
    if not segments:
        sys.exit("no segments selected")

    clips = await VideoService.create_video_clips(Path(result["video_path"]), segments[:2])
    for clip in clips:
        target = OUT / "clips" / clip["filename"]
        target.parent.mkdir(exist_ok=True)
        shutil.copy(clip["path"], target)
        print(f"saved out/clips/{target.name} ({clip.get('duration', 0):.0f}s)")
    if not clips:
        sys.exit("no clips rendered")


asyncio.run(main())
