import fs from 'node:fs';
import {createHash} from 'node:crypto';
const build=process.argv.includes('--build');
const out=build?'dist/snapshot':'_feed';
if(build){
  fs.cpSync('site','dist',{recursive:true});
  fs.cpSync('public','dist/public',{recursive:true});
  fs.copyFileSync('profile.png','dist/profile.png');
}
fs.mkdirSync(out,{recursive:true});
const read=p=>fs.readFileSync(p,'utf8');
const json=p=>JSON.parse(read(p));
const latest=(dir,re)=>fs.readdirSync(dir).filter(f=>re.test(f)).sort().at(-1);
const rank=json('standings/'+latest('standings',/^mykbostats_\d{4}-\d\d-\d\d\.json$/));
if(!rank.date||rank.teams?.length!==10||new Set(rank.teams.map(t=>t.team)).size!==10) throw Error('Invalid standings');
const scores=json('scores.json').records;
if(!Array.isArray(scores)||!scores.length)throw Error('Invalid scores');
const manifest={};
for(const page of ['index','statiz','odds']){
  const raw=read(page+'.html').match(/const\s+(?:DATA|STATIC_DAYS)\s*=\s*(\[[\s\S]*?\])\s*;/);
  const days=JSON.parse(raw[1]);
  if(!Array.isArray(days)||!days.length||new Set(days.map(x=>x.date)).size!==days.length||
    !days.every(x=>/^\d{4}-\d\d-\d\d$/.test(x.date)&&Array.isArray(x.games)&&(page==='odds'||x.unanimousBet)))throw Error('Invalid '+page);
  const body=JSON.stringify({days,scores:page==='statiz'?[]:scores,rank:page==='index'?rank:null});
  if(/[<>]/.test(body))throw Error('Unexpected markup');
  manifest[page]=createHash('sha256').update(body).digest('hex');
  fs.writeFileSync(out+'/'+page+'.json',body);
  if(!build)fs.writeFileSync(out+'/'+manifest[page]+'.json',body);
  console.log(page,days.length,rank.date,manifest[page].slice(0,10));
}
fs.writeFileSync(out+'/manifest.json',JSON.stringify(manifest));
// Raw GitHub caches URLs for five minutes, including cache-busted query strings.
// Each small pointer is reused after 12 minutes. Payload names are immutable.
if(!build)for(let i=0;i<12;i++)fs.writeFileSync(out+'/minute-'+i+'.json',JSON.stringify(manifest));
if(!build)fs.writeFileSync(out+'/vercel.json',JSON.stringify({git:{deploymentEnabled:false}}));
