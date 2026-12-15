"""SVG → PNG 렌더링 (헤드리스 크롬). 실행: python3 scripts/art/render.py"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).parent))
import characters  # noqa: E402

OUT = Path(__file__).resolve().parents[2] / "public" / "game" / "hd"
OUT.mkdir(parents=True, exist_ok=True)


def render(svg: str, path: Path):
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page()
        pg.set_content(f'<html><body style="margin:0;background:transparent">{svg}</body></html>')
        pg.locator("svg").first.screenshot(path=str(path), omit_background=True)
        b.close()


if __name__ == "__main__":
    targets = sys.argv[1:] or ["characters"]
    if "characters" in targets:
        render(characters.sheet_svg(2), OUT / "characters.png")
        print("characters.png")
    for name in targets:
        if name != "characters":
            import importlib
            mod = importlib.import_module(name)
            for fname, svg in mod.assets():
                render(svg, OUT / fname)
                print(fname)
