import {simulate} from './kbl-sim.mjs';

async function bet(gmTs){
const r=await fetch('https://www.betman.co.kr/buyPsblGame/gameInfoInq.do',{method:'POST',headers:{'Content-Type':'application/json','Accept':'*/*','User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'},body:JSON.stringify({gmId:'G101',gmTs,gameYear:'',_sbmInfo:{_sbmInfo:{debugMode:'false'}}}),signal:AbortSignal.timeout(15000)});
let d=await r.json(),{keys,datas}=d.compSchedules;return datas.map(row=>Object.fromEntries(keys.map((k,i)=>[k,row[i]])))}
async function kbl(fromDate,toDate){
let r=await fetch('https://api.kbl.or.kr/match/list?'+new URLSearchParams({fromDate,toDate,tcodeList:'all'}),{headers:{Channel:'WEB',TeamCode:'XX',lang:'ko','X-Requested-With':'XMLHttpRequest',Origin:'https://www.kbl.or.kr',Referer:'https://www.kbl.or.kr/'},signal:AbortSignal.timeout(15000)});return r.json()}
import assert from 'node:assert/strict';

import {execFileSync} from 'node:child_process';
const path='repos/dntprbs-maker/kbo-toto-auto/contents/kbl/games.json';
const gh=(args,input)=>JSON.parse(execFileSync('gh',['api',path,...args],{input,encoding:'utf8',maxBuffer:4000000}));
const initial=process.argv.includes('--initial');
const file=initial?null:gh(['-X','GET','-f','ref=main']);
const prev=file?JSON.parse(Buffer.from(file.content,'base64')):{games:[],round:260149};
const day=t=>new Date(t+32400000).toISOString().replace(/\D/g,'').slice(0,8);
const now=Date.now(),today=day(now),year=+today.slice(0,4),season=year-(+today.slice(4,6)<8?1:0);
const from=season+'0901',to=day(now+30*86400000);
async function retry(fn){
 for(let i=0;;i++)try{return await fn()}catch(e){if(i>=2)throw e;await new Promise(r=>setTimeout(r,1500))}
}
const raw=await retry(async()=>{const a=await kbl(from,to);assert(Array.isArray(a)&&a.length);return a});
const games=raw.filter(g=>g.seasonCategory==='R'&&g.seasonGrade===1).map(g=>{
 const {gmkey:id,gameDate:date,gameStart:time,tnameH:home,tnameA:away,tcodeH:h,tcodeA:a}=g;
 assert(id&&home&&away&&date>=from&&date<=to&&/^\d{4}$/.test(time));
 const score=g.isEnded===1?[g.scoreH,g.scoreA]:null;
 if(score)assert(score.every(Number.isInteger)&&score[0]!==score[1]);
 return {id,date,time,home,away,h,a,score,offers:[]}
});
assert.equal(new Set(games.map(g=>g.id)).size,games.length);

assert(games.length);
let latest=prev.round,checked=0;
const rounds=new Set([latest-1,latest,latest+1,latest+2]);
if(+today.slice(4,6)===1&&latest<year%100*10000+1)rounds.add(year%100*10000+1);
for(const round of rounds){
 let rows;
 try{rows=await bet(round);if(!rows.length)continue}catch{continue}
 latest=Math.max(latest,round);checked++;
 const unmatched=[]; for(const x of rows){
 if(x.itemCode!=='BK'||x.leagueName!=='KBL'||!['3','6','80'].includes(x.betId))continue;
 const kind={'3':'win','6':'spread','80':'total'}[x.betId];
 if(kind==='total'&&(x.winTxt!=='언더'||x.loseTxt!=='오버'))continue;
 const line=kind==='win'?0:+x.winHandi;
 if(!Number.isFinite(line)||(kind==='total'&&line<=0)||(kind==='spread'&&line!==-x.loseHandi))continue;
 const dt=new Date(+x.gameDate+32400000).toISOString().replace(/\D/g,'');
 const date=dt.slice(0,8),time=dt.slice(8,12);
 if(date<from||date>to)continue;
 const match=games.filter(g=>g.date===date&&g.time===time&&+g.h===+x.homeId&&+g.a===+x.awayId);
 if(match.length!==1){unmatched.push({round,date,time,home:x.homeName,away:x.awayName});continue}
 const odds=[+x.winAllot,+x.loseAllot];
 match[0].offers.push({kind,line,end:+x.endDate,round,seq:x.matchSeq,odds:odds.every(n=>Number.isFinite(n)&&n>1)&&x.gameReject==='0'&&x.buyReject==='0'?odds:null});
 }}

const old=new Map(prev.games.map(g=>[g.id,g]));
const rating=new Map(),power=id=>rating.get(id)||0;
const at=new Date().toISOString();
games.sort((x,y)=>(x.date+x.time).localeCompare(y.date+y.time));
for(const g of games){
 const o=old.get(g.id);
 const same=o&&o.h===g.h&&o.a===g.a&&o.date===g.date&&o.time===g.time;
 const prices={};
 for(const x of g.offers){
   if(!prices[x.kind]||prices[x.kind].round<=x.round)prices[x.kind]=x;
 }
 const odds=g.offers.filter(x=>x.kind==='win'&&x.odds).at(-1);
 g.lines=Object.fromEntries(Object.entries(prices).filter(([,x])=>x.odds));
 g.market=odds?{...odds,seen:same&&o.market?.round===odds.round&&String(o.market.odds)===String(odds.odds)?o.market.seen:at}:same?o.market:null;
 delete g.offers;
 const start=Date.parse(g.date.slice(0,4)+'-'+g.date.slice(4,6)+'-'+g.date.slice(6)+'T'+g.time.slice(0,2)+':'+g.time.slice(2)+':00+09:00');
 if(same&&o.score&&!g.score)g.score=o.score;
 // Online logistic regression on team indicators, fixed home advantage.
 const p=1/(1+Math.exp(power(g.a)-power(g.h)-0.14));
 if(same&&o.pick)g.pick=o.pick;
 if(g.score){
   const delta=.22*(Number(g.score[0]>g.score[1])-p);
   rating.set(g.h,power(g.h)+delta);rating.set(g.a,power(g.a)-delta);
   if(g.pick)g.hit=(g.score[0]>g.score[1])===g.pick.home;
 }else if(!g.pick&&start>Date.now()+60000&&start-now<36*3600000){
   g.pick={home:p>=.5,p:Math.round(p*1000)/10,at};
 }
 g.sim=simulate(g,same?o.sim:null,games,prices,start,at);
 old.delete(g.id);
}
games.push(...[...old.values()].filter(g=>g.score||g.sim));
const data={at,round:latest,checked,games};
console.log(at,latest,checked,games.length,games.filter(g=>g.market).length,games.filter(g=>g.pick).length,games.filter(g=>g.date===today));
if(process.argv.includes('--inspect'))console.log(JSON.stringify(games.filter(g=>g.date>=today&&g.date<=day(now+86400000)).map(g=>[g.home,g.lines,g.sim])));
if(process.argv.includes('--publish')){
 const content=Buffer.from(JSON.stringify(data)).toString('base64');
 const r=gh(['--method','PUT','--input','-'],JSON.stringify({message:'KBL schedule and predictions [skip ci]',branch:'main',sha:file?.sha,content}));
 assert.equal(gh(['-X','GET','-f','ref=main']).sha,r.content.sha);
 console.log(r.commit.sha);
}
