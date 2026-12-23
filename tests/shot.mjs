import { createRequire } from 'module'; const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path';
const root = process.env.GAME || process.env.HOME + '/cellgame', T = { js: 'text/javascript', css: 'text/css', html: 'text/html' };
let port; http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); r.end(d); }); }).listen(0, function () { port = this.address().port; });
export const open = async (w = 1280, h = 760, o = {}) => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: w, height: h }, ...o });
  await p.route(/googleapis|gstatic/, r => r.abort()); p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/ERR_FAILED|GPU stall|swiftshader/i.test(m.text())) console.log('[' + m.type() + ']', m.text().slice(0, 900)); }); p.on('pageerror', e => console.log('PAGEERR', e.stack));
  await p.goto(`http://localhost:${port}/`); await p.waitForFunction('window.__game', null, { timeout: 60000 }).catch(() => console.log('no __game')); return { b, p };
};
export const run = (p, secs, extra = '') => p.evaluate(([s, x]) => { const G = __game, f = new Function('G', x); for (let i = 0; i < s * 30; i++) { f(G); G.step(1 / 30, i === s * 30 - 1); } }, [secs, extra]);
