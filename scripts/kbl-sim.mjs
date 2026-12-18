export function simulate(g,prior,history,prices,start,at){
 const now=Date.parse(at);
 const entries={};
 const recent=id=>history.filter(x=>x.score&&x.date<g.date&&(x.h===id||x.a===id)).slice(-10)
   .map(x=>x.h===id?x.score:[x.score[1],x.score[0]]);
 const h=recent(g.h),a=recent(g.a);
 const avg=(rows,i)=>rows.reduce((s,x)=>s+x[i],0)/rows.length;
 const home=(avg(h,0)+avg(a,1))/2+1,away=(avg(a,0)+avg(h,1))/2-1;
 for(const key of ['win','spread','total']){
   const old=prior?.[key];
   if(old?.stake||old?.closed){
     const e=entries[key]={...old};
     if(g.score&&e.stake){
       const [x,y]=g.score;
       const margin=key==='total'?e.line-x-y:x-y+e.line;
       e.outcome=margin===0?'환급':(margin>0)===(e.side===0)?'적중':'미적중';
       e.net=margin===0?0:e.outcome==='적중'?Math.round(e.stake*(e.odds[e.side]-1)):-e.stake;
     }
     continue;
   }
   if(g.score||now>=start){
     if(old)entries[key]={...old,closed:true};
     continue;
   }
   if(start-now>36*3600000)continue;
   const price=prices[key];
   const e=entries[key]={at,reason:'배당 미발표 또는 조회 불가'};
   if(!price||!price.odds||!(now<price.end))continue;
   Object.assign(e,price);
   if(h.length<5||a.length<5||!g.pick){e.reason='기록 부족';continue}
   const edge=key==='total'?price.line-home-away:home-away+price.line;
   e.side=key==='win'?Number(!g.pick.home):Number(edge<0);
   e.estimate=key==='win'?Math.max(g.pick.p,100-g.pick.p):Math.round((key==='total'?home+away:home-away)*10)/10;
   if(key==='win'?e.estimate<60:Math.abs(edge)<(key==='spread'?4:6)){
     e.reason='예측 차이 작음';continue;
   }
   e.stake=1000;
   delete e.reason;
 }
 return entries;
}
