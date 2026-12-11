(()=>{
"use strict";
const $=s=>document.querySelector(s),KEY="meridian.v1",TH="meridian.theme",START=1e5;
const S=[["AAPL","Apple",189.4,.0009],["MSFT","Microsoft",415.2,.0008],["NVDA","NVIDIA",875.3,.0018],["TSLA","Tesla",172.6,.0022],["AMZN","Amazon",178.9,.001],["GOOGL","Alphabet",152.3,.0009],["META","Meta",492.1,.0013],["JPM","JPMorgan",196.5,.0007]];
const usd=n=>n.toLocaleString("en-US",{style:"currency",currency:"USD"});
const pct=n=>(n>=0?"+":"")+n.toFixed(2)+"%",sg=n=>(n>=0?"+":"")+usd(n),cl=n=>n>=0?"up":"dn";
const rnd=()=>(Math.random()+Math.random()+Math.random()-1.5)*2;
const M={};
S.forEach(([k,name,p0,v])=>{let p=p0;const s=[];for(let i=0;i<150;i++){p=Math.max(1,p*(1+v*rnd()));s.push(+p.toFixed(2))}M[k]={name,v,s,open:s[0]}});
const price=k=>M[k].s[M[k].s.length-1];
function fresh(){const pos={};let cash=START;[["AAPL",60],["MSFT",25],["NVDA",12]].forEach(([k,q])=>{const p=price(k);pos[k]={q,avg:p};cash-=q*p});return{cash,pos,orders:[],hist:[],real:0,nid:1}}
function load(){try{const r=JSON.parse(localStorage.getItem(KEY));if(r&&r.pos&&r.orders)return r}catch(e){}return fresh()}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}};
let st=load(),sel="AAPL",side="buy",tab="pos",hover=-1,n=0,tt,rc=0;
const eq=()=>st.cash+Object.keys(st.pos).reduce((a,k)=>a+st.pos[k].q*price(k),0);
const eqh=[eq()];

function toast(m){const t=$("#toast");t.textContent=m;t.classList.add("show");clearTimeout(tt);tt=setTimeout(()=>t.classList.remove("show"),3500)}

function trade(k,sd,q,p,type){
  let pl=null;
  if(sd==="buy"){
    if(q*p>st.cash+1e-6)return"Not enough cash for this order.";
    const o=st.pos[k]||(st.pos[k]={q:0,avg:0});o.avg=(o.avg*o.q+q*p)/(o.q+q);o.q+=q;st.cash-=q*p;
  }else{
    const o=st.pos[k];if(!o||o.q<q)return"You don’t hold enough shares to sell.";
    pl=(p-o.avg)*q;st.real+=pl;o.q-=q;st.cash+=q*p;if(!o.q)delete st.pos[k];
  }
  st.hist.unshift({t:Date.now(),k,sd,q,p,type,pl});st.hist.length=Math.min(st.hist.length,40);
  toast((sd==="buy"?"Bought ":"Sold ")+q+" "+k+" at "+usd(p));return"";
}
function submit(){
  const q=parseInt($("#qty").value,10),lim=parseFloat($("#lim").value),type=$("#otype").value,p=price(sel);let e="";
  if(!(q>0))e="Enter a quantity of 1 or more.";
  else if(type==="limit"&&!(lim>0))e="Enter a limit price.";
  else if(type==="market")e=trade(sel,side,q,p,"Market");
  else if(side==="buy"?lim>=p:lim<=p)e=trade(sel,side,q,p,"Limit");
  else{
    const res=st.orders.filter(o=>o.sd==="buy").reduce((a,o)=>a+o.q*o.lim,0);
    const held=(st.pos[sel]?st.pos[sel].q:0)-st.orders.filter(o=>o.sd==="sell"&&o.k===sel).reduce((a,o)=>a+o.q,0);
    if(side==="buy"&&q*lim>st.cash-res)e="Not enough free cash for this limit order.";
    else if(side==="sell"&&q>held)e="Not enough free shares for this limit order.";
    else{st.orders.push({id:st.nid++,k:sel,sd:side,q,lim});toast("Limit order placed: "+side+" "+q+" "+sel+" at "+usd(lim))}
  }
  $("#err").textContent=e;save();renderAll();
}
function tick(){
  for(const k in M){const m=M[k];m.s.push(+Math.max(1,price(k)*(1+m.v*rnd())).toFixed(2));if(m.s.length>150)m.s.shift()}
  st.orders=st.orders.filter(o=>{const p=price(o.k);
    if(o.sd==="buy"?p<=o.lim:p>=o.lim){const e=trade(o.k,o.sd,o.q,p,"Limit");if(e)toast("Limit order cancelled: "+e);return false}
    return true});
  eqh.push(eq());if(eqh.length>150)eqh.shift();
  renderAll();if(++n%5===0)save();
}

function renderAll(){
  const m=M[sel],p=price(sel),ch=(p/m.open-1)*100,E=eq();
  $("#eq").textContent=usd(E);
  $("#ret").className=cl(E-START);$("#ret").textContent=sg(E-START)+" ("+pct((E/START-1)*100)+")";
  $("#shn").textContent=sel+" "+m.name;$("#sp").textContent=usd(p);
  $("#sc").className=cl(ch);$("#sc").textContent=pct(ch);
  $("#so").textContent=m.open.toFixed(2);$("#sh2").textContent=Math.max(...m.s).toFixed(2);$("#sl").textContent=Math.min(...m.s).toFixed(2);
  $("#wl").innerHTML=S.map(([k,name])=>{const c=(price(k)/M[k].open-1)*100;
    return `<button class="wr${k===sel?" on":""}" data-s="${k}" aria-pressed="${k===sel}"><span><b>${k}</b><br><small>${name}</small></span><span class="r">${price(k).toFixed(2)}<br><small class="${cl(c)}">${pct(c)}</small></span></button>`}).join("");
  const q=parseInt($("#qty").value,10)||0,lp=parseFloat($("#lim").value),ep=$("#otype").value==="limit"&&lp>0?lp:p;
  $("#est").textContent=usd(q*ep);
  const inv=E-st.cash;
  $("#cash").textContent=usd(st.cash);$("#inv").textContent=usd(inv);
  $("#real").className=cl(st.real);$("#real").textContent=sg(st.real);
  const cols=["#4f8cff","#f2c14e","#2ec4b6","#ff6b6b","#b58cff","#7bd389","#ff9f5a","#5ad1e6"],parts=[["Cash",st.cash]].concat(Object.keys(st.pos).map(k=>[k,st.pos[k].q*price(k)]));
  let acc=0;$("#dn").style.background="conic-gradient("+parts.map((x,i)=>{const a=acc/E*100;acc+=x[1];return cols[i%8]+" "+a+"% "+acc/E*100+"%"}).join(",")+")";
  $("#lg").innerHTML=parts.map((x,i)=>`<span><i style="background:${cols[i%8]}"></i>${x[0]} ${(x[1]/E*100).toFixed(0)}%</span>`).join("");
  const lo=Math.min(...eqh),hi=Math.max(...eqh),sp=$("#spl");
  sp.setAttribute("points",eqh.map((v,i)=>(i/Math.max(1,eqh.length-1)*100).toFixed(1)+","+(28-(hi===lo?.5:(v-lo)/(hi-lo))*26).toFixed(1)).join(" "));
  sp.setAttribute("stroke",getComputedStyle(document.documentElement).getPropertyValue(E>=eqh[0]?"--up":"--dn").trim());
  const go=$("#go");go.className="go "+side;go.textContent=(side==="buy"?"Buy ":"Sell ")+sel;
  renderTab();draw();
}
function renderTab(){
  let h="";
  if(tab==="pos"){
    const ks=Object.keys(st.pos);
    h=ks.length?`<table><tr><th>Symbol</th><th>Shares</th><th>Avg cost</th><th>Last</th><th>Value</th><th>P/L</th><th></th></tr>`+ks.map(k=>{const o=st.pos[k],p=price(k),pl=(p-o.avg)*o.q;
      return `<tr><td><b>${k}</b></td><td>${o.q}</td><td>${o.avg.toFixed(2)}</td><td>${p.toFixed(2)}</td><td>${usd(o.q*p)}</td><td class="${cl(pl)}">${sg(pl)} (${pct((p/o.avg-1)*100)})</td><td><button data-x="${k}">Close</button></td></tr>`}).join("")+"</table>":`<p class="none">No open positions. Place a buy order to get started.</p>`;
  }else if(tab==="ord"){
    h=st.orders.length?`<table><tr><th>Symbol</th><th>Side</th><th>Shares</th><th>Limit</th><th>Last</th><th></th></tr>`+st.orders.map(o=>`<tr><td><b>${o.k}</b></td><td>${o.sd}</td><td>${o.q}</td><td>${o.lim.toFixed(2)}</td><td>${price(o.k).toFixed(2)}</td><td><button data-c="${o.id}">Cancel</button></td></tr>`).join("")+"</table>":`<p class="none">No open orders. Choose a limit order to queue a trade at your price.</p>`;
  }else{
    h=st.hist.length?`<table><tr><th>Time</th><th>Symbol</th><th>Side</th><th>Shares</th><th>Price</th><th>Type</th><th>Realised P/L</th></tr>`+st.hist.map(o=>`<tr><td>${new Date(o.t).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit",second:"2-digit"})}</td><td><b>${o.k}</b></td><td>${o.sd}</td><td>${o.q}</td><td>${o.p.toFixed(2)}</td><td>${o.type}</td><td class="${o.pl==null?"":cl(o.pl)}">${o.pl==null?"–":sg(o.pl)}</td></tr>`).join("")+"</table>":`<p class="none">No trades yet.</p>`;
  }
  $("#tab").innerHTML=h;
}

function draw(){
  const c=$("#ch"),b=c.getBoundingClientRect(),d=devicePixelRatio||1,w=b.width,h=b.height;
  if(!w)return;
  if(c.width!==Math.round(w*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}
  const x=c.getContext("2d");x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w,h);
  const css=getComputedStyle(document.documentElement),g=v=>css.getPropertyValue(v).trim();
  const m=M[sel],s=m.s,lp=s[s.length-1],col=g(lp>=m.open?"--up":"--dn");
  const pr=60,pb=22,pt=12,W=w-pr,H=h-pb,ords=st.orders.filter(o=>o.k===sel);
  let lo=Math.min(...s,...ords.map(o=>o.lim)),hi=Math.max(...s,...ords.map(o=>o.lim));const pad=(hi-lo)*.1||1;lo-=pad;hi+=pad;
  const X=i=>i/(s.length-1)*W,Y=v=>pt+(1-(v-lo)/(hi-lo))*(H-pt);
  x.font="12px Manrope,sans-serif";x.textBaseline="middle";x.lineWidth=1;
  for(let i=0;i<=4;i++){const v=lo+(hi-lo)*i/4,yy=Y(v);x.strokeStyle=g("--line");x.beginPath();x.moveTo(0,yy);x.lineTo(W,yy);x.stroke();x.fillStyle=g("--mut");x.fillText(v.toFixed(2),W+8,yy)}
  const gr=x.createLinearGradient(0,pt,0,H);gr.addColorStop(0,col+"55");gr.addColorStop(1,col+"00");
  x.beginPath();s.forEach((v,i)=>i?x.lineTo(X(i),Y(v)):x.moveTo(X(i),Y(v)));
  x.strokeStyle=col;x.lineWidth=2;x.stroke();x.lineTo(W,H);x.lineTo(0,H);x.closePath();x.fillStyle=gr;x.fill();
  x.lineWidth=1;x.setLineDash([5,4]);
  ords.forEach(o=>{const yy=Y(o.lim);x.strokeStyle=g("--acc");x.beginPath();x.moveTo(0,yy);x.lineTo(W,yy);x.stroke();x.fillStyle=g("--acc");x.fillText(o.sd+" "+o.q+" limit",6,yy-9)});
  const pos=st.pos[sel];
  if(pos){const yy=Y(pos.avg);x.strokeStyle=g("--mut");x.beginPath();x.moveTo(0,yy);x.lineTo(W,yy);x.stroke();x.fillStyle=g("--mut");x.fillText("avg cost "+pos.avg.toFixed(2),6,yy-9)}
  const ly=Y(lp);x.strokeStyle=col;x.beginPath();x.moveTo(0,ly);x.lineTo(W,ly);x.stroke();x.setLineDash([]);
  x.fillStyle=col;x.fillRect(W+2,ly-10,pr-4,20);x.fillStyle=g("--bg");x.fillText(lp.toFixed(2),W+8,ly);
  if(hover>=0&&hover<s.length){
    const hx=X(hover),hv=s[hover];x.strokeStyle=g("--mut");x.setLineDash([3,3]);x.beginPath();x.moveTo(hx,pt);x.lineTo(hx,H);x.stroke();x.setLineDash([]);
    x.fillStyle=col;x.beginPath();x.arc(hx,Y(hv),4,0,7);x.fill();
    const t=hv.toFixed(2),tw=x.measureText(t).width+14,tx=Math.min(Math.max(hx-tw/2,0),W-tw);
    x.fillStyle=g("--ink");x.fillRect(tx,pt,tw,22);x.fillStyle=g("--bg");x.fillText(t,tx+7,pt+11);
  }
}

document.addEventListener("click",e=>{
  const t=e.target.closest("[data-s],[data-c],[data-x],[data-tab],[data-side]");if(!t)return;
  if(t.dataset.s){sel=t.dataset.s;$("#lim").value=price(sel).toFixed(2);$("#err").textContent=""}
  else if(t.dataset.c){st.orders=st.orders.filter(o=>o.id!==+t.dataset.c);save()}
  else if(t.dataset.x){const k=t.dataset.x;if(st.pos[k])trade(k,"sell",st.pos[k].q,price(k),"Market");save()}
  else if(t.dataset.tab){tab=t.dataset.tab;document.querySelectorAll("[data-tab]").forEach(b=>b.classList.toggle("on",b===t))}
  else if(t.dataset.side){side=t.dataset.side;document.querySelectorAll("[data-side]").forEach(b=>b.classList.toggle("on",b===t))}
  renderAll();
});
$("#go").addEventListener("click",submit);
$("#otype").addEventListener("change",()=>{$("#limw").hidden=$("#otype").value!=="limit";renderAll()});
$("#qty").addEventListener("input",renderAll);$("#lim").addEventListener("input",renderAll);
const cv=$("#ch");
cv.addEventListener("pointermove",e=>{const b=cv.getBoundingClientRect(),W=b.width-60;hover=Math.round((e.clientX-b.left)/W*(M[sel].s.length-1));if(hover>=M[sel].s.length)hover=-1;draw()});
cv.addEventListener("pointerleave",()=>{hover=-1;draw()});
addEventListener("resize",draw);
$("#reset").addEventListener("click",()=>{
  const b=$("#reset");
  if(!rc){rc=1;b.textContent="Click again to reset";setTimeout(()=>{rc=0;b.textContent="Reset account"},3000);return}
  rc=0;b.textContent="Reset account";st=fresh();eqh.length=0;eqh.push(eq());save();toast("Account reset to $100,000");renderAll();
});
$("#theme").addEventListener("click",()=>{
  const r=document.documentElement,cur=r.getAttribute("data-theme")||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"),nx=cur==="dark"?"light":"dark";
  r.setAttribute("data-theme",nx);try{localStorage.setItem(TH,nx)}catch(e){}renderAll();
});
try{const th=localStorage.getItem(TH);if(th)document.documentElement.setAttribute("data-theme",th)}catch(e){}
$("#lim").value=price(sel).toFixed(2);
renderAll();setInterval(tick,1000);
})();
