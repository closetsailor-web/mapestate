/* Pull to refresh. Pull down on a scrolling screen that is already at the top, past 70px, and let go:
   the live settings and property fixes are fetched again (yp-cloud.js) and the screen on show is drawn again.
   A player's own progress is kept on the device, so it is not touched. Not used on the map, in inputs or on range sliders. */
(function(){
'use strict';
var PANELS='#yp-feed,#yp-listings,#yp-rent-list,#yp-sale-detail,#yp-rent-detail,#yp-history,#yp-history-detail,#yp-pending,#yp-coin-shop,#yp-living,#yp-apply-review';
var SKIP='input,select,textarea,[contenteditable],#map,.maplibregl-map,.leaflet-container,#sheet,#drawer';
var PULL=70, MIN_SHOW=700;
var st=null, busy=false, box=null, dot=null;

function scroller(el){
  while(el&&el!==document.body&&el!==document.documentElement){
    if(el.nodeType===1){var s=getComputedStyle(el),oy=s.overflowY||s.overflow;if(oy==='auto'||oy==='scroll'||oy==='overlay')return el;}
    el=el.parentElement;
  }
  return null;
}
function mount(sc){
  if(!box){box=document.createElement('div');box.id='yp-ptr';box.setAttribute('aria-hidden','true');dot=document.createElement('div');dot.className='yp-ptr-dot';box.appendChild(dot);document.body.appendChild(box);}
  var r=sc.getBoundingClientRect();box.style.top=r.top+'px';box.style.display='block';return box;
}
function place(dy,spin){
  var k=Math.min(dy,PULL)/PULL;
  dot.style.transform='translateY('+Math.round(-48+k*56)+'px) rotate('+Math.round(dy*4)+'deg)';
  dot.style.opacity=String(Math.min(1,k*1.5));
  box.classList.toggle('yp-ptr-spin',!!spin);
}
function hide(){
  if(!box)return;
  dot.style.transition='transform .2s,opacity .2s';dot.style.transform='translateY(-48px)';dot.style.opacity='0';
  setTimeout(function(){if(box&&!busy){box.style.display='none';box.classList.remove('yp-ptr-spin');dot.style.transition='';}},220);
}
function fixKeys(){try{return typeof ypuFixes==='function'?Object.keys(ypuFixes().b):[];}catch(e){return [];}}
function visible(id){var e=document.getElementById(id);return !!(e&&e.getClientRects().length);}
function redraw(){
  try{
    var feed=document.getElementById('yp-feed');if(feed)feed.dataset.key='';
    if(typeof ypSyncFeed==='function')ypSyncFeed();
    if(visible('yp-listings')&&typeof ypRenderListingsScreen==='function')ypRenderListingsScreen();
    if(visible('yp-rent-list')&&typeof ypRunSearch==='function')ypRunSearch();
  }catch(e){console.warn('refresh',e);}
}
function refresh(){
  busy=true;place(PULL,true);
  var keys=fixKeys(), t0=Date.now();
  var load=Promise.all([typeof window.ypCloudRefresh==='function'?window.ypCloudRefresh():Promise.resolve(),typeof window.ypMktRefreshCloud==='function'?window.ypMktRefreshCloud():Promise.resolve()]);
  Promise.resolve(load).catch(function(){}).then(function(){
    /* put back every building that had a fix or has one now, so removed fixes drop away too */
    try{if(typeof ypuApplyFix==='function')fixKeys().concat(keys).filter(function(k,i,a){return a.indexOf(k)===i;}).forEach(ypuApplyFix);}catch(e){console.warn('refresh fixes',e);}
    redraw();
    setTimeout(function(){busy=false;hide();},Math.max(0,MIN_SHOW-(Date.now()-t0)));
  });
}

document.addEventListener('touchstart',function(e){
  st=null;if(busy||e.touches.length!==1||!e.target.closest)return;
  if(e.target.closest(SKIP))return;
  var sc=scroller(e.target);if(!sc||!sc.closest(PANELS)||sc.scrollTop>0)return;
  st={y:e.touches[0].clientY,x:e.touches[0].clientX,sc:sc,dy:0,on:false};
},{passive:true});
document.addEventListener('touchmove',function(e){
  if(!st)return;
  var t=e.touches[0],dy=t.clientY-st.y;
  if(e.touches.length!==1||st.sc.scrollTop>0||dy<=0&&!st.on||Math.abs(t.clientX-st.x)>Math.abs(dy)&&!st.on){st=null;hide();return;}
  st.dy=Math.max(0,dy);
  if(!st.on&&st.dy<8)return;
  if(!st.on){st.on=true;mount(st.sc);}
  place(st.dy,false);
},{passive:true});
function end(go){var s=st;st=null;if(!s||!s.on)return;if(go&&s.dy>=PULL)refresh();else hide();}
document.addEventListener('touchend',function(){end(true);},{passive:true});
document.addEventListener('touchcancel',function(){end(false);},{passive:true});
})();
