import { open, run } from './shot.mjs';
for (const [n, w, h, o] of [['m', 390, 780, { hasTouch: true, isMobile: true }], ['pane', 700, 620, {}]]) { const { b, p } = await open(w, h, o); await p.evaluate(() => __game.stop()); await run(p, 2); await p.waitForTimeout(400); await p.screenshot({ path: `/tmp/${n}1.png` }); await p.click('#new'); await p.waitForTimeout(500); await p.screenshot({ path: `/tmp/${n}2.png` }); await p.click('#pick-meat'); await run(p, 3); await p.waitForTimeout(400); await p.screenshot({ path: `/tmp/${n}3.png` }); await b.close(); }
process.exit();
