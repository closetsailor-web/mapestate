/* Locked viewer wording. The resume itself is still returned only after the server verifies the password. */
(function(){
 var neutral='Password Protected Resume · Your Plot';
 var root=document.getElementById('ypr-public');
 function apply(){
  if(root.querySelector('.ypr-public-resume'))return;
  if(document.title!==neutral)document.title=neutral;
  var c=root.querySelector('.ypr-public-card');if(!c)return;
  var h=c.querySelector(':scope > .ypr-public-title');
  if(h&&h.textContent!=='Password Protected Resume')h.textContent='Password Protected Resume';
  var p=c.querySelector(':scope > .ypr-box > p');
  if(p&&p.textContent==='Enter the password from the person who shared this resume.')p.textContent='Enter the password to view this resume.';
 }
 new MutationObserver(apply).observe(root,{childList:true,subtree:true});
 apply();
})();
