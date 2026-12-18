function renderStandings(rank){
  const panel=document.getElementById('standings');
  const summary=panel.querySelector('summary');
  summary.textContent='KBO 팀 순위 · '+rank.date+(rank.collected_at?' '+new Date(rank.collected_at).toLocaleTimeString('ko-KR',{hour12:false,timeZone:'Asia/Seoul'}):'')+' 수집';
  const rows=rank.teams.map((t,i)=>{
    const row=document.createElement('div');
    row.textContent=(i+1)+'위  '+t.team+'   '+t.wins+'승 '+t.losses+'패 · 승률 '+Number(t.win_pct).toFixed(3);
    return row;
  });
  panel.querySelector('div').replaceChildren(...rows);
  panel.hidden=false;
}
function watchKbo(page,apply){
  const base='https://raw.githubusercontent.com/dntprbs-maker/kbo-toto-auto/live-data/';
  const key='kbo-v1-'+page;
  const note=document.createElement('div');
  note.setAttribute('role','status');
  note.style.cssText='text-align:center;font-size:12px;padding:8px;color:inherit';
  document.body.append(note);
  let current='',busy=false;
  async function read(path){
    const response=await fetch(path+'?t='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(12000)});
    if(!response.ok)throw Error('HTTP '+response.status);
    return response.text();
  }
  async function accept(body,hash){
    if(!/^[a-f0-9]{64}$/.test(hash)||/[<>]/.test(body))throw Error('Format');
    const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(body));
    if(Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')!==hash)throw Error('Version mismatch');
    const value=JSON.parse(body);
    if(!value.days?.length||!Array.isArray(value.scores))throw Error('Empty');
    if(apply(value)===false){
      note.textContent='편집 중인 기록을 유지합니다. 최신 자료는 새로고침 후 확인하세요.';
      return;
    }
    current=hash;
    document.documentElement.dataset.feed=hash;
    try{localStorage.setItem(key,JSON.stringify({body,hash}));}catch{}
  }
  async function refresh(){
    if(busy)return;
    busy=true;
    try{
      const slot=Math.floor(Date.now()/60000)%12;
      const hash=JSON.parse(await read(base+'minute-'+slot+'.json'))[page];
      if(!/^[a-f0-9]{64}$/.test(hash))throw Error('Invalid pointer');
      note.textContent='';
      if(hash!==current)await accept(await read(base+hash+'.json'),hash);
    }catch{
      note.textContent=current?'최근 확인한 자료입니다. 최신 자료를 다시 확인합니다.':'자료를 불러올 수 없습니다. 잠시 후 다시 시도합니다.';
    }finally{busy=false;}
  }
  async function start(){
    try{
      const saved=JSON.parse(localStorage.getItem(key));
      if(saved)await accept(saved.body,saved.hash);
    }catch{}
    if(!current)try{
      const hash=JSON.parse(await read('/snapshot/manifest.json'))[page];
      await accept(await read('/snapshot/'+page+'.json'),hash);
    }catch{}
    await refresh();
    setInterval(refresh,60000);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
    window.addEventListener('online',refresh);
  }
  start();
}
