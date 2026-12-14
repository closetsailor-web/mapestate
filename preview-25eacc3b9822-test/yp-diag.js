/* Temporary screen-size info box: home screen app only. Remove once the gap is fixed. */
(function(){
  var sa = window.navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
  if (!sa) return;
  function probe(css){ var d=document.createElement('div'); d.style.cssText='position:fixed;left:0;top:0;width:1px;visibility:hidden;pointer-events:none;'+css; document.body.appendChild(d); var r=d.getBoundingClientRect(); var cs=getComputedStyle(d); d.remove(); return {h:Math.round(r.height), pt:cs.paddingTop, pb:cs.paddingBottom}; }
  function show(){
    var old=document.getElementById('yp-diag'); if(old) old.remove();
    var vv=window.visualViewport, br=document.body.getBoundingClientRect(), hr=document.documentElement.getBoundingClientRect();
    var safe={pt:probe('height:0;box-sizing:content-box;padding-top:env(safe-area-inset-top,0px)').h+'px', pb:probe('height:0;box-sizing:content-box;padding-bottom:env(safe-area-inset-bottom,0px)').h+'px'};
    var nav=null, el=document.elementFromPoint(innerWidth/2, innerHeight-30); while(el&&el!==document.body){ if(!nav&&getComputedStyle(el).position==='fixed'&&el.getBoundingClientRect().height<innerHeight*0.5){nav=el;} el=el.parentElement; } var nr=nav?nav.getBoundingClientRect():null;
    var rows=[
      ['Screen', screen.width+' x '+screen.height],
      ['Window', innerWidth+' x '+innerHeight],
      ['Visible', vv?(Math.round(vv.width)+' x '+Math.round(vv.height)+' top '+Math.round(vv.offsetTop)):'n/a'],
      ['Doc', document.documentElement.clientHeight],
      ['100dvh', probe('height:100dvh').h],
      ['100vh', probe('height:100vh').h],
      ['100svh', probe('height:100svh').h],
      ['100lvh', probe('height:100lvh').h],
      ['Safe top', safe.pt],
      ['Safe bottom', safe.pb],
      ['Page', 'top '+Math.round(br.top)+' bottom '+Math.round(br.bottom)+' h '+Math.round(br.height)],
      ['Html', 'top '+Math.round(hr.top)+' bottom '+Math.round(hr.bottom)],
      ['Menu', nr?('top '+Math.round(nr.top)+' bottom '+Math.round(nr.bottom)):'n/a'],
      ['--vvh', getComputedStyle(document.documentElement).getPropertyValue('--vvh')||'none'],
      ['Mode', (navigator.standalone===true?'standalone':'')+' '+(matchMedia('(display-mode: standalone)').matches?'display-standalone':'')],
      ['Top edge', (function(){try{var st=document.getElementById('yp-topedge'),pe=st&&st.style.pointerEvents;if(st)st.style.pointerEvents='auto';var e=document.elementFromPoint(innerWidth/2,4);if(st)st.style.pointerEvents=pe||'';var c=e,n=0,o=[];while(c&&c!==document.documentElement&&n++<8){var cs=getComputedStyle(c);o.push((c.id?'#'+c.id:c.tagName.toLowerCase())+' '+cs.position+' '+cs.backgroundColor.replace(/ /g,'')+(cs.backdropFilter&&cs.backdropFilter!=='none'?' BLUR':''));if(cs.position==='fixed'||cs.position==='sticky')break;c=c.parentElement;}return o.join(' > ');}catch(x){return 'err';}})()],
      ['Strip h', (function(){var s=document.getElementById('yp-topedge');return s?Math.round(s.getBoundingClientRect().height)+' '+getComputedStyle(s).display:'none';})()],
      ['Fullscreen', matchMedia('(display-mode: fullscreen)').matches?'yes':'no'],
      ['Heights seen', (window.__ypVH||[]).join(' > ')||'n/a'],
      ['Html pos', getComputedStyle(document.documentElement).position+' h '+Math.round(document.documentElement.scrollHeight)],
      ['Html h', Math.round(document.documentElement.getBoundingClientRect().height)],
      ['--navb', getComputedStyle(document.documentElement).getPropertyValue('--navb')||'none'],
      ['Status bar', [].map.call(document.querySelectorAll('meta[name=apple-mobile-web-app-status-bar-style]'),function(m){return m.content;}).join(', ')||'none'],
      ['iOS', ((navigator.userAgent.match(/OS (\d+)_(\d+)/)||[]).slice(1).join('.'))||'?'],
      ['Build', window.YP_BUILD||'?']
    ];
    var box=document.createElement('div'); box.id='yp-diag';
    box.style.cssText='position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:2147483647;background:#fff;color:#14213d;border:2px solid #0a3a8c;border-radius:16px;padding:12px 14px;font:400 13px/1.45 Inter,system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.25);width:280px;';
    box.innerHTML='<div style="font-weight:700;font-size:15px;margin-bottom:6px">Screen Info</div>'+rows.map(function(r){return '<div style="display:flex;justify-content:space-between;gap:8px"><span>'+r[0]+'</span><b>'+r[1]+'</b></div>';}).join('')+'<button type="button" style="margin-top:10px;width:100%;height:40px;border:0;border-radius:12px;background:#0a3a8c;color:#fff;font:600 15px Inter,system-ui,sans-serif">Close</button>';
    box.querySelector('button').onclick=function(){box.remove();};
    document.body.appendChild(box);
  }
  window.ypDiagShow=show;
  function go(){setTimeout(show,1500);setTimeout(function(){if(document.getElementById('yp-diag'))show();},5000);} /* second read after iOS has had time to grow the window */
  if (document.readyState==='complete') go(); else addEventListener('load',go);
})();
