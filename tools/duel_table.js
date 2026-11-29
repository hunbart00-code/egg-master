const fs=require('fs'),vm=require('vm');const ctx={console,Math,Object,JSON,Array,String,Number,Date};ctx.window=ctx;vm.createContext(ctx);
vm.runInContext(fs.readFileSync('/home/claude/egg/src/config.js','utf8')+';this.PETS=PETS;this.PET_BY=PET_BY;',ctx);
let src=fs.readFileSync('/home/claude/egg/src/content.js','utf8');
const a=src.indexOf('const ELEMENTS'), b=src.indexOf('/* ---------------- 날짜');
vm.runInContext('(function(){'+src.slice(a,b)+';this.DS={duelStats,duelDmg,duelFastMs,elMult};}).call(this)',ctx);
const D=ctx.DS, P=ctx.PETS;
for (const t of ['e1','e3','e5']) { const all=P.map(p=>D.duelStats(p.id,t,'')); for (const k of ['hp','atk','def','spd','sum']) { const v=all.map(x=>x[k]); console.log(t,k,Math.min(...v),Math.max(...v)); } }
// 평균 '몇 대' 표: 행 공격자, 열 방어자 (같은 월드5, 단계별 등급)
const g=['common','rare','epic','legendary','mythic'];
const pick=gr=>P.find(p=>p.grade===gr&&p.world===5).id;
for (const ta of ['e1','e3']) for (const td of ['e1','e3']) { let row=[]; for (const ga of g) { const A=D.duelStats(pick(ga),ta,''); const r=g.map(gd=>{const T=D.duelStats(pick(gd),td,''); return Math.ceil(T.hp/D.duelDmg({...A,el:'x'},{...T,el:'y'},0,0).dmg);}); row.push(ga[0]+':'+r.join(',')); } console.log(ta+'→'+td, row.join('  ')); }
console.log('--- 평균(모든 종) 몇 대에 쓰러뜨리나 ---');
const byG = gr => P.filter(p => p.grade === gr && p.world >= 1);
for (const [ta, td] of [['e1','e1'],['e3','e1'],['e1','e3'],['e3','e3'],['e5','e1']]) {
  const rows = g.map(ga => ga[0] + ':' + g.map(gd => { let t = 0, n = 0; for (const a of byG(ga)) for (const d of byG(gd)) { const A = D.duelStats(a.id, ta, ''), T = D.duelStats(d.id, td, ''); t += Math.ceil(T.hp / D.duelDmg({ ...A, el: 'x' }, { ...T, el: 'y' }, 0, 0).dmg); n++; } return (t / n).toFixed(1); }).join(','));
  console.log(ta + '→' + td, rows.join('  '));
}
