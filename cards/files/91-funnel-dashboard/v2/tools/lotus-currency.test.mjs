// The lotus shows the CRM's display currency for the funnel (funnel pick, then workspace pick, then signup country, then INR;
// PRD 13 Dec "currency by signup country"). Only when the CRM cannot answer does it fall back to the equation's currency.
//   node tools/lotus-currency.test.mjs
import { lotusModel } from '../worker/src/lotus.js';
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const stub = cur => async p => {
  if (p.startsWith('/api/settings/currency')) { if (cur === 'fail') throw new Error('HTTP 500'); return { code: cur, source: 'owner' }; }
  if (/\/control-panel$/.test(p)) return { revenue_equation: { currency: 'ILS' }, sections: [] };
  return {};
};
const a = await lotusModel(stub('GBP'), 'pf_test', true);
ok(a.currency === 'GBP', `CRM display currency wins over the equation's (${a.currency})`);
const b = await lotusModel(stub('fail'), 'pf_test', true);
ok(b.currency === 'ILS', `CRM down: falls back to the equation's currency (${b.currency})`);
const seen = []; await lotusModel(async p => { seen.push(p); return stub('USD')(p); }, 'pf_test', true);
ok(seen.some(p => p === '/api/settings/currency?funnel=pf_test'), 'asks the CRM for this funnel\'s currency');
console.log(fail ? `${fail} failed` : 'all passed'); process.exit(fail ? 1 : 0);
