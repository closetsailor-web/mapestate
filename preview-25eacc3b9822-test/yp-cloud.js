/* Your Plot accounts: sign up, log in, log out, password reset, delete account, plus the live settings and property fixes that the admin sets (public, read-only for players).
   A player's progress (bills, income, expenses, career, dates, budget, settings and the full save) is stored on the player's own device only and is never sent to the server.
   Signed-out play is unchanged. Sign-in is offered in Settings > Account and on the welcome screens (Create Account / Log In), never forced.
   Only the publishable key is here; it is safe in client code. */
(function(){
'use strict';
var SB_URL='https://spngguzrgfvjorvszpui.supabase.co';
var SB_KEY='sb_publishable_4YGymxrMm6W-x3bRGEdwow_-s79x0Rw';
var LIB='vendor/supabase-js-2.120.0.min.js';
/* Bot blocker (Cloudflare Turnstile). Off while this is empty. To switch on: paste the Turnstile site key here (it is public and safe in client code),
   then turn on Captcha (Turnstile) in Supabase with the secret key. Sign up, log in, password reset and Resend Code then carry the check. */
var TURNSTILE_SITE_KEY='0x4AAAAAAGs-UMYrVDDnyCNt';
var AUTH_KEY='yp.cloud.auth', SET_CACHE='yp.cloudSettings.v1', FIX_CACHE='yp.cloudFixes.v1';
var IN_FRAME=false;try{IN_FRAME=window.parent!==window;}catch(e){IN_FRAME=true;}
var FRESH=!!window.__ypPreviewFresh||!!window.__ypFreshTest;
function rj(k){try{return JSON.parse(localStorage.getItem(k)||'null');}catch(e){return null;}}
function wj(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true;}catch(e){return false;}}
var C={sb:null,user:null,pendingEmail:''};
window.ypCloud=C;

/* ---------- live settings and property fixes (public, read-only for players) ---------- */
function rest(path,opt){opt=opt||{};var h=Object.assign({apikey:SB_KEY,Authorization:'Bearer '+(opt.token||SB_KEY)},opt.headers||{});return fetch(SB_URL+'/rest/v1/'+path,Object.assign({},opt,{headers:h}));}
function withTimeout(p,ms){return Promise.race([p,new Promise(function(res){setTimeout(function(){res(null);},ms);})]);}
window.ypCloudSettingsCache=function(){var o=rj(SET_CACHE);return o&&o.values&&typeof o.values==='object'?o.values:{};};
window.ypCloudSetSettingsCache=function(values){wj(SET_CACHE,{v:1,values:values||{},at:Date.now()});};
window.ypCloudFixesCache=function(){var o=rj(FIX_CACHE);return o&&o.data&&typeof o.data==='object'?{v:1,b:o.data.b||{},beds:o.data.beds||{}}:{v:1,b:{},beds:{}};};
window.ypCloudSetFixesCache=function(data){wj(FIX_CACHE,{v:1,data:{v:1,b:(data&&data.b)||{},beds:(data&&data.beds)||{}},at:Date.now()});};
function pullSettings(){return withTimeout(rest('app_settings?id=eq.1&select=values').then(function(r){return r.ok?r.json():null;}).then(function(j){if(j&&j[0])window.ypCloudSetSettingsCache(j[0].values||{});}).catch(function(){}),5000);}
function pullFixes(){return withTimeout(rest('property_fixes?id=eq.1&select=data').then(function(r){return r.ok?r.json():null;}).then(function(j){if(j&&j[0])window.ypCloudSetFixesCache(j[0].data||{});}).catch(function(){}),4000);}
window.ypCloudSettingsP=pullSettings();
window.ypCloudFixesP=pullFixes();
/* Pull to refresh (yp-refresh.js): fetch the live settings and property fixes again. */
window.ypCloudRefresh=function(){return Promise.all([pullSettings(),pullFixes()]);};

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

/* ---------- signed-in state ---------- */
/* Only the account itself is kept on the server (email and username). The time of the last sign-in is noted so the account looks active. No progress is sent. */
function touchProfile(){if(!C.sb||!C.user)return;C.sb.from('profiles').update({last_seen_at:new Date().toISOString()}).eq('user_id',C.user.id).then(function(){},function(){});}
function signedIn(user){C.user=user;touchProfile();try{if(typeof ypMcSyncNow==='function')ypMcSyncNow();}catch(e){}return Promise.resolve();}
function afterBoot(fn){if(document.readyState==='complete')setTimeout(fn,1500);else window.addEventListener('load',function(){setTimeout(fn,1500);});}
if(!IN_FRAME&&!FRESH&&hasStoredSession())afterBoot(function(){client().then(function(sb){return sb.auth.getSession();}).then(function(s){var u=s&&s.data&&s.data.session&&s.data.session.user;if(u)return signedIn(u);ypSignedOutGate(true);}).catch(function(){});});
/* Signed out means signed out: on launch, or when the app comes back to the front, a player with no account session goes to the Welcome screen (Create Account / Log In). */
function ypSignedOutGate(expired){if(IN_FRAME||FRESH||C.user||(!expired&&hasStoredSession())||document.getElementById('flow'))return;if(typeof window.ypOpenSignedOut==='function')window.ypOpenSignedOut();}
if(!IN_FRAME&&!FRESH){afterBoot(function(){ypSignedOutGate(false);});document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible')setTimeout(function(){ypSignedOutGate(false);},600);});}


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
 if(!C.user){UI.open('<h2>'+I+'Account</h2><div class="sub">Sign in or create an account. Your progress stays on this device, and Your Plot still works without an account.</div>'+
  '<form id="ypc-form" onsubmit="event.preventDefault();ypCloudSignIn()"><input id="ypc-email" type="email" autocomplete="email" placeholder="Email" style="'+inp+'"><input id="ypc-pass" type="password" autocomplete="current-password" placeholder="Password, 8+ Letters, Numbers And A Symbol" minlength="8" style="'+inp+'">'+
  '<button type="submit" class="btn buy" id="ypc-signin">Sign In</button><button type="button" class="btn sec" id="ypc-signup" onclick="ypCloudSignUp()">Create Account</button></form><p id="ypc-msg" class="sub" role="alert"></p>');UI.el.style.zIndex=document.getElementById("flow")?10000:60;return;}
 var body='<h2>'+I+'Account</h2><div class="fin" style="display:flex;align-items:center;gap:12px"><span style="flex:1"><b>Signed In</b><br><small class="sub">'+esc2(C.user.email)+'</small></span></div>'+
  '<div class="fin"><b>Your Progress</b><br><small class="sub">Stays On This Device Only</small></div>'+
  '<button class="btn sec" id="ypc-signout" onclick="ypCloudSignOut()">Sign Out</button><button class="btn sec" id="ypc-delete" style="color:#c0392b" onclick="ypCloudDelete()">Delete My Account</button><p id="ypc-msg" class="sub" role="alert"></p>';
 UI.open(body);UI.el.style.zIndex=document.getElementById("flow")?10000:60;}
window.ypCloudOpen=openAccount;
window.ypCloudLabel=function(){return C.user?C.user.email:'Sign in or create an account';};
function creds(isNew){var e=(document.getElementById('ypc-email')||{}).value||'',p=(document.getElementById('ypc-pass')||{}).value||'';e=e.trim();if(!/^\S+@\S+\.\S+$/.test(e)){msg('Enter your email address.');return null;}if(isNew){var e2=ypPasswordRule(p);if(e2){msg(e2);return null;}}else if(!p){msg('Type your password.');return null;}return {email:e,password:p};}
function nice(err){var m=String(err&&err.message||err||'');if(/Email not confirmed/i.test(m))return 'Confirm your email first. Enter the code we emailed you, or tap Resend Code for a new one.';if(/expired or is invalid|invalid.*otp|otp.*expired/i.test(m))return 'That code is wrong or has expired. Check it, or tap Resend Code for a new one.';if(/rate limit|security purposes|too many/i.test(m))return 'Too many tries. Wait a minute, then try again.';if(/should contain at least one character|weak.?password/i.test(m))return PW_RULE;if(/captcha/i.test(m))return 'The bot check did not pass. Try again.';if(/Invalid login/i.test(m))return 'Wrong Email Or Password';if(/already registered|already been registered/i.test(m))return 'That email already has an account. Try logging in.';if(/fetch|network|load/i.test(m))return 'No connection right now. Try again soon.';return m||'Something went wrong. Try again.';}
/* One set of sign-in functions, used by the Account sheet and by the welcome screens' Create Account / Log In forms. Each resolves when sign-in has finished and rejects with a simple message. */
function fail(e){var x=new Error(nice(e));x.unconfirmed=/Email not confirmed/i.test(String(e&&e.message||''));throw x;}
var Auth=window.ypCloudAuth={
 signIn:function(email,password){return Promise.all([client(),captcha()]).then(function(a){return a[0].auth.signInWithPassword({email:email,password:password,options:{captchaToken:a[1]}});}).then(function(r){if(r.error)throw r.error;return signedIn(r.data.user).then(function(){return {user:r.data.user};});}).catch(fail);},
 /* With email confirmation on, no session comes back: the player types the 6-digit code from the email (verify). */
 signUp:function(email,password,name){var o={email:email,password:password,options:{}};if(name)o.options.data={name:name};return Promise.all([client(),captcha()]).then(function(a){o.options.captchaToken=a[1];return a[0].auth.signUp(o);}).then(function(r){if(r.error)throw r.error;if(!r.data.session){C.pendingEmail=email;return {confirm:true};}return signedIn(r.data.user).then(function(){return {user:r.data.user};});}).catch(fail);},
 verify:function(email,code){return client().then(function(sb){return sb.auth.verifyOtp({email:email,token:String(code||'').trim(),type:'signup'});}).then(function(r){if(r.error)throw r.error;C.pendingEmail='';return signedIn(r.data.user).then(function(){return {user:r.data.user};});}).catch(fail);},
 resend:function(email){return Promise.all([client(),captcha()]).then(function(a){return a[0].auth.resend({type:'signup',email:email,options:{captchaToken:a[1]}});}).then(function(r){if(r.error)throw r.error;return {};}).catch(fail);},
 reset:function(email){return Promise.all([client(),captcha()]).then(function(a){return a[0].auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname,captchaToken:a[1]});}).then(function(r){if(r.error)throw r.error;return {};}).catch(fail);}};
window.ypCloudSignIn=function(){var c=creds(false);if(!c)return;msg('Signing In...');Auth.signIn(c.email,c.password).then(function(){openAccount();},function(e){if(e.unconfirmed){C.pendingEmail=c.email;openCode(e.message);return;}msg(e.message);});};
window.ypCloudSignUp=function(){var c=creds(true);if(!c)return;msg('Creating Your Account...');Auth.signUp(c.email,c.password).then(function(r){if(r.confirm){openCode();return;}openAccount();},function(e){msg(e.message);});};
/* ---------- Email code step (Account sheet): enter the 6-digit code from the sign-up email ---------- */
function openCode(note){if(typeof UI==='undefined'||!UI||typeof UI.open!=='function')return;var I=typeof ic==='function'?ic('user')+' ':'';
 UI.open('<h2>'+I+'Enter Your Code</h2><div class="sub">Enter the 6-digit code we emailed to '+esc2(C.pendingEmail)+'. It can take a few minutes to arrive.</div>'+
  '<form onsubmit="event.preventDefault();ypCloudVerify()"><input id="ypc-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="6-Digit Code" style="'+INP+'">'+
  '<button type="submit" class="btn buy" id="ypc-verify">Confirm Email</button><button type="button" class="btn sec" id="ypc-resend" onclick="ypCloudResend()">Resend Code</button></form><p id="ypc-msg" class="sub" role="alert">'+esc2(note||'')+'</p>');UI.el.style.zIndex=document.getElementById("flow")?10000:60;}
window.ypCloudVerify=function(){var c=((document.getElementById('ypc-code')||{}).value||'').replace(/\D/g,'');if(c.length!==6){msg('Type the 6 numbers from the email.');return;}msg('Checking...');
 Auth.verify(C.pendingEmail,c).then(function(){openAccount();},function(e){msg(e.message);});};
window.ypCloudResend=function(){msg('Sending...');Auth.resend(C.pendingEmail).then(function(){msg('New code sent. Check your email.');},function(e){msg(e.message);});};
/* ---------- Password reset: the emailed link opens the app with a recovery token; the player picks a new password ---------- */
function openNewPassword(note){if(typeof UI==='undefined'||!UI||typeof UI.open!=='function')return;
 UI.open('<h2>New Password</h2><div class="sub">'+(note||'Pick a new password. Use 8+ characters with upper and lower case letters, numbers and a symbol.')+'</div>'+(note?'':'<form onsubmit="event.preventDefault();ypCloudNewPass()"><input id="ypc-newpass" type="password" autocomplete="new-password" placeholder="New Password" minlength="8" style="'+INP+'"><button type="submit" class="btn buy">Save Password</button></form>')+'<p id="ypc-msg" class="sub" role="alert"></p>');UI.el.style.zIndex=document.getElementById("flow")?10000:60;}
window.ypCloudNewPass=function(){var p=(document.getElementById('ypc-newpass')||{}).value||'';var e3=ypPasswordRule(p);if(e3){msg(e3);return;}msg('Saving...');
 C.sb.auth.updateUser({password:p}).then(function(r){if(r.error)throw r.error;return signedIn(r.data.user).then(function(){openAccount();msg('Your password is changed.');});}).catch(function(e){msg(nice(e));});};
(function(){var h=location.hash||'';if(IN_FRAME||!/type=recovery|error_code=/.test(h))return;var q=new URLSearchParams(h.replace(/^#/,'')),at=q.get('access_token'),rt=q.get('refresh_token');try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}
 afterBoot(function(){if(!at||!rt)return openNewPassword('That reset link has expired. Go to Log In, tap Forgot Password, and ask for a new one.');
  client().then(function(sb){return sb.auth.setSession({access_token:at,refresh_token:rt});}).then(function(r){if(r.error)throw r.error;openNewPassword();}).catch(function(){openNewPassword('That reset link did not work. Go to Log In, tap Forgot Password, and ask for a new one.');});});})();
window.ypCloudSignOut=function(){var done=function(){C.user=null;try{UI.close();}catch(e){}if(typeof ypOpenRelogin==='function')ypOpenRelogin();else openAccount();};
 C.sb.auth.signOut({scope:'local'}).then(done,done);};
window.ypCloudDelete=function(){if(!confirm('Delete your account for good? The progress on this device stays.'))return;if(!confirm('Are you sure? This cannot be undone.'))return;msg('Deleting...');
 C.sb.rpc('delete_my_account').then(function(r){if(r.error)throw r.error;C.user=null;try{localStorage.removeItem(AUTH_KEY);}catch(e){}C.sb=null;}).then(function(){openAccount();msg('Your account is deleted.');}).catch(function(e){msg(nice(e));});};
/* ---------- Test copy only: Choose From Backups on the Log In screen ----------
   On only when all three hold: the test folder's index.html sets window.YP_TEST_BACKUPS, the page is served from the test folder, and this file points at the TEST project.
   Backups are simulation saves (localStorage name -> value, never sign-in details) in the TEST project table test_save_backups, each tagged with the test player it belongs to. Anyone can list the names; reading a save needs a signed-in account (RLS).
   Add one with /workspace/yp-admin-dash/test-backups/add-backup.py. */
var TEST_REF='spngguzrgfvjorvszpui',TEST_DIR='/preview-25eacc3b9822-test/',BK_OWNER='yp.testBackupOwner.v1';
function testBackupsOn(){return window.YP_TEST_BACKUPS===true&&location.pathname.indexOf(TEST_DIR)>=0&&SB_URL.indexOf('//'+TEST_REF+'.')>=0;}
/* Other player's backup on this account: the shared market sync would otherwise copy the loaded save's homes and adverts onto the
   logged-in account (and cancel that account's own adverts). While that is so, its market changes are not sent to the server.
   The loaded save stays as it is on this device. Market changes the tester makes here stay on this device too. */
var BK_BLOCK=/\/rest\/v1\/rpc\/market_(claim_parcel|release_parcel|cancel_listing|list|decide_application|make_offer|apply|owner_occupy|invite|answer_invite|decide_approval)(\?|$)/;
function bkOtherPlayer(){var o=rj(BK_OWNER);if(!o||!o.user)return false;var uid=C.user&&C.user.id;if(!uid){var a=rj(AUTH_KEY);uid=a&&a.user&&a.user.id;}return !!uid&&uid!==o.user;}
if(!IN_FRAME&&testBackupsOn()){
 var realFetch=window.fetch.bind(window);
 window.fetch=function(input,init){var url=typeof input==='string'?input:(input&&input.url)||'';
  if(BK_BLOCK.test(url)&&bkOtherPlayer())return Promise.resolve(new Response(JSON.stringify({message:'Test backup of another player'}),{status:409,headers:{'Content-Type':'application/json'}}));
  return realFetch(input,init);};
 window.ypTestBackups={
 list:function(){return rest('rpc/test_save_backup_list',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}).then(function(r){if(!r.ok)throw new Error('Backups could not load. Try again.');return r.json();});},
 hasSave:function(){try{return !!localStorage.getItem('fe.global');}catch(e){return false;}},
 /* After a normal log in: swap this device's save for the backup (the sign-in and the admin settings caches stay), remember whose backup it is, then reload into the app on that save. */
 load:function(id){return client().then(function(sb){return sb.from('test_save_backups').select('data,player_user_id,player_name').eq('id',id).single();}).then(function(r){if(r.error||!r.data||!r.data.data)throw new Error('That backup could not load. Try again.');
  var d=r.data.data,keep={};[AUTH_KEY,SET_CACHE,FIX_CACHE].forEach(function(k){var v=localStorage.getItem(k);if(v!=null)keep[k]=v;});
  window.NOSAVE=1;localStorage.clear();Object.keys(d).forEach(function(k){if(/auth|token|session|passw/i.test(k)||k===BK_OWNER)return;var v=d[k];localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v));});
  Object.keys(keep).forEach(function(k){localStorage.setItem(k,keep[k]);});
  if(r.data.player_user_id)wj(BK_OWNER,{user:r.data.player_user_id,name:r.data.player_name||null,id:id});
  location.reload();});}};
}
})();
