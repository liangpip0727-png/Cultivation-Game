from playwright.sync_api import sync_playwright
from pathlib import Path
from os import getenv
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=getenv('CHROMIUM'))
    page=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    page.set_default_timeout(3500)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto((Path(__file__).resolve().parents[1]/'index.html').as_uri())
    js=page.evaluate
    def tap(action):
        page.locator('button[data-action="'+action+'"]').first.tap()
        assert not errors,errors
    js("start('common');die()")
    tap('revive()')
    assert js('lineage.points===0&&p.hp>0')
    js("p.rivals.people[0].relation='弟子';p.journey.stamps=['sect','town','valley'];die()")
    tap('settle()')
    js('settle()')
    assert js('lineage.count===1&&lineage.points===2&&!readLife()')
    tap('invest(0)')
    page.reload()
    assert js('lineage.points===1&&lineage.level[0]===1')
    tap('newGameRequest()')
    tap('selectFate(0)')
    tap("start('common')")
    assert js("p.trait===lineage.choices[0]&&p.hp===maxhp()&&p.hp>=105&&p.rivals.people[0].bond>=30")
    js("mainMenu()")
    page.reload()
    tap('loadLife()')
    assert js("lineage.count===1&&p.trait===lineage.choices[0]")
    js("for(let i=1;i<=9;i++){p.realm=i;draw()}save();victoryMenu()")
    tap('settle()')
    assert js('lineage.count===2&&lineage.points===21')
    assert not errors,errors
    print('Rewind, one-time payout, upgrades, reload, trait, disciple, realm effects and victory passed')
    b.close()
