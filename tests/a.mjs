import { open, run } from './shot.mjs';
const { b, p } = await open(); await p.evaluate(() => __game.stop()); await run(p, 3); await p.screenshot({ path: '/tmp/1menu.png' });
await p.click('#new'); await p.waitForTimeout(500); await p.screenshot({ path: '/tmp/2pick.png' }); await p.click('#pick-meat'); await p.evaluate(() => __game.intro?.skip()); await run(p, 4, 'G.setPtr({x:900,y:300})'); await p.waitForTimeout(500); await p.screenshot({ path: '/tmp/3play.png' });
console.log(await p.evaluate(() => JSON.stringify({ n: __game.game.cells.map(c => c.key + ':' + c.ai.state), pel: __game.game.pellets.length, run: __game.game.run, calls: __game.world.renderer.info.memory }))); await b.close(); process.exit();
