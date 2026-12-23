/* Moving Day (Your Plot). When a player moves into a home, a removal truck drives across the simulation map from the old home to the new one, the keys drop in, and a Welcome Home card shows the new place. Then the player is back where they were.
   Nothing here runs at start-up except putting the hooks in place: the map is only opened at the moment of a move, and it is put back afterwards (ypUseHome). The truck, pin and keys are inline SVG, so no extra files are fetched.
   Hooks (each only plays when the player's home really changes):
     1 ypOpenRentStep(id,'keys')   new rental: after the entry condition report, before the keys step
     2 ypOpenSettlePopup('buy',id) bought home with "I live here" settled: before the Congratulations pop-up
     3 ypApplyLiveChoice(id,true)  "I live in my new home" (own a settled home and still renting)
     4 setOcc(id,1)                "Make this my home" on an owned home
     5 liveHere(id,...)            "Live here instead" (rent or board)
     6 roomMoveIn(rid)             accept a room share
   The from point is saved when the lease is signed (ypSignLease) or the home settles (ypMoveInAsOwner), so it still works after a reload. */
(function(){
'use strict';
if(window.YPMovingDay)return;
var BLUE='#1557c0',NAVY='#0b2545',ORANGE='#ff6a00';
var busy=false;

function $(id){return document.getElementById(id);}
function g(){try{return typeof G!=='undefined'?G:null;}catch(e){return null;}}
function fn(name){try{return typeof window[name]==='function'?window[name]:null;}catch(e){return null;}}
function gv(name){try{return (0,eval)('typeof '+name+"!=='undefined'?"+name+':null');}catch(e){return null;}}
function mapObj(){return window.__ypMap||gv('ypMap')||null;}
function num(v){v=+v;return isFinite(v)?v:null;}
function sleep(ms){return new Promise(function(r){setTimeout(r,ms);});}
function waitFor(test,ms){return new Promise(function(res){var t0=Date.now();(function poll(){var ok=false;try{ok=!!test();}catch(e){}if(ok)return res(true);if(Date.now()-t0>ms)return res(false);setTimeout(poll,80);})();});}
function reduced(){try{return window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){return false;}}

/* ---------- where things are ---------- */
function pointOf(id,rec){
  if(rec&&num(rec.lon)!=null&&num(rec.lat)!=null)return {lon:+rec.lon,lat:+rec.lat};
  var f=fn('ypSiteCoords');
  if(f&&id){try{var c=f(id,rec||{});if(c&&num(c.lon)!=null&&num(c.lat)!=null)return {lon:+c.lon,lat:+c.lat};}catch(e){}}
  return null;
}
function recOfHome(id){
  var rec=null;
  try{var b=fn('ypBuyFor');if(b)rec=b(id);}catch(e){}
  if(rec)return rec;
  try{var st=fn('ypReadStock');if(st){var r=(st().rentals||[]).find(function(x){return x&&(x.id===id||x.footprintId===id);});if(r)return r;}}catch(e){}
  return null;
}
/* the home the player lives in right now: {id,lon,lat} or null */
function currentHome(excl){
  var id=null,rec=null,Gx=g();excl=excl?String(excl):'';
  try{
    var st=fn('ypReadStock');
    if(st){rec=(st().rentals||[]).find(function(r){return r&&r.status==='active'&&r.bondCharged&&r.moveStep==='done'||r&&r.status==='active'&&r.bondCharged&&r.overlap;});}
    if(rec)id=rec.footprintId||rec.id;
  }catch(e){}
  try{var lo=fn('ypLiveOwnedId');var o=lo&&lo();if(o&&String(o)!==excl){id=o;rec=recOfHome(o);}}catch(e){}
  if(!id&&Gx){if(Gx.famHome&&Gx.famHome.id)id=Gx.famHome.id;else if(Gx.lease&&Gx.lease.id&&!Gx.lease.broken)id=Gx.lease.id;}
  if(!id)return null;
  var p=pointOf(id,rec||recOfHome(id));
  return {id:id,lon:p?p.lon:null,lat:p?p.lat:null};
}
function homeKey(){var h=currentHome();return h?String(h.id):'';}
function codeOf(id){var f=fn('ypPublicCode');var c='';try{c=f?f(id):'';}catch(e){}return c&&c!=='…'&&c!=='No code'?c:'';}
function suburbOf(id){var f=fn('ypOfficialSuburb');try{return f?(f(id)||''):'';}catch(e){return '';}}

/* ---------- styles and pictures ---------- */
var cssDone=false;
function addCss(){
  if(cssDone)return;cssDone=true;
  var s=document.createElement('style');s.id='yp-md-css';
  s.textContent=
'html.yp-md #map{display:block!important;visibility:visible!important;position:fixed!important;left:0!important;top:0!important;right:0!important;bottom:0!important;width:100%!important;height:100%!important;z-index:8800!important}'+
'html.yp-md body #yp-listview-btn,html.yp-md body #yp-filters-btn,html.yp-md body #list3d,html.yp-md body button.fab,html.yp-md body #yp-search-area,html.yp-md body #rsearch,html.yp-md body #zoomin,html.yp-md body #zoomout,html.yp-md body #home,html.yp-md body #yp-map-layers,html.yp-md body #yp-map-info,html.yp-md body .yp-search-fade{display:none!important;visibility:hidden!important}'+
'html.yp-md #map .maplibregl-ctrl-top-right,html.yp-md #map .maplibregl-ctrl-top-left,html.yp-md #map #yp-map-layers,html.yp-md #map #yp-map-credits,html.yp-md #map [id^="yp-map-"]:not(#yp-logo){display:none!important}'+
'#yp-md{position:fixed;inset:0;z-index:8900;font-family:Inter,system-ui,-apple-system,sans-serif;color:#3d4a63;-webkit-tap-highlight-color:transparent;touch-action:none;overscroll-behavior:contain}'+
'#yp-md *{box-sizing:border-box}'+
'#yp-md .md-curtain{position:absolute;inset:0;background:radial-gradient(120% 80% at 50% 0%,#1557c0 0%,#0a3a8c 55%,#0b2545 100%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;color:#fff;opacity:1;transition:opacity .45s ease}'+
'#yp-md .md-curtain.off{opacity:0;pointer-events:none}'+
'#yp-md .md-curtain h2{margin:0;font-size:30px;font-weight:800;letter-spacing:.2px;color:#fff}'+
'#yp-md .md-curtain p{margin:0;font-size:15px;color:#cfe0ff}'+
'#yp-md .md-road{position:relative;width:230px;height:70px;overflow:hidden}'+
'#yp-md .md-road i{position:absolute;left:0;right:0;bottom:6px;height:5px;border-radius:3px;background:repeating-linear-gradient(90deg,#fff 0 22px,transparent 22px 40px);opacity:.75;animation:md-dash .6s linear infinite}'+
'#yp-md .md-road svg{position:absolute;left:50%;bottom:10px;width:112px;margin-left:-56px;animation:md-bob .45s ease-in-out infinite}'+
'@keyframes md-dash{to{background-position:-40px 0}}'+
'@keyframes md-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}}'+
'html.yp-md #yp-logo{z-index:8950!important;left:10px!important;bottom:calc(var(--sab,env(safe-area-inset-bottom,0px)) + 16px)!important}'+
'#yp-md .md-top{position:absolute;left:0;right:0;top:0;padding:calc(var(--sat,env(safe-area-inset-top,0px)) + 12px) 14px 0;display:flex;align-items:center;justify-content:space-between;pointer-events:none;opacity:0;transition:opacity .4s ease}'+
'#yp-md.drive .md-top{opacity:1}'+
'#yp-md .md-pill{display:inline-flex;align-items:center;gap:8px;background:#fff;border-radius:999px;padding:9px 14px 9px 11px;box-shadow:0 6px 18px rgba(11,37,69,.28);font-weight:800;font-size:15px;color:'+NAVY+'}'+
'#yp-md .md-pill b{color:'+ORANGE+';font-weight:800}'+
'#yp-md .md-pill svg{width:22px;height:22px}'+
'#yp-md .md-skip{pointer-events:auto;border:0;background:rgba(11,37,69,.82);color:#fff;border-radius:999px;padding:10px 18px;font:700 15px Inter,system-ui,sans-serif;min-height:40px;cursor:pointer;box-shadow:0 6px 18px rgba(11,37,69,.3)}'+
'#yp-md .md-foot{position:absolute;left:14px;right:14px;bottom:calc(var(--sab,env(safe-area-inset-bottom,0px)) + 52px);background:#fff;border-radius:20px;padding:13px 16px 15px;box-shadow:0 10px 30px rgba(11,37,69,.3);opacity:0;transform:translateY(16px);transition:opacity .4s ease,transform .4s ease;pointer-events:none}'+
'#yp-md.drive .md-foot{opacity:1;transform:none}'+
'#yp-md .md-foot small{display:block;font-size:12px;font-weight:700;letter-spacing:.6px;text-transform:uppercase;color:'+ORANGE+'}'+
'#yp-md .md-foot b{display:block;font-size:18px;color:'+NAVY+';margin-top:2px}'+
'#yp-md .md-foot span{display:block;font-size:14px;color:#3d4a63;margin-top:1px}'+
'#yp-md .md-bar{height:6px;border-radius:3px;background:#e3e8f0;margin-top:11px;overflow:hidden}'+
'#yp-md .md-bar i{display:block;height:100%;width:0;border-radius:3px;background:linear-gradient(90deg,'+ORANGE+',#ffa24d)}'+
'.yp-md-truck{width:104px;height:64px;pointer-events:none;will-change:transform}'+
'.yp-md-truck .md-t{width:100%;height:100%;display:block;transform-origin:50% 90%;animation:md-bump .32s ease-in-out infinite}'+
'.yp-md-truck.l .md-t{transform:scaleX(-1)}'+
'.yp-md-truck.park .md-t{animation:none}'+
'@keyframes md-bump{0%,100%{translate:0 0}50%{translate:0 -2.5px}}'+
'.yp-md-puff{position:absolute;width:10px;height:10px;border-radius:50%;background:rgba(255,255,255,.9);animation:md-puff .8s ease-out forwards;pointer-events:none}'+
'@keyframes md-puff{from{transform:translate(0,0) scale(.5);opacity:.9}to{transform:translate(var(--dx,-18px),-14px) scale(2.2);opacity:0}}'+
'.yp-md-pin{width:56px;height:70px;pointer-events:none;position:relative}'+
'.yp-md-pin svg{width:56px;height:70px;display:block;filter:drop-shadow(0 6px 6px rgba(11,37,69,.35));animation:md-pin 1.1s cubic-bezier(.3,1.6,.5,1) both}'+
'.yp-md-pin:before{content:"";position:absolute;left:50%;bottom:-6px;width:20px;height:20px;margin-left:-10px;border-radius:50%;border:3px solid '+ORANGE+';opacity:0;animation:md-ring 1.6s ease-out .9s infinite}'+
'@keyframes md-pin{from{transform:translateY(-40px) scale(.4);opacity:0}to{transform:none;opacity:1}}'+
'@keyframes md-ring{0%{transform:scale(.4);opacity:.9}100%{transform:scale(4);opacity:0}}'+
'#yp-md .md-keys{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:calc(var(--sat,env(safe-area-inset-top,0px)) + 14px) 16px calc(var(--sab,env(safe-area-inset-bottom,0px)) + 16px);background:linear-gradient(180deg,rgba(11,37,69,.15),rgba(11,37,69,.72));opacity:0;pointer-events:none;transition:opacity .45s ease;overflow:hidden}'+
'#yp-md.arrived .md-keys{opacity:1;pointer-events:auto}'+
'#yp-md .md-card{position:relative;width:100%;max-width:390px;background:#fff;border-radius:26px;box-shadow:0 22px 60px rgba(11,37,69,.5);padding:0 0 16px;transform:translateY(40px) scale(.96);opacity:0;transition:transform .55s cubic-bezier(.2,1.3,.4,1) .1s,opacity .35s ease .1s;overflow:visible}'+
'#yp-md.arrived .md-card{transform:none;opacity:1}'+
'#yp-md .md-pic{height:172px;border-radius:26px 26px 0 0;overflow:hidden;background:linear-gradient(135deg,#dfe9fb,#f4f7fb);position:relative}'+
'#yp-md .md-pic img{width:100%;height:100%;object-fit:cover;display:block}'+
'#yp-md .md-keyring{position:absolute;left:50%;top:132px;width:92px;height:92px;margin-left:-46px;border-radius:50%;background:'+ORANGE+';border:5px solid #fff;box-shadow:0 10px 22px rgba(196,71,11,.45);display:flex;align-items:center;justify-content:center;transform:translateY(-420px) rotate(-40deg);opacity:0;z-index:3}'+
'#yp-md.arrived .md-keyring{animation:md-drop 1.15s cubic-bezier(.3,.2,.3,1) .35s forwards}'+
'#yp-md .md-keyring svg{width:60px;height:60px}'+
'@keyframes md-drop{0%{transform:translateY(-420px) rotate(-40deg);opacity:0}8%{opacity:1}52%{transform:translateY(0) rotate(14deg)}66%{transform:translateY(-30px) rotate(-8deg)}80%{transform:translateY(0) rotate(5deg)}90%{transform:translateY(-7px) rotate(-2deg)}100%{transform:translateY(0) rotate(0);opacity:1}}'+
'#yp-md .md-body{padding:58px 20px 0;text-align:center}'+
'#yp-md .md-body h2{margin:0;font-size:30px;line-height:1.1;font-weight:800;color:'+ORANGE+'}'+
'#yp-md .md-body p{margin:8px 0 0;font-size:15px;line-height:1.4;color:#3d4a63}'+
'#yp-md .md-rows{margin:14px 0 4px;display:grid;gap:8px;text-align:left}'+
'#yp-md .md-row{background:#f1f4f8;border-radius:14px;padding:10px 14px;display:flex;justify-content:space-between;align-items:center;gap:10px}'+
'#yp-md .md-row b{font-size:13px;font-weight:700;color:#5a6780}'+
'#yp-md .md-row span{font-size:15px;font-weight:700;color:'+NAVY+';text-align:right}'+
'#yp-md .md-go{margin-top:14px;display:flex;align-items:center;justify-content:center;width:100%;min-height:54px;border:0;border-radius:999px;background:#b8410a;color:#fff;font:700 17px Inter,system-ui,sans-serif;box-shadow:0 10px 22px rgba(196,71,11,.32);cursor:pointer;-webkit-appearance:none;appearance:none}'+
'#yp-md .md-go:active{transform:scale(.98)}'+
'.md-conf{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:4}'+
'.md-conf.fx{position:fixed;z-index:9100}'+
'.md-conf i{position:absolute;top:-16px;width:9px;height:15px;border-radius:2px;opacity:0;animation:md-fall var(--d,2.6s) cubic-bezier(.3,.6,.5,1) var(--w,0s) forwards}'+
'@keyframes md-fall{0%{transform:translate3d(0,-10px,0) rotate(0);opacity:1}100%{transform:translate3d(var(--x,0px),105vh,0) rotate(var(--r,540deg));opacity:1}}'+
'#yp-md.out{opacity:0;transition:opacity .4s ease}'+
'.yp-md-from{width:30px;height:30px;border-radius:50%;background:#fff;border:3px solid '+NAVY+';box-shadow:0 4px 10px rgba(11,37,69,.35);display:flex;align-items:center;justify-content:center;pointer-events:none}'+
'.yp-md-from svg{width:16px;height:16px}'+
'.yp-md-keyline{display:flex;justify-content:center;height:86px;margin:4px 0 2px;overflow:visible;position:relative;z-index:3}'+
'.yp-md-ring{width:76px;height:76px;border-radius:50%;background:'+ORANGE+';border:4px solid #fff;box-shadow:0 10px 22px rgba(196,71,11,.4);display:flex;align-items:center;justify-content:center;transform:translateY(-300px) rotate(-40deg);opacity:0;animation:md-drop 1.15s cubic-bezier(.3,.2,.3,1) .2s forwards}'+
'.yp-md-ring svg{width:50px;height:50px}';
  document.head.appendChild(s);
}
var TRUCK='<svg class="md-t" viewBox="0 0 128 76" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'+
'<ellipse cx="64" cy="70" rx="52" ry="5" fill="#0b2545" opacity=".28"/>'+
'<rect x="3" y="8" width="76" height="46" rx="6" fill="#fff" stroke="#0b2545" stroke-width="2.5"/>'+
'<rect x="3" y="38" width="76" height="16" fill="#1557c0"/><rect x="3" y="38" width="76" height="3" fill="#ff6a00"/>'+
'<path d="M41 15 L55 25 L55 33 L27 33 L27 25 Z" fill="#ff6a00"/><rect x="31" y="25" width="20" height="8" fill="#ff6a00"/><path d="M41 12 L58 25 L24 25 Z" fill="#ff8a33"/>'+
'<path d="M81 20 L103 20 Q108 20 111 26 L121 38 Q123 41 123 45 L123 54 L81 54 Z" fill="#ff6a00" stroke="#0b2545" stroke-width="2.5" stroke-linejoin="round"/>'+
'<path d="M88 25 L102 25 Q104 25 105.500 27.500 L111 36 L88 36 Z" fill="#cfe6ff" stroke="#0b2545" stroke-width="2"/>'+
'<rect x="118" y="45" width="8" height="6" rx="2" fill="#ffd36a"/><rect x="2" y="54" width="124" height="5" rx="2.500" fill="#0b2545"/>'+
'<g><circle cx="26" cy="58" r="11" fill="#0b2545"/><circle cx="26" cy="58" r="5" fill="#fff"/><circle cx="26" cy="58" r="2" fill="#0b2545"/></g>'+
'<g><circle cx="100" cy="58" r="11" fill="#0b2545"/><circle cx="100" cy="58" r="5" fill="#fff"/><circle cx="100" cy="58" r="2" fill="#0b2545"/></g>'+
'</svg>';
var PIN='<svg viewBox="0 0 56 70" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M28 2C14 2 4 12 4 26c0 18 24 42 24 42s24-24 24-42C52 12 42 2 28 2z" fill="#ff6a00" stroke="#fff" stroke-width="4" stroke-linejoin="round"/><path d="M14 27 L28 14 L42 27 L42 40 L14 40 Z" fill="#fff"/><path d="M11 28 L28 12 L45 28" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><rect x="24" y="30" width="8" height="10" rx="1.500" fill="#1557c0"/></svg>';
var KEYS='<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="20" cy="20" r="11" fill="none" stroke="#fff" stroke-width="5"/><g fill="#fff"><rect x="26" y="26" width="32" height="7" rx="3.500" transform="rotate(40 26 26)"/><rect x="40" y="38" width="6" height="9" rx="1.500" transform="rotate(40 40 38)"/><rect x="47" y="31" width="6" height="9" rx="1.500" transform="rotate(40 47 31)"/></g><circle cx="20" cy="20" r="3.500" fill="#fff"/></svg>';


/* ---------- roads: street route from the old home to the new one ----------
   data/roads.json is the OpenStreetMap road network around every property, packed small. It is only fetched when a move starts. */
var roadsP=null,RG=null;
var KX=111320*Math.cos(24.9*Math.PI/180),KY=110900;
function loadRoads(){
  if(roadsP)return roadsP;
  roadsP=new Promise(function(res){
    try{
      fetch('data/roads.json',{cache:'force-cache'}).then(function(r){if(!r.ok)throw new Error('roads '+r.status);return r.json();}).then(function(d){
        try{RG=decodeRoads(d);}catch(e){RG=null;}
        res(RG);
      },function(){res(null);});
    }catch(e){res(null);}
  });
  return roadsP;
}
function decodeRoads(d){
  var q=d.q,n=d.n.length/2,lon=new Float64Array(n),lat=new Float64Array(n),x=0,y=0,i;
  for(i=0;i<n;i++){x+=d.n[2*i];y+=d.n[2*i+1];lon[i]=x/q;lat[i]=y/q;}
  var E=[],adj=[];for(i=0;i<n;i++)adj.push([]);
  for(var k=0;k<d.e.length;k++){
    var a=d.e[k],ea=a[0],eb=a[1],pts=[[lon[ea],lat[ea]]];
    var px=Math.round(lon[ea]*q),py=Math.round(lat[ea]*q);
    for(var j=2;j<a.length;j+=2){px+=a[j];py+=a[j+1];pts.push([px/q,py/q]);}
    pts.push([lon[eb],lat[eb]]);
    var cum=[0];for(j=1;j<pts.length;j++)cum.push(cum[j-1]+mDist(pts[j-1],pts[j]));
    E.push({a:ea,b:eb,pts:pts,cum:cum,len:cum[cum.length-1]});
    adj[ea].push([eb,k]);adj[eb].push([ea,k]);
  }
  /* grid of road segments for snapping */
  var cell=0.01,grid={};
  for(k=0;k<E.length;k++){var P=E[k].pts;for(j=1;j<P.length;j++){
    var x0=Math.floor(Math.min(P[j-1][0],P[j][0])/cell),x1=Math.floor(Math.max(P[j-1][0],P[j][0])/cell);
    var y0=Math.floor(Math.min(P[j-1][1],P[j][1])/cell),y1=Math.floor(Math.max(P[j-1][1],P[j][1])/cell);
    for(var gx=x0;gx<=x1;gx++)for(var gy=y0;gy<=y1;gy++){var key=gx+':'+gy;(grid[key]||(grid[key]=[])).push(k*100000+j);}
  }}
  return {lon:lon,lat:lat,E:E,adj:adj,grid:grid,cell:cell};
}
function mDist(a,b){var dx=(b[0]-a[0])*KX,dy=(b[1]-a[1])*KY;return Math.sqrt(dx*dx+dy*dy);}
/* nearest road points to a home: [{e,j,t,lon,lat,d}] best first, spread over different edges */
function snapCands(p){
  var G=RG,c=G.cell,cx=Math.floor(p.lon/c),cy=Math.floor(p.lat/c),best=[],seen={};
  var px=p.lon*KX,py=p.lat*KY;
  for(var r=0;r<=6;r++){
    for(var gx=cx-r;gx<=cx+r;gx++)for(var gy=cy-r;gy<=cy+r;gy++){
      if(r>0&&Math.abs(gx-cx)<r&&Math.abs(gy-cy)<r)continue;
      var L=G.grid[gx+':'+gy];if(!L)continue;
      for(var i=0;i<L.length;i++){
        var k=Math.floor(L[i]/100000),j=L[i]%100000,e=G.E[k],A=e.pts[j-1],B=e.pts[j];
        var ax=A[0]*KX,ay=A[1]*KY,bx=B[0]*KX,by=B[1]*KY,vx=bx-ax,vy=by-ay,L2=vx*vx+vy*vy;
        var t=L2?((px-ax)*vx+(py-ay)*vy)/L2:0;t=Math.max(0,Math.min(1,t));
        var qx=ax+vx*t,qy=ay+vy*t,d=Math.sqrt((px-qx)*(px-qx)+(py-qy)*(py-qy));
        best.push({e:k,j:j,t:t,lon:qx/KX,lat:qy/KY,d:d});
      }
    }
    if(best.length){
      best.sort(function(a,b){return a.d-b.d;});
      /* stop once the ring searched is further out than the best hit */
      var ringM=(r)*c*KX;
      if(best[0].d<=ringM||r>=6)break;
    }
  }
  var out=[];
  for(i=0;i<best.length&&out.length<4;i++){var s=best[i];if(seen[s.e])continue;if(out.length&&s.d>out[0].d+120)break;seen[s.e]=1;out.push(s);}
  return out;
}
/* position along an edge at distance s from its start */
function edgeSlice(e,s0,s1){
  /* points of edge between distances s0 and s1 (s0<s1), in that direction */
  var out=[],cum=e.cum,P=e.pts;
  out.push(along(e,s0));
  for(var i=0;i<P.length;i++)if(cum[i]>s0+0.01&&cum[i]<s1-0.01)out.push(P[i]);
  out.push(along(e,s1));
  return out;
}
function along(e,s){
  var cum=e.cum,P=e.pts;s=Math.max(0,Math.min(e.len,s));
  var lo=0,hi=cum.length-1;while(hi-lo>1){var mid=(lo+hi)>>1;if(cum[mid]<=s)lo=mid;else hi=mid;}
  var seg=cum[hi]-cum[lo]||1,u=(s-cum[lo])/seg;
  return [P[lo][0]+(P[hi][0]-P[lo][0])*u,P[lo][1]+(P[hi][1]-P[lo][1])*u];
}
function snapS(s){var e=RG.E[s.e];return e.cum[s.j-1]+(e.cum[s.j]-e.cum[s.j-1])*s.t;}
/* street route between two homes, or null if it can't be found */
function roadRoute(a,b){
  if(!RG)return null;
  var t0=(typeof performance!=='undefined')?performance.now():0;
  var SA=snapCands(a),SB=snapCands(b);
  if(!SA.length||!SB.length)return null;
  var best=null;
  /* both homes on the same road piece: drive straight along it */
  for(var i=0;i<SA.length;i++)for(var j=0;j<SB.length;j++){
    if(SA[i].e!==SB[j].e)continue;
    var e=RG.E[SA[i].e],s0=snapS(SA[i]),s1=snapS(SB[j]);
    var cost=SA[i].d+SB[j].d+Math.abs(s1-s0);
    if(!best||cost<best.cost){var seg=s0<=s1?edgeSlice(e,s0,s1):edgeSlice(e,s1,s0).reverse();best={cost:cost,pts:seg,sa:SA[i],sb:SB[j]};}
  }
  /* otherwise: best pair of road entries through the network */
  var starts=[],goals=[];
  SA.forEach(function(s,ix){var e=RG.E[s.e],ss=snapS(s);starts.push({node:e.a,cost:s.d+ss,e:s.e,s:s,end:'a'});starts.push({node:e.b,cost:s.d+(e.len-ss),e:s.e,s:s,end:'b'});});
  SB.forEach(function(s,ix){var e=RG.E[s.e],ss=snapS(s);goals.push({node:e.a,cost:s.d+ss,e:s.e,s:s,end:'a'});goals.push({node:e.b,cost:s.d+(e.len-ss),e:s.e,s:s,end:'b'});});
  /* run A* from each start option's side: multi-source with the entry cost */
  var R=astarMulti(starts,goals);
  if(R&&(!best||R.cost<best.cost))best=R;
  if(!best)return null;
  var pts=[[a.lon,a.lat]].concat(best.pts,[[b.lon,b.lat]]);
  /* drop repeats */
  var clean=[];for(i=0;i<pts.length;i++){if(clean.length&&mDist(clean[clean.length-1],pts[i])<0.5)continue;clean.push(pts[i]);}
  if(clean.length<2)return null;
  var cum=[0];for(i=1;i<clean.length;i++)cum.push(cum[i-1]+mDist(clean[i-1],clean[i]));
  return {pts:clean,cum:cum,len:cum[cum.length-1]||1,dist:haversine(a,b),road:true,snapA:Math.round(best.sa.d),snapB:Math.round(best.sb.d),ms:Math.round(((typeof performance!=='undefined')?performance.now():0)-t0)};
}
function astarMulti(starts,goals){
  var G=RG,n=G.lon.length;
  var gS=new Float64Array(n).fill(Infinity),prev=new Int32Array(n).fill(-1),prevE=new Int32Array(n).fill(-1),fromStart=[],closed=new Uint8Array(n);
  fromStart=new Array(n);
  var goalAt={};
  goals.forEach(function(g){(goalAt[g.node]||(goalAt[g.node]=[])).push(g);});
  var gx=0,gy=0;goals.forEach(function(g){gx+=G.lon[g.node];gy+=G.lat[g.node];});gx/=goals.length;gy/=goals.length;
  function h(i){var dx=(G.lon[i]-gx)*KX,dy=(G.lat[i]-gy)*KY;return Math.sqrt(dx*dx+dy*dy);}
  var heap=[];
  function push(v){heap.push(v);var i=heap.length-1;while(i>0){var p=(i-1)>>1;if(heap[p][0]<=heap[i][0])break;var t=heap[p];heap[p]=heap[i];heap[i]=t;i=p;}}
  function pop(){var top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;var i=0;for(;;){var l=2*i+1,r=l+1,s=i;if(l<heap.length&&heap[l][0]<heap[s][0])s=l;if(r<heap.length&&heap[r][0]<heap[s][0])s=r;if(s===i)break;var t=heap[s];heap[s]=heap[i];heap[i]=t;i=s;}}return top;}
  starts.forEach(function(s){if(s.cost<gS[s.node]){gS[s.node]=s.cost;prev[s.node]=-2;fromStart[s.node]=s;push([s.cost+h(s.node),s.node]);}});
  var bestGoal=null,bestCost=Infinity,pops=0;
  while(heap.length){
    var cur=pop(),u=cur[1];
    if(closed[u])continue;closed[u]=1;
    if(cur[0]>=bestCost)break;
    if(goalAt[u]){goalAt[u].forEach(function(g){var c=gS[u]+g.cost;if(c<bestCost){bestCost=c;bestGoal={node:u,g:g};}});}
    if(++pops>80000)break;
    var A=G.adj[u];
    for(var i=0;i<A.length;i++){
      var v=A[i][0],ng=gS[u]+G.E[A[i][1]].len;
      if(ng<gS[v]&&!closed[v]){gS[v]=ng;prev[v]=u;prevE[v]=A[i][1];push([ng+h(v),v]);}
    }
  }
  if(!bestGoal)return null;
  /* node chain from start side to goal node */
  var chain=[],u2=bestGoal.node;
  while(u2!==-2&&u2>=0){chain.push(u2);u2=prev[u2];}
  chain.reverse();
  var s0=fromStart[chain[0]],gN=bestGoal.g;
  var pts=[],e,ss;
  /* from the old home's road point to the first node */
  e=RG.E[s0.e];ss=snapS(s0.s);
  var firstNode=chain[0];
  var piece=firstNode===e.a?edgeSlice(e,0,ss).reverse():edgeSlice(e,ss,e.len);
  pts=pts.concat(piece);
  for(i=1;i<chain.length;i++){
    var ei=prevE[chain[i]],ed=RG.E[ei];
    var pp=ed.a===chain[i-1]?ed.pts:ed.pts.slice().reverse();
    pts=pts.concat(pp);
  }
  /* from the last node to the new home's road point */
  e=RG.E[gN.e];ss=snapS(gN.s);
  var lastNode=chain[chain.length-1];
  piece=lastNode===e.a?edgeSlice(e,0,ss):edgeSlice(e,ss,e.len).reverse();
  pts=pts.concat(piece);
  return {cost:bestCost,pts:pts,sa:s0.s,sb:gN.s};
}

/* ---------- path ---------- */
function haversine(a,b){var R=6371000,r=Math.PI/180,dLat=(b.lat-a.lat)*r,dLon=(b.lon-a.lon)*r;var x=Math.sin(dLat/2)*Math.sin(dLat/2)+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dLon/2)*Math.sin(dLon/2);return 2*R*Math.asin(Math.sqrt(x));}
function hash(s){s=String(s||'x');var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function buildPath(a,b,seed){
  var dist=haversine(a,b);var dx=b.lon-a.lon,dy=b.lat-a.lat;
  var nx=-dy,ny=dx;var side=(hash(seed)&1)?1:-1;var k=0.16*side;
  var c1={lon:a.lon+dx/3+nx*k,lat:a.lat+dy/3+ny*k},c2={lon:a.lon+dx*2/3-nx*k*0.8,lat:a.lat+dy*2/3-ny*k*0.8};
  var pts=[],N=140;
  for(var i=0;i<=N;i++){var t=i/N,u=1-t;pts.push([u*u*u*a.lon+3*u*u*t*c1.lon+3*u*t*t*c2.lon+t*t*t*b.lon,u*u*u*a.lat+3*u*u*t*c1.lat+3*u*t*t*c2.lat+t*t*t*b.lat]);}
  var cum=[0];for(var j=1;j<pts.length;j++){cum.push(cum[j-1]+haversine({lon:pts[j-1][0],lat:pts[j-1][1]},{lon:pts[j][0],lat:pts[j][1]}));}
  return {pts:pts,cum:cum,len:cum[cum.length-1]||1,dist:dist};
}
function pathAt(P,f){var target=P.len*Math.min(1,Math.max(0,f));var lo=0,hi=P.cum.length-1;while(hi-lo>1){var mid=(lo+hi)>>1;if(P.cum[mid]<=target)lo=mid;else hi=mid;}var seg=P.cum[hi]-P.cum[lo]||1;var u=(target-P.cum[lo])/seg;return {lon:P.pts[lo][0]+(P.pts[hi][0]-P.pts[lo][0])*u,lat:P.pts[lo][1]+(P.pts[hi][1]-P.pts[lo][1])*u,i:lo,u:u};}
function ease(t){return t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;}
function edgeStart(to,id){var ang=(hash(id)%360)*Math.PI/180;var d=1900;var dLat=d*Math.cos(ang)/111320,dLon=d*Math.sin(ang)/(111320*Math.cos(to.lat*Math.PI/180));return {lon:to.lon+dLon,lat:to.lat+dLat};}

var CONF_COLS=[ORANGE,BLUE,'#ffffff',NAVY,'#ffb36b','#7fb0ff'];
function confettiOn(host,n){
  if(!host)return;var frag=document.createDocumentFragment();n=n||46;
  for(var i=0;i<n;i++){var e=document.createElement('i');e.style.left=(Math.random()*100)+'%';e.style.background=CONF_COLS[i%CONF_COLS.length];e.style.setProperty('--x',(Math.random()*120-60)+'px');e.style.setProperty('--r',(Math.random()*900-450)+'deg');e.style.setProperty('--d',(2.2+Math.random()*1.6)+'s');e.style.setProperty('--w',(0.55+Math.random()*0.9)+'s');if(i%3===0)e.style.borderRadius='50%';frag.appendChild(e);}
  host.appendChild(frag);setTimeout(function(){host.textContent='';if(host.classList.contains('fx'))host.remove();},4600);
}
/* the existing keys step ("Welcome home!") gets the keys drop and confetti, so a rental move has one keys moment */
function keysFlourish(kind){
  var done=false,obs=null,stop=null;
  function tryIt(){
    if(done)return true;
    var h=null,parent=null;
    if(kind==='buy'){
      var pb=document.querySelector('.yp-settle-popup[data-yp-settle="buy"] .yp-step-body');
      if(!pb)return false;parent=pb;h=pb.firstChild;
    }else{
      var btn=$('yp-rent-done');if(!btn)return false;
      var host=btn.closest('.yp-steps')||document.getElementById('yp-apply-review')||document.body;
      host.querySelectorAll('.yp-approval,h1,h2,h3,p,div').forEach(function(e){if(!h&&e.children.length===0&&(e.textContent||'').trim()==='Welcome home!')h=e;});
      if(!h)return false;parent=h.parentNode;
    }
    done=true;
    var line=document.createElement('div');line.className='yp-md-keyline';line.setAttribute('aria-hidden','true');
    var ring=document.createElement('div');ring.className='yp-md-ring';ring.innerHTML=KEYS;line.appendChild(ring);
    parent.insertBefore(line,h);
    var c=document.createElement('div');c.className='md-conf fx';document.body.appendChild(c);
    setTimeout(function(){confettiOn(c,46);},900);
    return true;
  }
  if(tryIt())return;
  obs=new MutationObserver(function(){if(tryIt()){obs.disconnect();clearTimeout(stop);}});
  obs.observe(document.body,{childList:true,subtree:true});
  stop=setTimeout(function(){try{obs.disconnect();}catch(e){}},120000);
}
/* ---------- the show ---------- */
function play(o){
  o=o||{};
  if(busy)return Promise.resolve(false);
  var id=o.toId?String(o.toId):'';
  var to=o.to&&num(o.to.lon)!=null?{lon:+o.to.lon,lat:+o.to.lat}:pointOf(id,o.toRec);
  if(!id&&!to)return Promise.resolve(false);
  busy=true;addCss();
  try{loadRoads();}catch(e){}
  var html=document.documentElement;
  var wasHome=html.classList.contains('yp-home');
  var prevView=window.__ypMapView?Object.assign({},window.__ypMapView):null;
  var from=o.from&&num(o.from.lon)!=null&&num(o.from.lat)!=null?{lon:+o.from.lon,lat:+o.from.lat}:null;
  var fromCode=o.from&&o.from.id?codeOf(o.from.id):'';
  var noCard=o.kind==='rent'||o.kind==='buy',drove=false,finishFn=null,fromMarker=null;
  var m=null,marker=null,pinMarker=null,rafId=0,done=false,arrivedShown=false,skipped=false,layersOn=false;
  var root=document.createElement('div');root.id='yp-md';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Moving day');
  var code=o.toCode||codeOf(id),sub=o.toSuburb||suburbOf(id);
  var place=code?(code+(sub?', '+sub:'')):(sub||'your new home');
  root.innerHTML='<div class="md-curtain"><div class="md-road"><i></i>'+TRUCK+'</div><h2>Moving Day</h2><p>'+(from?'Packing up and heading to your new home':'Heading to your new home')+'</p></div>'+
    '<div class="md-top"><div class="md-pill"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11 12 3l9 8v9H3z" fill="'+ORANGE+'"/><rect x="10" y="13" width="4" height="7" fill="#fff"/></svg><span>Moving <b>Day</b></span></div><button type="button" class="md-skip" id="yp-md-skip">Skip</button></div>'+
    '<div class="md-foot"><small>Moving to</small><b id="yp-md-to"></b><span id="yp-md-from"></span><div class="md-bar"><i id="yp-md-bar"></i></div></div>'+
    '<div class="md-keys"><div class="md-conf" id="yp-md-conf"></div><div class="md-card"><div class="md-pic" id="yp-md-pic"></div><div class="md-keyring">'+KEYS+'</div><div class="md-body"><h2>Welcome Home</h2><p id="yp-md-msg">The keys are yours. Time to settle in.</p><div class="md-rows" id="yp-md-rows"></div><button type="button" class="hwb md-go" id="yp-md-go">Let\u2019s go</button></div></div></div>';
  document.body.appendChild(root);
  root.querySelector('#yp-md-to').textContent=place;
  root.querySelector('#yp-md-from').textContent=fromCode?('Leaving '+fromCode):(from?'Leaving your old home':'Arriving from out of town');
  var rows=root.querySelector('#yp-md-rows');
  function row(l,v){var d=document.createElement('div');d.className='md-row';var b=document.createElement('b');b.textContent=l;var s=document.createElement('span');s.textContent=v;d.append(b,s);rows.appendChild(d);}
  row('Your new home',code||'Your new place');if(sub)row('Suburb',sub);
  var G0=g();if(G0&&G0.week!=null)row('Moved in',(typeof ypGameWeekLabel==='function'?ypGameWeekLabel(G0.week|0):('Week '+(G0.week|0))));
  /* house picture, same pictures the cards use */
  try{
    var src='';var rr=o.toRec||{};
    var sf=fn('ypFeedHouseSrc');if(sf&&id){src=sf({id:id,footprintId:id,geometry:rr.geometry,feature:o.feature});}
    var rp=fn('ypRentPicSrc');if(rp&&id){src=rp(id,src)||src;}
    if(src){var hi=fn('ypHouseImg');var im=hi?hi(src,id):Object.assign(document.createElement('img'),{src:src,alt:''});im.loading='eager';root.querySelector('#yp-md-pic').appendChild(im);}
  }catch(e){}
  var goBtn=root.querySelector('#yp-md-go');
  var skipBtn=root.querySelector('#yp-md-skip');

  function confetti(){
    confettiOn(root.querySelector('#yp-md-conf'));
  }
  function showArrived(){
    if(arrivedShown)return;arrivedShown=true;
    if(noCard){
      /* rental: the existing keys step is the keys moment, so go straight to it */
      if(!drove||skipped){if(finishFn)finishFn();return;}
      var ft=root.querySelector('.md-foot small');if(ft)ft.textContent='You have arrived';
      var bb=root.querySelector('#yp-md-bar');if(bb)bb.style.width='100%';
      skipBtn.disabled=true;
      setTimeout(function(){if(finishFn)finishFn();},1500);
      return;
    }
    root.classList.add('arrived');root.classList.remove('drive');
    var cur=root.querySelector('.md-curtain');if(cur)cur.classList.add('off');
    setTimeout(confetti,950);
    skipBtn.disabled=true;
  }
  function cleanup(){
    if(rafId)cancelAnimationFrame(rafId);
    try{if(marker)marker.remove();if(pinMarker)pinMarker.remove();if(fromMarker)fromMarker.remove();}catch(e){}
    try{if(m&&layersOn){if(m.getLayer('yp-md-trail'))m.removeLayer('yp-md-trail');if(m.getLayer('yp-md-route-top'))m.removeLayer('yp-md-route-top');if(m.getLayer('yp-md-route-case'))m.removeLayer('yp-md-route-case');if(m.getSource('yp-md-route'))m.removeSource('yp-md-route');if(m.getSource('yp-md-trail'))m.removeSource('yp-md-trail');}}catch(e){}
    html.classList.remove('yp-md');
    try{if(m&&m.resize)m.resize();}catch(e){}
    if(prevView)window.__ypMapView=prevView;
    if(wasHome){var uh=fn('ypUseHome');if(uh){try{uh();}catch(e){}}}
  }
  return new Promise(function(resolve){
    function finish(){
      if(done)return;done=true;
      root.classList.add('out');
      setTimeout(function(){cleanup();root.remove();busy=false;try{document.dispatchEvent(new CustomEvent('yp-moving-day-done',{detail:{id:id}}));}catch(e){}resolve(true);},380);
    }
    finishFn=finish;
    goBtn.addEventListener('click',finish);
    skipBtn.addEventListener('click',function(){skipped=true;if(rafId)cancelAnimationFrame(rafId);showArrived();});
    root.addEventListener('touchmove',function(e){e.preventDefault();},{passive:false});
    (async function run(){
      try{
        if(!to||reduced()){showArrived();return;}
        /* open the map only now, the same way the Map button does */
        var use=fn('ypUseMap');
        if(!use){showArrived();return;}
        var ready=false;
        try{await Promise.race([use(),sleep(9000)]);}catch(e){}
        m=mapObj();
        if(!m||!window.maplibregl){showArrived();return;}
        html.classList.add('yp-md');
        try{m.resize();}catch(e){}
        await sleep(140);try{m.resize();}catch(e){}
        ready=await waitFor(function(){return m.isStyleLoaded&&m.isStyleLoaded();},7000);
        if(!ready||skipped){showArrived();return;}
        var start=(from&&num(from.lon)!=null&&num(from.lat)!=null)?from:edgeStart(to,id);
        var P=null;
        try{
          var roads=await Promise.race([loadRoads(),sleep(5000)]);
          if(roads)P=roadRoute(start,to);
        }catch(e){P=null;}
        if(!P)P=buildPath(start,to,id);
        try{window.__mdRoute={road:!!P.road,len:Math.round(P.len),dist:Math.round(P.dist),pts:P.pts.length,snapA:P.snapA,snapB:P.snapB,ms:P.ms,from:start,to:to,coords:P.pts};}catch(e){}
        if(P.dist<25){showArrived();return;}
        /* route line */
        var coords=P.pts;
        var firstSymbol=null;try{var ls=m.getStyle().layers||[];var f=ls.find(function(l){return l.type==='symbol';});firstSymbol=f?f.id:null;}catch(e){}
        m.addSource('yp-md-route',{type:'geojson',data:{type:'Feature',geometry:{type:'LineString',coordinates:coords}}});
        m.addSource('yp-md-trail',{type:'geojson',data:{type:'Feature',geometry:{type:'LineString',coordinates:[coords[0],coords[0]]}}});
        m.addLayer({id:'yp-md-route-case',type:'line',source:'yp-md-route',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#ffffff','line-width':['interpolate',['linear'],['zoom'],11,6,17,12],'line-opacity':.95}},firstSymbol||undefined);
        m.addLayer({id:'yp-md-route-top',type:'line',source:'yp-md-route',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':BLUE,'line-width':['interpolate',['linear'],['zoom'],11,3,17,6],'line-dasharray':[1.2,1.6]}},firstSymbol||undefined);
        m.addLayer({id:'yp-md-trail',type:'line',source:'yp-md-trail',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':ORANGE,'line-width':['interpolate',['linear'],['zoom'],11,4,17,8]}},firstSymbol||undefined);
        layersOn=true;
        /* camera: dive in at the old home */
        var VW=window.innerWidth||430,VH=window.innerHeight||900;
        var padT=112,padB=250,padS=64;
        function mx(lon){return (lon+180)/360;}
        function my(lat){var q=Math.sin(lat*Math.PI/180);return .5-Math.log((1+q)/(1-q))/(4*Math.PI);}
        function ilat(y){return Math.atan(Math.sinh(Math.PI*(1-2*y)))*180/Math.PI;}
        var fz=Math.min(Math.log2(Math.max(60,VW-2*padS)/(512*Math.max(1e-9,Math.abs(mx(start.lon)-mx(to.lon))))),Math.log2(Math.max(60,VH-padT-padB)/(512*Math.max(1e-9,Math.abs(my(start.lat)-my(to.lat))))));
        var still=fz>=15;
        var zBase=still?Math.min(16.2,fz):15.4;
        var zEnd=still?Math.min(17.2,zBase+0.9):17.2;
        var mid={lon:(start.lon+to.lon)/2,lat:(start.lat+to.lat)/2};
        /* put a point in the middle of the free space between the top pill and the bottom card */
        function aim(lon,lat,z){var k=((padB-padT)/2)/(512*Math.pow(2,z));return [lon,ilat(my(lat)+k)];}
        /* warm the wide view first so the streets are already drawn when the truck pulls out */
        var tw0=performance.now();
        m.jumpTo({center:aim(still?mid.lon:coords[0][0],still?mid.lat:coords[0][1],zBase),zoom:zBase});
        await Promise.race([new Promise(function(r){m.once('idle',r);}),sleep(1600)]);
        if(skipped){showArrived();return;}
        m.jumpTo({center:aim(coords[0][0],coords[0][1],16.9),zoom:16.9});
        await Promise.race([new Promise(function(r){m.once('idle',r);}),sleep(1600)]);
        window.__mdWarm=Math.round(performance.now()-tw0);
        if(skipped){showArrived();return;}
        /* truck + pin */
        var el=document.createElement('div');el.className='yp-md-truck';el.innerHTML=TRUCK;
        marker=new maplibregl.Marker({element:el,anchor:'center',offset:[0,-8]}).setLngLat(coords[0]).addTo(m);
        var pe=document.createElement('div');pe.className='yp-md-pin';pe.innerHTML=PIN;
        pinMarker=new maplibregl.Marker({element:pe,anchor:'bottom'}).setLngLat([to.lon,to.lat]).addTo(m);
        pe.style.opacity='0';
        if(from){var fe=document.createElement('div');fe.className='yp-md-from';fe.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11 12 3l9 8v9H3z" fill="'+NAVY+'"/><rect x="10" y="13" width="4" height="7" fill="#fff"/></svg>';fromMarker=new maplibregl.Marker({element:fe,anchor:'center'}).setLngLat(coords[0]).addTo(m);}
        drove=true;
        root.classList.add('drive');
        root.querySelector('.md-curtain').classList.add('off');
        await sleep(450);
        if(skipped){showArrived();return;}
        var dur=Math.max(4200,Math.min(6800,4200+620*Math.log2(Math.max(P.dist,300)/300)));
        var t0=performance.now(),lastPuff=0,lastTrail=0,facing=1;
        var bar=root.querySelector('#yp-md-bar');
        var trailSrc=m.getSource('yp-md-trail');
        function frame(now){
          if(done||skipped)return;
          var t=Math.min(1,(now-t0)/dur);var f=ease(t);
          var p=pathAt(P,f);
          marker.setLngLat([p.lon,p.lat]);
          var zoom,cl=p.lon,ct=p.lat;
          if(t<.22)zoom=16.9+(zBase-16.9)*ease(t/.22);else if(t>.8)zoom=zBase+(zEnd-zBase)*ease((t-.8)/.2);else zoom=zBase;
          if(!still){cl=p.lon;ct=p.lat;}
          if(still){
            var e0=t<.22?ease(t/.22):1;cl=coords[0][0]+(mid.lon-coords[0][0])*e0;ct=coords[0][1]+(mid.lat-coords[0][1])*e0;
            if(t>.8){var e1=ease((t-.8)/.2)*.8;cl+=(to.lon-cl)*e1;ct+=(to.lat-ct)*e1;}
          }
          m.jumpTo({center:aim(cl,ct,zoom),zoom:zoom});
          /* face the way we are going */
          var q=pathAt(P,Math.min(1,f+0.04));var sx=m.project([q.lon,q.lat]).x-m.project([p.lon,p.lat]).x;
          if(Math.abs(sx)>1.5){var nf=sx<0?-1:1;if(nf!==facing){facing=nf;el.classList.toggle('l',facing<0);}}
          if(now-lastTrail>60||t>=1){lastTrail=now;var tc=P.pts.slice(0,p.i+1);tc.push([p.lon,p.lat]);try{trailSrc.setData({type:'Feature',geometry:{type:'LineString',coordinates:tc.length>1?tc:[tc[0],tc[0]]}});}catch(e){}}
          if(bar)bar.style.width=Math.round(f*100)+'%';
          if(t<.96&&now-lastPuff>170){lastPuff=now;var pf=document.createElement('i');pf.className='yp-md-puff';pf.style.setProperty('--dx',(facing<0?18:-18)+'px');pf.style.left=(facing<0?'86':'8')+'px';pf.style.top='50px';el.appendChild(pf);setTimeout(function(){pf.remove();},800);}
          if(t>.7)pe.style.opacity='1';
          if(t<1){rafId=requestAnimationFrame(frame);}else{el.classList.add('park');setTimeout(function(){if(!done)showArrived();},650);}
        }
        rafId=requestAnimationFrame(frame);
      }catch(e){
        try{console.warn('moving day',e);}catch(_e){}
        showArrived();
      }
    })();
  });
}

/* ---------- hooks ---------- */
function mark(rec,saveFn){try{rec.movingSeen=1;if(saveFn)saveFn(rec);}catch(e){}}
function fromOf(h){return h&&h.lon!=null?{id:h.id,lon:h.lon,lat:h.lat}:(h?{id:h.id}:null);}

var wrapped={};
function once(name){if(wrapped[name]||typeof window[name]!=='function')return false;wrapped[name]=1;return true;}
function install(){
  /* remember where the player is moving FROM, while they still live there */
  var sl=once('ypSignLease')?fn('ypSignLease'):null;
  if(sl)window.ypSignLease=function(id,months){
    var h=null;try{h=currentHome();}catch(e){}
    var r=sl.apply(this,arguments);
    try{if(r&&r.ok&&h){var rs=fn('ypReadStock'),ws=fn('ypWriteStock');var s=rs();var x=(s.rentals||[]).find(function(y){return y&&y.id===id;});if(x&&h.id!==(x.footprintId||x.id)){x.mdFrom=fromOf(h);ws(s);}}}catch(e){}
    return r;
  };
  var mi=once('ypMoveInAsOwner')?fn('ypMoveInAsOwner'):null;
  if(mi)window.ypMoveInAsOwner=function(rec,store){
    var h=null;try{h=currentHome(rec&&rec.id);}catch(e){}
    try{if(rec&&h&&h.id!==rec.id)rec.mdFrom=fromOf(h);}catch(e){}
    return mi.apply(this,arguments);
  };
  /* 1 rental: keys step */
  var ors=once('ypOpenRentStep')?fn('ypOpenRentStep'):null;
  if(ors)window.ypOpenRentStep=function(id,step,note){
    if(step==='keys'&&!busy){
      try{
        var rf=fn('ypRentFor'),r=rf?rf(id):null;
        if(r&&r.status==='active'&&!r.movingSeen){
          var rs=fn('ypReadStock'),ws=fn('ypWriteStock');var s=rs();var x=(s.rentals||[]).find(function(y){return y&&y.id===id;});
          if(x){x.movingSeen=1;ws(s);}
          var self=this,args=arguments;
          play({toId:r.footprintId||r.id,toRec:r,to:(num(r.lon)!=null?{lon:r.lon,lat:r.lat}:null),from:r.mdFrom||null,kind:'rent'}).then(function(){keysFlourish('rent');ors.apply(self,args);},function(){ors.apply(self,args);});
          return;
        }
      }catch(e){}
    }
    return ors.apply(this,arguments);
  };
  /* 2 bought home, settled and moving in */
  var osp=once('ypOpenSettlePopup')?fn('ypOpenSettlePopup'):null;
  if(osp)window.ypOpenSettlePopup=function(kind,id){
    if(kind!=='sell'&&!busy){
      try{
        var bf=fn('ypBuyFor'),rec=bf?bf(id):null;
        if(rec&&rec.status==='owned'&&rec.intent==='live'&&!rec.settlePopupSeen&&!rec.movingSeen){
          var sv=fn('ypSaveBuy');mark(rec,sv);
          var self=this,args=arguments;
          play({toId:rec.id,toRec:rec,from:rec.mdFrom||null,kind:'buy'}).then(function(){keysFlourish('buy');osp.apply(self,args);},function(){osp.apply(self,args);});
          return;
        }
      }catch(e){}
    }
    return osp.apply(this,arguments);
  };
  /* 3 4 5 6: moves chosen from a button; run first, play after when the home changed */
  function after(name,pick){
    if(!once(name))return;var o=fn(name);if(!o)return;
    window[name]=function(){
      var before='',h=null;
      try{h=currentHome();before=h?String(h.id):'';}catch(e){}
      var r=o.apply(this,arguments);
      try{
        var now=currentHome();
        var nid=pick?pick.apply(null,arguments):(now&&now.id);
        if(now&&String(now.id)!==before&&(!nid||String(now.id)===String(nid)||true)){
          var tid=now.id;var rec=recOfHome(tid);
          if(!busy)setTimeout(function(){play({toId:tid,toRec:rec,to:now.lon!=null?{lon:now.lon,lat:now.lat}:null,from:fromOf(h),kind:name});},350);
        }
      }catch(e){}
      return r;
    };
  }
  after('ypApplyLiveChoice');after('setOcc');after('liveHere');after('roomMoveIn');
}
window.YPMovingDay={play:play,busy:function(){return busy;},currentHome:currentHome,_path:buildPath,_loadRoads:loadRoads,_roadRoute:roadRoute,_graph:function(){return RG;}};
var hooked={};
var _fn=fn;
install();
window.addEventListener('load',function(){install();});
})();
