"""Encode unmodified browser-rendered reference frames for offline playback."""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent.parent
source = root / "artifacts" / "tega-leg-motion-frames"
target = root / "art" / "motion-references"
target.mkdir(parents=True, exist_ok=True)
frames = [Image.open(source / f"frame-{i:02}.png").convert("RGB") for i in range(8)]
palette = frames[0].quantize(colors=256)
encoded = [frame.quantize(palette=palette) for frame in frames]
output = target / "tega-leg-walk-eight-directions.gif"
encoded[0].save(output, save_all=True, append_images=encoded[1:], duration=90, loop=0, disposal=2)
frames[0].save(target / "tega-leg-walk-eight-directions.png")
with Image.open(output) as result:
    assert result.n_frames == 8
    assert sum(result.seek(i) is None and result.info["duration"] for i in range(result.n_frames)) == 720
print(f"PASS offline animation: 8 frames / 720 ms / {output.stat().st_size} bytes / {output}")

