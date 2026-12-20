"""PranRekha demo-video builder (run inside services/voice venv: it has edge-tts).

  npm run video:build -- audio      # voiceover + Hindi call lines → video/out/audio/*.wav, audio.json
  npm run video:record              # (node) drives the real apps, records webm + marks.json
  npm run video:build -- cards      # title cards → video/out/cards/*.png
  npm run video:build -- assemble   # → video/out/PranRekha_demo.mp4 (≤ 120 s)
  npm run video:build -- all        # audio + cards + assemble (record must have run)
"""

from __future__ import annotations

import asyncio
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "out"
SB = json.loads((ROOT / "storyboard.json").read_text(encoding="utf-8"))
CHROME = os.environ.get("CHROME", r"C:\Program Files\Google\Chrome\Application\chrome.exe")
FONT = "C\\:/Windows/Fonts/segoeui.ttf"
FONT_B = "C\\:/Windows/Fonts/segoeuib.ttf"
W, H, FPS = 1920, 1080, 30


def run(cmd: list[str]) -> None:
    r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode != 0:
        print(" ".join(cmd)[:600])
        print(r.stderr[-2500:])
        raise SystemExit(1)


def duration(p: Path) -> float:
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)], capture_output=True, text=True)
    return float(r.stdout.strip())


async def tts(text: str, voice: str, out: Path, rate: str = "+0%") -> None:
    mp3 = out.with_suffix(".mp3")
    await edge_tts.Communicate(text, voice, rate=rate).save(str(mp3))
    run(["ffmpeg", "-y", "-i", str(mp3), "-ar", "48000", "-ac", "2", str(out)])
    mp3.unlink()


async def build_audio() -> None:
    d = OUT / "audio"
    d.mkdir(parents=True, exist_ok=True)
    meta: dict = {"scenes": {}, "call": []}
    for s in SB["scenes"]:
        if s.get("vo"):
            p = d / f"vo_{s['id']}.wav"
            await tts(s["vo"], SB["voice"], p, SB.get("voice_rate", "+0%"))
            meta["scenes"][s["id"]] = duration(p)
            print(f"vo  {s['id']:<9} {meta['scenes'][s['id']]:.1f}s")
    for i, t in enumerate(SB["call"]):
        p = d / f"call_{i}.wav"
        await tts(t["text"], SB["call_voices"][t["who"]], p, "+5%")
        meta["call"].append({"who": t["who"], "dur": duration(p)})
        print(f"call {i} {t['who']:<6} {meta['call'][-1]['dur']:.1f}s")
    (OUT / "audio.json").write_text(json.dumps(meta, indent=1))


def build_cards() -> None:
    d = OUT / "cards"
    d.mkdir(parents=True, exist_ok=True)
    url = (ROOT / "cards.html").as_uri()
    for s in SB["scenes"]:
        if s["kind"] != "card":
            continue
        png = d / f"{s['card']}.png"
        run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", f"--window-size={W},{H}", "--virtual-time-budget=6000", f"--screenshot={png}", f"{url}#{s['card']}"])
        print("card", png.name)


def textfile(name: str, text: str) -> str:
    p = OUT / "txt" / f"{name}.txt"
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(text, encoding="utf-8", newline="\n")
    return str(p).replace("\\", "/").replace(":", "\\:")


def caption_filter(name: str, text: str, y: str = "h-110") -> str:
    tf = textfile(name, text)
    return (
        f"drawbox=x=0:y=i{y}-22:w=iw:h=86:color=0x0B1220@0.82:t=fill,"
        f"drawtext=fontfile='{FONT_B}':textfile='{tf}':fontsize=36:fontcolor=white:x=60:y={y}"
    )


def assemble() -> None:
    audio = json.loads((OUT / "audio.json").read_text())
    marks = json.loads((OUT / "rec" / "marks.json").read_text())
    seg_dir = OUT / "seg"
    shutil.rmtree(seg_dir, ignore_errors=True)
    seg_dir.mkdir(parents=True)
    segs: list[Path] = []
    total = 0.0
    for idx, s in enumerate(SB["scenes"]):
        sid = s["id"]
        seg = seg_dir / f"{idx:02d}_{sid}.mp4"
        vo = OUT / "audio" / f"vo_{sid}.wav"
        vo_dur = audio["scenes"].get(sid, 0.0)

        if s["kind"] == "card":
            D = vo_dur + 0.6
            png = OUT / "cards" / f"{s['card']}.png"
            run([
                "ffmpeg", "-y", "-loop", "1", "-framerate", str(FPS), "-i", str(png), "-i", str(vo),
                "-filter_complex", f"[0:v]scale={W}:{H},zoompan=z='min(zoom+0.00035,1.04)':d=1:s={W}x{H}:fps={FPS},fade=t=in:st=0:d=0.35,fade=t=out:st={D - 0.35:.2f}:d=0.35[v];[1:a]adelay=300|300,apad[a]",
                "-map", "[v]", "-map", "[a]", "-t", f"{D:.2f}", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-r", str(FPS), "-c:a", "aac", "-ar", "48000", "-ac", "2", str(seg),
            ])
        else:
            src = s["source"]
            if src not in marks["sources"]:
                if s.get("optional"):
                    print(f"skip {sid} (no {src} recording)")
                    continue
                raise SystemExit(f"missing recording for {src}")
            info = marks["sources"][src]
            t_from = marks["marks"][s["from"]]
            if "to" in s:
                natural = marks["marks"][s["to"]] - t_from + s.get("pad_after", 0)
            else:
                natural = s["dur"]
            if s.get("audio") == "call":
                call_total = sum(c["dur"] for c in audio["call"]) + 0.4 * len(audio["call"])
                D = max(natural, call_total)
            else:
                D = max(natural, vo_dur + 0.7)
            offset = max(0.0, t_from - info["start"] - 0.3)
            if s.get("audio") == "call":
                # one audio track: call lines placed at their recorded marks, + English subtitles
                inputs: list[str] = []
                parts: list[str] = []
                subs: list[str] = []
                for i, c in enumerate(audio["call"]):
                    at = marks["marks"].get(f"turn_{i}", t_from) - t_from + 0.3
                    inputs += ["-i", str(OUT / "audio" / f"call_{i}.wav")]
                    ms = int(at * 1000)
                    parts.append(f"[{i + 1}:a]adelay={ms}|{ms}[c{i}]")
                    en = SB["call"][i]["en"]
                    who = "Voice agent" if c["who"] == "agent" else "Caller"
                    tf = textfile(f"sub_{i}", f"{who}: {en}")
                    subs.append(
                        f"drawtext=fontfile='{FONT}':textfile='{tf}':fontsize=40:fontcolor=white:box=1:boxcolor=0x000000@0.65:boxborderw=18:x=(w-text_w)/2:y=h-230:enable='between(t,{at:.2f},{at + c['dur'] + 0.4:.2f})'"
                    )
                amix = "".join(f"[c{i}]" for i in range(len(audio["call"])))
                vf = f"[0:v]fps={FPS},scale={W}:{H},{caption_filter(sid, s['caption'])},{','.join(subs)},fade=t=in:st=0:d=0.25[v]"
                af = ";".join(parts) + f";{amix}amix=inputs={len(audio['call'])}:normalize=0,apad[a]"
                run(["ffmpeg", "-y", "-ss", f"{offset:.2f}", "-i", info["file"], *inputs, "-filter_complex", f"{vf};{af}", "-map", "[v]", "-map", "[a]", "-t", f"{D:.2f}",
                     "-c:v", "libx264", "-pix_fmt", "yuv420p", "-r", str(FPS), "-c:a", "aac", "-ar", "48000", "-ac", "2", str(seg)])
            else:
                if info.get("phone"):
                    # phone recording composited on the brand background with a side caption
                    bg = OUT / "cards" / "phone_bg.png"
                    tf_big = textfile(f"{sid}_side", s.get("side", s["caption"]))
                    vf = (
                        f"[1:v]scale={W}:{H}[bg];[0:v]fps={FPS},scale=-2:960,pad=iw+24:ih+24:12:12:color=0x1E293B[ph];"
                        f"[bg][ph]overlay=x=1180:y=(H-h)/2,drawtext=fontfile='{FONT_B}':textfile='{tf_big}':fontsize=62:line_spacing=22:fontcolor=white:x=150:y=(h-text_h)/2,fade=t=in:st=0:d=0.25[v]"
                    )
                    vin = ["-ss", f"{offset:.2f}", "-i", info["file"], "-loop", "1", "-i", str(bg)]
                    amap = "2:a"
                    ain = ["-i", str(vo)]
                else:
                    vf = f"[0:v]fps={FPS},scale={W}:{H},{caption_filter(sid, s['caption'])},fade=t=in:st=0:d=0.25[v]"
                    vin = ["-ss", f"{offset:.2f}", "-i", info["file"]]
                    amap = "1:a"
                    ain = ["-i", str(vo)]
                run(["ffmpeg", "-y", *vin, *ain, "-filter_complex", f"{vf};[{amap}]adelay=250|250,apad[a]", "-map", "[v]", "-map", "[a]", "-t", f"{D:.2f}",
                     "-c:v", "libx264", "-pix_fmt", "yuv420p", "-r", str(FPS), "-c:a", "aac", "-ar", "48000", "-ac", "2", str(seg)])
        segs.append(seg)
        total += duration(seg)
        print(f"seg {sid:<9} {duration(seg):5.1f}s  total {total:5.1f}s")

    lst = seg_dir / "list.txt"
    lst.write_text("".join(f"file '{p.as_posix()}'\n" for p in segs))
    out = OUT / "PranRekha_demo.mp4"
    run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(lst), "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "medium", "-crf", "20", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", str(out)])
    print(f"\n-> {out}  {duration(out):.1f}s")


def phone_bg() -> None:
    d = OUT / "cards"
    d.mkdir(parents=True, exist_ok=True)
    run(["ffmpeg", "-y", "-f", "lavfi", "-i", f"color=c=0x16213A:s={W}x{H}", "-vf", "vignette=PI/3.2", "-frames:v", "1", str(d / "phone_bg.png")])


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "all"
    OUT.mkdir(exist_ok=True)
    if cmd in ("audio", "all"):
        asyncio.run(build_audio())
    if cmd in ("cards", "all"):
        build_cards()
        phone_bg()
    if cmd in ("assemble", "all"):
        assemble()
