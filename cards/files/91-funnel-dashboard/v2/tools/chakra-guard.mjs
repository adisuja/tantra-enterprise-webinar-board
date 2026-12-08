// Fails if lotus.js drifts from the chakra central rule.
import fs from 'node:fs';
const src = fs.readFileSync(process.argv[2], 'utf8');
const RULE = [['mul',4,'LAM',396,'C / Sa','Earth','Smell','yellow square'],['sva',6,'VAM',417,'D / Re','Water','Taste','white crescent'],['man',10,'RAM',528,'E / Ga','Fire','Sight','fiery red triangle'],['ana',12,'YAM',639,'F / Ma','Air','Touch','smoky grey star'],['vis',16,'HAM',741,'G / Pa','Ether','Sound','white circle']];
let bad = 0;
for (const [k,p,b,hz,n,el,se,y] of RULE) {
  const line = src.split('\n').find(l => l.includes(`key:'${k}'`)) || '';
  const ok = line.includes(`petals:${p},`) && line.includes(`bija:'${b}'`) && line.includes(`hz:${hz}`) && line.includes(`note:'${n}'`) && line.includes(`element:'${el}'`) && line.includes(`sense:'${se}'`) && line.includes(`yantra:'${y}'`);
  if (!ok) { bad++; console.log('MISMATCH', k, line.slice(0, 160)); }
}
console.log(bad ? 'FAIL' : 'chakra table matches the central rule'); process.exit(bad ? 1 : 0);
