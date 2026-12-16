"""First-person aiming, weapon techniques and arena combat in a fresh browser."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM"),
        args=['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
    page = browser.new_page(viewport={"width": 844, "height": 390}, is_mobile=True, has_touch=True)
    page.on("pageerror", lambda ex: errors.append(str(ex)))
    page.goto((root / 'index.html').as_uri())
    js = page.evaluate
    page.set_default_timeout(25000)
    page.add_script_tag(path=str(root / "tests" / "sparring.js"))
    results = js("()=>{const report=[];runDuelChecks(s=>report.push(s));return report}")
    for result in results:
        print(result, flush=True)
    assert not errors, errors[:4]
    browser.close()
