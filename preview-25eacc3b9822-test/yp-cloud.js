/* Your Plot cloud (phase 1): player accounts, cloud saves, live settings and property fixes from Supabase.
   Signed-out play is unchanged: the save stays in this browser only. Sign-in is offered in Settings > Account and on the welcome screens (Create Account / Log In), never forced.
   Only the publishable key is here; it is safe in client code. Row Level Security lets each player read and write only their own save.
   Loaded before the main app script so it can note the local save time before the app saves again. */
(function(){
'use strict';
var SB_URL='https://spngguzrgfvjorvszpui.supabase.co';
var SB_KEY='sb_publishable_4YGymxrMm6W-x3bRGEdwow_-s79x0Rw';
var LIB='vendor/supabase-js-2.120.0.min.js';
/* Bot blocker (Cloudflare Turnstile). Off while this is empty. To switch on: paste the Turnstile site key here (it is public and safe in client code),
   then turn on Captcha (Turnstile) in Supabase with the secret key. Sign up, log in, password reset and Resend Code then carry the check. */
var TURNSTILE_SITE_KEY='0x4AAAAAAGs-UMYrVDDnyCNt';
var AUTH_KEY='yp.cloud.auth', META_KEY='yp.cloud.v1', SET_CACHE='yp.cloudSettings.v1', FIX_CACHE='yp.cloudFixes.v1';
/* Keys that are not part of a player's save: backups, admin-only data, sign-in tokens and boot flags. */
var EXCL=/^(fe\.backup\.|yp\.settings\.v1$|yp\.propertyFixes\.v1$|yp\.cloud|yp-admin$|yp\.boot\.|yp\.glReloadAt$|sb-|mt\.sid$)/;
var IN_FRAME=false;try{IN_FRAME=window.parent!==window;}catch(e){IN_FRAME=true;}
var FRESH=!!window.__ypPreviewFresh||!!window.__ypFreshTest;
function rj(k){try{return JSON.parse(localStorage.getItem(k)||'null');}catch(e){return null;}}
function wj(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true;}catch(e){return false;}}
var boot=rj('fe.global')||{};
var C={bootLast:+boot.last||0,bootStarted:!!boot.started,sb:null,user:null,status:'',lastUpload:0,lastHash:'',busy:false,conflict:null,timer:0,synced:false,cloudLast:0};
var meta=rj(META_KEY)||{};if(!meta.device){meta.device=(crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random().toString(16).slice(2));wj(META_KEY,meta);}
window.ypCloud=C;

/* ---------- live settings and property fixes (public, read-only for players) ---------- */
function rest(path,opt){opt=opt||{};var h=Object.assign({apikey:SB_KEY,Authorization:'Bearer '+(opt.token||SB_KEY)},opt.headers||{});return fetch(SB_URL+'/rest/v1/'+path,Object.assign({},opt,{headers:h}));}
function withTimeout(p,ms){return Promise.race([p,new Promise(function(res){setTimeout(function(){res(null);},ms);})]);}
window.ypCloudSettingsCache=function(){var o=rj(SET_CACHE);return o&&o.values&&typeof o.values==='object'?o.values:{};};
window.ypCloudSetSettingsCache=function(values){wj(SET_CACHE,{v:1,values:values||{},at:Date.now()});};
window.ypCloudFixesCache=function(){var o=rj(FIX_CACHE);return o&&o.data&&typeof o.data==='object'?{v:1,b:o.data.b||{},beds:o.data.beds||{}}:{v:1,b:{},beds:{}};};
window.ypCloudSetFixesCache=function(data){wj(FIX_CACHE,{v:1,data:{v:1,b:(data&&data.b)||{},beds:(data&&data.beds)||{}},at:Date.now()});};
window.ypCloudSettingsP=withTimeout(rest('app_settings?id=eq.1&select=values').then(function(r){return r.ok?r.json():null;}).then(function(j){if(j&&j[0])window.ypCloudSetSettingsCache(j[0].values||{});}).catch(function(){}),5000);
window.ypCloudFixesP=withTimeout(rest('property_fixes?id=eq.1&select=data').then(function(r){return r.ok?r.json():null;}).then(function(j){if(j&&j[0])window.ypCloudSetFixesCache(j[0].data||{});}).catch(function(){}),4000);

/* ---------- save snapshot ---------- */
function snapshot(){var keys={};try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k==null||EXCL.test(k))continue;keys[k]=localStorage.getItem(k);}}catch(e){}return {v:1,keys:keys,dev:devName()};}
function devName(){var u=navigator.userAgent||'';if(/iPhone/.test(u))return 'iPhone';if(/iPad/.test(u)||(/Macintosh/.test(u)&&navigator.maxTouchPoints>1))return 'iPad';if(/Android/.test(u))return /Mobile/.test(u)?'Android Phone':'Android Tablet';if(/Macintosh|Mac OS X/.test(u))return 'Mac';if(/Windows/.test(u))return 'Windows Computer';return 'Computer';}
function hashOf(data){var s=JSON.stringify(data).replace(/\\"last\\":\d+/g,'');var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0).toString(16)+':'+s.length;}
function gNow(){try{return typeof G!=='undefined'&&G?G:null;}catch(e){return null;}}
function summary(){try{return typeof ypAdminPlayerData==='function'?ypAdminPlayerData():null;}catch(e){return null;}}
function row(data){var g=gNow()||{};return {user_id:C.user.id,data:data,summary:summary(),sim_week:g.week|0,client_last:+g.last||0,device_id:meta.device,app_version:String(window.YP_BUILD||'')};}

/* ---------- client ---------- */
var libP=null;
function loadLib(){if(window.supabase&&window.supabase.createClient)return Promise.resolve();if(libP)return libP;libP=new Promise(function(res,rej){var s=document.createElement('script');s.src=LIB;s.async=true;s.onload=function(){res();};s.onerror=function(){libP=null;rej(new Error('Could not load sign-in'));};document.head.appendChild(s);});return libP;}
function client(){return loadLib().then(function(){if(!C.sb)C.sb=window.supabase.createClient(SB_URL,SB_KEY,{auth:{storageKey:AUTH_KEY,persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});return C.sb;});}
var tsP=null;
function tsLoad(){if(window.turnstile)return Promise.resolve();if(tsP)return tsP;tsP=new Promise(function(res,rej){var s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';s.async=true;s.onload=function(){res();};s.onerror=function(){tsP=null;rej(new Error('The bot check could not load. Check your connection.'));};document.head.appendChild(s);});return tsP;}
/* Resolves with a one-time Turnstile token, or undefined while the bot blocker is off. The check is invisible unless Cloudflare needs a tap. */
function captcha(){if(!TURNSTILE_SITE_KEY)return Promise.resolve(undefined);return tsLoad().then(function(){return new Promise(function(res,rej){
 var box=document.createElement('div');box.id='ypc-ts';box.style.cssText='position:fixed;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:20000';document.body.appendChild(box);var id=null;
 var end=function(){setTimeout(function(){try{if(id!=null)window.turnstile.remove(id);}catch(e){}box.remove();},0);};
 id=window.turnstile.render(box,{sitekey:TURNSTILE_SITE_KEY,appearance:'interaction-only',callback:function(t){end();res(t);},'error-callback':function(){end();rej(new Error('The bot check did not pass. Try again.'));},'expired-callback':function(){end();rej(new Error('The bot check timed out. Try again.'));}});});});}
function hasStoredSession(){try{return !!localStorage.getItem(AUTH_KEY);}catch(e){return false;}}

/* ---------- sync ---------- */
function setStatus(t){C.status=t;var el=document.getElementById('ypc-status');if(el)el.textContent=t;}
function upload(force){if(!C.user||!C.sb||IN_FRAME||FRESH)return Promise.resolve(false);if(C.busy||C.conflict||!C.synced||C.restoring||window.NOSAVE)return Promise.resolve(false);var g=gNow();if(!g||!g.started)return Promise.resolve(false);
 var data=snapshot();var h=hashOf(data);if(!force&&h===C.lastHash)return Promise.resolve(true);C.busy=true;var rw=row(data),lastNow=+g.last||0;
 var put=function(){return C.sb.from('saves').upsert(rw,{onConflict:'user_id'}).then(function(r){C.busy=false;if(r.error){setStatus('Not Saved To Cloud Yet, Will Try Again');return false;}C.lastHash=h;C.lastUpload=Date.now();C.cloudLast=lastNow;meta.uid=C.user.id;meta.last=lastNow;wj(META_KEY,meta);setStatus('Saved To Cloud '+clock(C.lastUpload));return true;},function(){C.busy=false;setStatus('Offline, Saved On This Device');return false;});};
 if(force)return put();
 /* Another device may have saved since this one last synced: never overwrite it silently, let the player choose. */
 return C.sb.from('saves').select('client_last,device_id').eq('user_id',C.user.id).maybeSingle().then(function(r){var cr=r&&r.data;
  if(cr&&cr.device_id!==meta.device&&+cr.client_last!==C.cloudLast){C.busy=false;C.synced=false;return fetchRow().then(function(f){if(f&&f.data){C.conflict={cloud:f.data,local:{week:g.week|0,last:+g.last||0}};openAccount();}return false;});}
  return put();},function(){C.busy=false;setStatus('Offline, Saved On This Device');return false;});}
function clock(ms){try{return new Date(ms).toLocaleTimeString('en-AU',{hour:'numeric',minute:'2-digit'});}catch(e){return '';}}
/* Page hide: send with keepalive so the last change still reaches the cloud when the app closes (keepalive allows up to 64 KB). */
function uploadOnHide(){if(!C.user||!C.sb||IN_FRAME||FRESH||C.conflict||!C.synced||C.restoring||window.NOSAVE)return;try{if(typeof save==='function'&&!window.NOSAVE)save();}catch(e){}var g=gNow();if(!g||!g.started)return;var data=snapshot();var h=hashOf(data);if(h===C.lastHash)return;
 C.sb.auth.getSession().then(function(s){var tok=s&&s.data&&s.data.session&&s.data.session.access_token;if(!tok)return;var rw=row(data),lastNow=+g.last||0;var body=JSON.stringify(rw);var patched=!!C.cloudLast;
  (C.cloudLast?rest('saves?user_id=eq.'+encodeURIComponent(C.user.id)+'&client_last=eq.'+C.cloudLast+'&select=client_last',{method:'PATCH',token:tok,keepalive:body.length<60000,headers:{'Content-Type':'application/json',Prefer:'return=representation'},body:body}):rest('saves?on_conflict=user_id',{method:'POST',token:tok,keepalive:body.length<60000,headers:{'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'},body:body})).then(function(r){if(!r.ok)return;return (patched?r.json().then(function(rows){return !!(rows&&rows.length);}):Promise.resolve(true)).then(function(ok){if(ok){C.lastHash=h;C.lastUpload=Date.now();C.cloudLast=lastNow;meta.uid=C.user.id;meta.last=lastNow;wj(META_KEY,meta);}});}).catch(function(){});});}
/* Keep a copy of a cloud save as one of this device's 3 local backups (the app's automatic backup slots) before it is replaced. */
function stashBackup(cloudRow,reason){try{if(!cloudRow||!cloudRow.data||!cloudRow.data.keys)return;for(var i=3;i>1;i--){var p=localStorage.getItem('fe.backup.'+(i-1));if(p)localStorage.setItem('fe.backup.'+i,p);}
 var ks={};Object.keys(cloudRow.data.keys).forEach(function(k){if(k.indexOf('fe.')===0&&k.indexOf('fe.backup.')!==0)ks[k]=cloudRow.data.keys[k];});
 localStorage.setItem('fe.backup.1',JSON.stringify({t:+cloudRow.client_last||Date.now(),v:1,keys:ks,reason:reason}));}catch(e){}}
function restore(cloudRow){C.restoring=true;try{if(typeof backupNow==='function')backupNow('before cloud save');}catch(e){}
 window.NOSAVE=1;try{NOSAVE=1;}catch(e){}window.onbeforeunload=null;var keys=(cloudRow.data&&cloudRow.data.keys)||{};
 var drop=[];for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k!=null&&!EXCL.test(k))drop.push(k);}drop.forEach(function(k){localStorage.removeItem(k);});
 Object.keys(keys).forEach(function(k){if(!EXCL.test(k)&&keys[k]!=null)localStorage.setItem(k,keys[k]);});
 meta.uid=C.user.id;meta.last=+cloudRow.client_last||0;wj(META_KEY,meta);
 try{sessionStorage.setItem('yp.cloud.restored','1');}catch(e){}location.reload();}
function fetchRow(){return C.sb.from('saves').select('data,client_last,sim_week,device_id,updated_at').eq('user_id',C.user.id).maybeSingle();}
/* mode 'boot': same account as last time on this device, newest save wins automatically.
   mode 'signin': a fresh sign-in. No cloud save: upload this device's save. Cloud save and an unstarted device: use the cloud save.
   Both have progress and they differ: the player picks (newest is marked). */
function syncDown(mode){return fetchRow().then(function(r){if(r.error){setStatus('Offline, Saved On This Device');return;}var cr=r.data;var g=gNow();if(!g)return;var started=!!g.started;
 if(!cr){C.synced=true;C.cloudLast=0;return upload(true);}
 C.cloudLast=+cr.client_last||0;
 var localLast=mode==='boot'?C.bootLast:(+(g&&g.last)||0);
 /* 1. This device has no started save: safe to take the cloud save. */
 if(!started){C.synced=true;return restore(cr);}
 /* 2. Same save as the cloud, or this device wrote the cloud copy itself (or has not seen any other device since): upload as normal. */
 if(+cr.client_last===localLast||((cr.device_id===meta.device||(mode==='boot'&&+cr.client_last===+meta.last&&meta.uid===C.user.id))&&localLast>=+cr.client_last)){C.synced=true;C.lastHash='';return upload(false);}
 /* 3. Both have a started save and they differ: never replace either one automatically. The player chooses. */
 C.conflict={cloud:cr,local:{week:g.week|0,last:localLast}};openAccount();
}).catch(function(){setStatus('Offline, Saved On This Device');});}
function touchProfile(){if(!C.sb||!C.user)return;C.sb.from('profiles').update({last_seen_at:new Date().toISOString()}).eq('user_id',C.user.id).then(function(){},function(){});}
function startLoop(){if(C.timer||IN_FRAME||FRESH)return;C.timer=setInterval(function(){if(document.visibilityState==='visible')upload(false);},10000);
 document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden')uploadOnHide();});window.addEventListener('pagehide',uploadOnHide);}
function waitG(){return new Promise(function(res){var t0=Date.now();(function tick(){if(gNow()||Date.now()-t0>20000)return res();setTimeout(tick,300);})();});}
function signedIn(user,mode){C.user=user;touchProfile();startLoop();return waitG().then(function(){return syncDown(mode);});}
function afterBoot(fn){if(document.readyState==='complete')setTimeout(fn,1500);else window.addEventListener('load',function(){setTimeout(fn,1500);});}
if(!IN_FRAME&&!FRESH&&hasStoredSession())afterBoot(function(){client().then(function(sb){return sb.auth.getSession();}).then(function(s){var u=s&&s.data&&s.data.session&&s.data.session.user;if(u)return signedIn(u,meta.uid===u.id?'boot':'signin');}).catch(function(){setStatus('Offline, Saved On This Device');});});


/* ---------- Password rule: one shared check, the same as the test database enforces (8+ characters, a lower case letter,
   an upper case letter, a number and one of the symbols below). Used by Create Account, New Password and the welcome screens' sign-up form. ---------- */
var PW_SYMBOLS='!@#$%^&*()_+-=[]{};\'\\:"|<>?,./`~', PW_RULE='Use upper and lower case letters, numbers and a symbol in your password.';
function pwHasSymbol(p){for(var i=0;i<p.length;i++)if(PW_SYMBOLS.indexOf(p[i])>=0)return true;return false;}
window.ypPasswordRule=function(p){p=String(p||'');if(!p)return 'Make a password.';if(p.length<8)return 'Your password needs 8 or more characters.';if(!/[a-z]/.test(p)||!/[A-Z]/.test(p)||!/\d/.test(p)||!pwHasSymbol(p))return PW_RULE;return '';};
/* ---------- Account sheet (Settings > Account) ---------- */
function esc2(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function msg(t){var el=document.getElementById('ypc-msg');if(el)el.textContent=t||'';}
function when(ms){try{return new Date(ms).toLocaleString('en-AU',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'});}catch(e){return '';}}
var INP='width:100%;box-sizing:border-box;font-size:16px;padding:12px;margin:0 0 10px;border-radius:10px';
function openAccount(){if(typeof UI==='undefined'||!UI||typeof UI.open!=='function')return;var I=typeof ic==='function'?ic('user')+' ':'';
 var inp=INP;
 if(!C.user){UI.open('<h2>'+I+'Account</h2><div class="sub">Sign in to keep your save in the cloud and carry on from any device. Your Plot still works on this device without an account.</div>'+
  '<form id="ypc-form" onsubmit="event.preventDefault();ypCloudSignIn()"><input id="ypc-email" type="email" autocomplete="email" placeholder="Email" style="'+inp+'"><input id="ypc-pass" type="password" autocomplete="current-password" placeholder="Password, 8+ Letters, Numbers And A Symbol" minlength="8" style="'+inp+'">'+
  '<button type="submit" class="btn buy" id="ypc-signin">Sign In</button><button type="button" class="btn sec" id="ypc-signup" onclick="ypCloudSignUp()">Create Account</button></form><p id="ypc-msg" class="sub" role="alert"></p>');UI.el.style.zIndex=document.getElementById("flow")?10000:60;return;}
 var c=C.conflict;var body='<h2>'+I+'Account</h2><div class="fin" style="display:flex;align-items:center;gap:12px"><span style="flex:1"><b>Signed In</b><br><small class="sub">'+esc2(C.user.email)+'</small></span></div>';
 if(c){var cd=(c.cloud.data&&c.cloud.data.dev)||'Another Device';body+='<div class="pcard"><div class="ctitle">Choose Which Data To Take</div><div class="sub">We\'ve noticed you\'ve accessed Your Plot on a different device.</div><div class="sub">Cloud Save: From '+esc2(cd)+', '+esc2(when(+c.cloud.client_last||0))+'<br>This Device: '+esc2(devName())+', '+esc2(when(c.local.last))+'</div><div class="sub">Choose which data to take. The other is kept as a backup.</div>'+
  '<button class="btn sec" id="ypc-use-cloud" onclick="ypCloudChoose(\'cloud\')">Use Cloud Save</button>'+
  '<button class="btn sec" id="ypc-use-local" onclick="ypCloudChoose(\'local\')">Use This Device</button></div>';}
 else body+='<div class="fin"><b>Cloud Save</b><br><small class="sub" id="ypc-status">'+esc2(C.status||'Checking...')+'</small></div><button class="btn sec" id="ypc-save-now" onclick="ypCloudSaveNow()">Save To Cloud Now</button>';
 body+='<button class="btn sec" id="ypc-signout" onclick="ypCloudSignOut()">Sign Out</button><button class="btn sec" id="ypc-delete" style="color:#c0392b" onclick="ypCloudDelete()">Delete My Account</button><p id="ypc-msg" class="sub" role="alert"></p>';
 UI.open(body);UI.el.style.zIndex=document.getElementById("flow")?10000:60;}
window.ypCloudOpen=openAccount;
window.ypCloudLabel=function(){return C.user?C.user.email:'Sign in to save to the cloud';};
function creds(isNew){var e=(document.getElementById('ypc-email')||{}).value||'',p=(document.getElementById('ypc-pass')||{}).value||'';e=e.trim();if(!/^\S+@\S+\.\S+$/.test(e)){msg('Enter your email address.');return null;}if(isNew){var e2=ypPasswordRule(p);if(e2){msg(e2);return null;}}else if(!p){msg('Type your password.');return null;}return {email:e,password:p};}
function nice(err){var m=String(err&&err.message||err||'');if(/Email not confirmed/i.test(m))return 'Confirm your email first. Enter the code we emailed you, or tap Resend Code for a new one.';if(/expired or is invalid|invalid.*otp|otp.*expired/i.test(m))return 'That code is wrong or has expired. Check it, or tap Resend Code for a new one.';if(/rate limit|security purposes|too many/i.test(m))return 'Too many tries. Wait a minute, then try again.';if(/should contain at least one character|weak.?password/i.test(m))return PW_RULE;if(/captcha/i.test(m))return 'The bot check did not pass. Try again.';if(/Invalid login/i.test(m))return 'Wrong Email Or Password';if(/already registered|already been registered/i.test(m))return 'That email already has an account. Try logging in.';if(/fetch|network|load/i.test(m))return 'No connection right now. Try again soon.';return m||'Something went wrong. Try again.';}
/* One set of sign-in functions, used by the Account sheet and by the welcome screens' Create Account / Log In forms. Each resolves when the
   cloud step has finished (a cloud save may be restoring and reloading the app: C.restoring) and rejects with a simple message. */
function fail(e){var x=new Error(nice(e));x.unconfirmed=/Email not confirmed/i.test(String(e&&e.message||''));throw x;}
var Auth=window.ypCloudAuth={
 signIn:function(email,password){return Promise.all([client(),captcha()]).then(function(a){return a[0].auth.signInWithPassword({email:email,password:password,options:{captchaToken:a[1]}});}).then(function(r){if(r.error)throw r.error;return signedIn(r.data.user,meta.uid===r.data.user.id?'boot':'signin').then(function(){return {user:r.data.user};});}).catch(fail);},
 /* With email confirmation on, no session comes back: the player types the 6-digit code from the email (verify). */
 signUp:function(email,password,name){var o={email:email,password:password,options:{}};if(name)o.options.data={name:name};return Promise.all([client(),captcha()]).then(function(a){o.options.captchaToken=a[1];return a[0].auth.signUp(o);}).then(function(r){if(r.error)throw r.error;if(!r.data.session){C.pendingEmail=email;return {confirm:true};}return signedIn(r.data.user,'signin').then(function(){return {user:r.data.user};});}).catch(fail);},
 verify:function(email,code){return client().then(function(sb){return sb.auth.verifyOtp({email:email,token:String(code||'').trim(),type:'signup'});}).then(function(r){if(r.error)throw r.error;C.pendingEmail='';return signedIn(r.data.user,'signin').then(function(){return {user:r.data.user};});}).catch(fail);},
 resend:function(email){return Promise.all([client(),captcha()]).then(function(a){return a[0].auth.resend({type:'signup',email:email,options:{captchaToken:a[1]}});}).then(function(r){if(r.error)throw r.error;return {};}).catch(fail);},
 reset:function(email){return Promise.all([client(),captcha()]).then(function(a){return a[0].auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname,captchaToken:a[1]});}).then(function(r){if(r.error)throw r.error;return {};}).catch(fail);}};
window.ypCloudSignIn=function(){var c=creds(false);if(!c)return;msg('Signing In...');Auth.signIn(c.email,c.password).then(function(){if(!C.conflict)openAccount();},function(e){if(e.unconfirmed){C.pendingEmail=c.email;openCode(e.message);return;}msg(e.message);});};
window.ypCloudSignUp=function(){var c=creds(true);if(!c)return;msg('Creating Your Account...');Auth.signUp(c.email,c.password).then(function(r){if(r.confirm){openCode();return;}if(!C.conflict)openAccount();},function(e){msg(e.message);});};
/* ---------- Email code step (Account sheet): enter the 6-digit code from the sign-up email ---------- */
function openCode(note){if(typeof UI==='undefined'||!UI||typeof UI.open!=='function')return;var I=typeof ic==='function'?ic('user')+' ':'';
 UI.open('<h2>'+I+'Enter Your Code</h2><div class="sub">Enter the 6-digit code we emailed to '+esc2(C.pendingEmail)+'. It can take a few minutes to arrive.</div>'+
  '<form onsubmit="event.preventDefault();ypCloudVerify()"><input id="ypc-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="6-Digit Code" style="'+INP+'">'+
  '<button type="submit" class="btn buy" id="ypc-verify">Confirm Email</button><button type="button" class="btn sec" id="ypc-resend" onclick="ypCloudResend()">Resend Code</button></form><p id="ypc-msg" class="sub" role="alert">'+esc2(note||'')+'</p>');UI.el.style.zIndex=document.getElementById("flow")?10000:60;}
window.ypCloudVerify=function(){var c=((document.getElementById('ypc-code')||{}).value||'').replace(/\D/g,'');if(c.length!==6){msg('Type the 6 numbers from the email.');return;}msg('Checking...');
 Auth.verify(C.pendingEmail,c).then(function(){if(!C.conflict)openAccount();},function(e){msg(e.message);});};
window.ypCloudResend=function(){msg('Sending...');Auth.resend(C.pendingEmail).then(function(){msg('New code sent. Check your email.');},function(e){msg(e.message);});};
/* ---------- Password reset: the emailed link opens the app with a recovery token; the player picks a new password ---------- */
function openNewPassword(note){if(typeof UI==='undefined'||!UI||typeof UI.open!=='function')return;
 UI.open('<h2>New Password</h2><div class="sub">'+(note||'Pick a new password. Use 8+ characters with upper and lower case letters, numbers and a symbol.')+'</div>'+(note?'':'<form onsubmit="event.preventDefault();ypCloudNewPass()"><input id="ypc-newpass" type="password" autocomplete="new-password" placeholder="New Password" minlength="8" style="'+INP+'"><button type="submit" class="btn buy">Save Password</button></form>')+'<p id="ypc-msg" class="sub" role="alert"></p>');UI.el.style.zIndex=document.getElementById("flow")?10000:60;}
window.ypCloudNewPass=function(){var p=(document.getElementById('ypc-newpass')||{}).value||'';var e3=ypPasswordRule(p);if(e3){msg(e3);return;}msg('Saving...');
 C.sb.auth.updateUser({password:p}).then(function(r){if(r.error)throw r.error;return signedIn(r.data.user,meta.uid===r.data.user.id?'boot':'signin').then(function(){if(!C.conflict){openAccount();msg('Your password is changed.');}});}).catch(function(e){msg(nice(e));});};
(function(){var h=location.hash||'';if(IN_FRAME||!/type=recovery|error_code=/.test(h))return;var q=new URLSearchParams(h.replace(/^#/,'')),at=q.get('access_token'),rt=q.get('refresh_token');try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}
 afterBoot(function(){if(!at||!rt)return openNewPassword('That reset link has expired. Go to Log In, tap Forgot Password, and ask for a new one.');
  client().then(function(sb){return sb.auth.setSession({access_token:at,refresh_token:rt});}).then(function(r){if(r.error)throw r.error;openNewPassword();}).catch(function(){openNewPassword('That reset link did not work. Go to Log In, tap Forgot Password, and ask for a new one.');});});})();
window.ypCloudChoose=function(which){var c=C.conflict;if(!c)return;C.conflict=null;C.synced=true;if(which==='cloud')return restore(c.cloud);stashBackup(c.cloud,'cloud copy before choosing this device');setStatus('Saving...');upload(true).then(function(){openAccount();});};
window.ypCloudSaveNow=function(){try{if(typeof save==='function')save();}catch(e){}if(C.conflict||!C.synced){setStatus('Choose Which Data To Take First');openAccount();return;}setStatus('Saving...');upload(true);};
window.ypCloudSignOut=function(){var done=function(){C.user=null;C.conflict=null;C.synced=false;C.cloudLast=0;clearInterval(C.timer);C.timer=0;meta.uid='';wj(META_KEY,meta);openAccount();};
 upload(false).then(function(){return C.sb.auth.signOut({scope:'local'});}).then(done,done);};
window.ypCloudDelete=function(){if(!confirm('Delete your account? Your cloud save is deleted for good. The save on this device stays.'))return;if(!confirm('Are you sure? This cannot be undone.'))return;msg('Deleting...');
 C.sb.rpc('delete_my_account').then(function(r){if(r.error)throw r.error;C.user=null;C.conflict=null;clearInterval(C.timer);C.timer=0;meta.uid='';wj(META_KEY,meta);try{localStorage.removeItem(AUTH_KEY);}catch(e){}C.sb=null;}).then(function(){openAccount();msg('Your account is deleted.');}).catch(function(e){msg(nice(e));});};
})();
