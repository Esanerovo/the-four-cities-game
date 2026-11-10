"""Encode unmodified browser-rendered reference frames for offline playback."""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent.parent
source = root / "artifacts" / "tega-run-motion-frames"
target = root / "art" / "motion-references"
target.mkdir(parents=True, exist_ok=True)
frames = [Image.open(source / f"frame-{i:02}.png").convert("RGB") for i in range(6)]
palette = frames[0].quantize(colors=256)
encoded = [frame.quantize(palette=palette) for frame in frames]
output = target / "tega-run-eight-directions.gif"
encoded[0].save(output, save_all=True, append_images=encoded[1:], duration=80, loop=0, disposal=2)
frames[0].save(target / "tega-run-eight-directions.png")
with Image.open(output) as result:
    assert result.n_frames == 6
    assert sum(result.seek(i) is None and result.info["duration"] for i in range(result.n_frames)) == 480
print(f"PASS offline animation: 6 frames / 480 ms / {output.stat().st_size} bytes / {output}")


