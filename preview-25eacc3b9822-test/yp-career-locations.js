/* Work Locations on Career. Places load from data/places on demand. */
(function(){
 var countries=null, shards={}, index=null;
 function addCSS(){
  if(document.getElementById('yp-loc-css'))return;
  var st=document.createElement('style');
  st.id='yp-loc-css';
  st.textContent="#yp-feed #yp-career-locations{color:#3d4a63}"
   +"#yp-feed #yp-career-locations .yp-loc-note,#yp-feed #yp-career-locations .yp-loc-empty{margin:0 0 10px;color:#3d4a63;font:400 13px/1.45 Inter,system-ui,sans-serif}"
   +"#yp-feed #yp-career-locations .yp-loc-saved{position:relative;display:flex;gap:8px;align-items:center;justify-content:space-between;padding:8px 0;border-top:1px solid #e6eaf1}#yp-feed #yp-career-locations .yp-loc-saved-open{z-index:2}"
   +"#yp-feed #yp-career-locations .yp-loc-saved-text{min-width:0;flex:1}"
   +"#yp-feed #yp-career-locations .yp-loc-saved-path{color:#3d4a63;font:600 14px/1.35 Inter,system-ui,sans-serif;overflow-wrap:anywhere}"
   +"#yp-feed #yp-career-locations .yp-loc-default{display:inline-block;margin-top:4px;padding:2px 8px;border-radius:999px;background:#eaf0fc;color:#1e40af;font:600 12px/1.3 Inter,system-ui,sans-serif}"
   +"#yp-feed #yp-career-locations .yp-loc-saved-actions{position:relative;display:flex;flex-direction:row;gap:6px;flex:none}#yp-feed #yp-career-locations .yp-loc-more{width:44px;min-width:44px;height:44px;min-height:44px;padding:0;border-radius:10px;color:#1e40af;font:700 20px/1 Inter,system-ui,sans-serif;display:flex;align-items:center;justify-content:center}#yp-feed #yp-career-locations .yp-loc-menu{position:absolute;top:46px;right:0;z-index:5;width:150px;box-sizing:border-box;display:flex;flex-direction:column;padding:4px;background:#fff;border:1px solid #d6deeb;border-radius:12px;box-shadow:0 8px 24px rgba(16,37,68,.16)}#yp-feed #yp-career-locations .yp-loc-menu[hidden]{display:none}#yp-feed #yp-career-locations .yp-loc-menu button{width:100%;min-height:44px;border:0;background:#fff;color:#3d4a63;text-align:left;border-radius:8px;padding:8px 10px;font:600 13px/1.2 Inter,system-ui,sans-serif}#yp-feed #yp-career-locations .yp-loc-menu button:hover,#yp-feed #yp-career-locations .yp-loc-menu button:focus-visible{background:#eaf0fc;color:#1e40af}"
   +"#yp-feed #yp-career-locations :where(button:not(.yp-money-toggle)){min-height:44px;border-radius:12px;border:1px solid #d6deeb;background:#fff;color:#1e40af;font:600 13px/1.2 Inter,system-ui,sans-serif;padding:8px 10px;cursor:pointer}"
   +"#yp-feed #yp-career-locations .yp-loc-add,#yp-feed #yp-career-locations .yp-loc-use{width:100%;margin-top:8px;background:#1e40af;color:#fff;border-color:#1e40af}"
   +"#yp-feed #yp-career-locations .yp-loc-search{width:100%;min-height:44px;box-sizing:border-box;margin:4px 0 8px;padding:0 12px;border:1px solid #c9d3e3;border-radius:12px;color:#3d4a63;font:400 15px/1.3 Inter,system-ui,sans-serif}"
   +"#yp-feed #yp-career-locations .yp-loc-crumbs{display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin:0 0 8px}"
   +"#yp-feed #yp-career-locations .yp-loc-crumb{border:0;background:transparent;min-height:36px;padding:4px 2px}"
   +"#yp-feed #yp-career-locations .yp-loc-sep{color:#3d4a63}"
   +"#yp-feed #yp-career-locations .yp-loc-results{max-height:320px;overflow:auto}"
   +"#yp-feed #yp-career-locations .yp-loc-row{display:flex;gap:8px;align-items:center;border-top:1px solid #eef2f7}"
   +"#yp-feed #yp-career-locations .yp-loc-open{flex:1;min-width:0;display:flex;justify-content:space-between;gap:8px;border:0;background:transparent;text-align:left;color:#3d4a63}"
   +"#yp-feed #yp-career-locations .yp-loc-name{overflow-wrap:anywhere}#yp-feed #yp-career-locations .yp-loc-search-name{display:flex;flex-direction:column;gap:2px}#yp-feed #yp-career-locations .yp-loc-search-name b{font-weight:600}#yp-feed #yp-career-locations .yp-loc-context,#yp-feed #yp-career-locations .yp-loc-legacy{display:block;color:#3d4a63;font:400 12px/1.35 Inter,system-ui,sans-serif}#yp-feed #yp-career-locations .yp-loc-legacy{margin-top:3px}"
   +"#yp-feed #yp-career-locations .yp-loc-level{color:#3d4a63;font-weight:500;flex:none}"
   +"#yp-feed #yp-career-locations .yp-loc-cancel{margin-top:8px}#yp-feed #yp-career-locations .yp-loc-cap{margin:8px 0 0}";
  document.head.appendChild(st);
 }

 var ui={adding:false, query:'', path:[], error:''};

 function careerObj(){
  if(typeof G==='undefined'||!G)return null;
  if(!G.career||typeof G.career!=='object'||Array.isArray(G.career))G.career={};
  return G.career;
 }
 function locations(){
  var c=careerObj();
  if(!c)return [];
  if(!Array.isArray(c.workLocations))c.workLocations=[];
  return c.workLocations.filter(function(x){return x&&x.placeId;});
 }
 function saveLocations(list){
  var c=careerObj();
  if(!c)return;
  if(list.length&&!list.some(function(x){return x.default;}))list[0].default=true;
  var seenDefault=false;
  list.forEach(function(x){
   if(x.default&&!seenDefault){seenDefault=true;x.default=true;}
   else x.default=false;
  });
  c.workLocations=list;
  if(typeof save==='function')save();
 }
 function el(tag,cls,text){
  var n=document.createElement(tag);
  if(cls)n.className=cls;
  if(text!=null)n.textContent=text;
  return n;
 }
 function loadJSON(url){
  return fetch(url,{cache:'no-store'}).then(function(r){if(!r.ok)throw new Error('places');return r.json();});
 }
 function loadCountries(){
  if(countries)return Promise.resolve(countries);
  return loadJSON('data/places/countries.json').then(function(doc){
   countries=(doc.places||[]).map(function(p){
    return {id:p.id,parent_id:null,level:'country',name:p.name,country:p.id,countryName:p.name};
   });
   return countries;
  });
 }
 function loadShard(id){
  if(shards[id])return Promise.resolve(shards[id]);
  return loadJSON('data/places/by-country/'+encodeURIComponent(id)+'.json').then(function(doc){
   shards[id]=doc;
   return doc;
  }).catch(function(){
   shards[id]={places:[],country:{id:id,name:id}};
   return shards[id];
  });
 }
 function abbr(state){
  return state&&state.abbr?state.abbr:(state?state.name:'');
 }
 function decorate(country, doc){
  var byId={};
  (doc.places||[]).forEach(function(p){byId[p.id]=p;});
  return (doc.places||[]).filter(function(p){return p.level!=='suburb';}).map(function(p){
   var chain=[], cur=p, guard=0;
   while(cur&&guard++<6){
    chain.unshift(cur);
    cur=cur.parent_id&&byId[cur.parent_id]?byId[cur.parent_id]:null;
   }
   var state=chain.filter(function(x){return x.level==='state';})[0];
   var region=chain.filter(function(x){return x.level==='region';})[0];
   var bits=[p.name];
   if(p.level==='town'&&region)bits.push(region.name);
   if(p.level!=='state'&&state)bits.push(abbr(state));
   bits.push(country.name);
   bits=bits.filter(Boolean);
   var path=bits.join(' · ');
   return {
    id:p.id, parent_id:p.parent_id, level:p.level, name:p.name,
    country:country.id, countryName:country.name, official_name:p.official_name||'',
    stateShort:state?abbr(state):'',
    regionName:region?region.name:'',
    path:path, label:p.name,
    q:(bits.join(' ')+' '+(p.level==='state'?abbr(p):'')+' '+(p.official_name||'')).toLowerCase()
   };
  });
 }
 function buildIndex(){
  if(index)return Promise.resolve(index);
  return loadCountries().then(function(list){
   var all=[];
   return loadShard('AU').then(function(doc){
    var au=list.filter(function(c){return c.id==='AU';})[0]||{id:'AU',name:'Australia'};
    all=all.concat(decorate(au, doc));
    index=all;
    return all;
   });
  });
 }
 function childrenOf(parentId, countryId){
  if(!countryId){
   return loadCountries().then(function(list){return list.slice();});
  }
  return loadCountries().then(function(list){
   var country=list.filter(function(c){return c.id===countryId;})[0]||{id:countryId,name:countryId};
   return loadShard(countryId).then(function(doc){
    return decorate(country, doc).filter(function(p){return p.parent_id===parentId;});
   });
  });
 }
 function selectable(place){
  return !!place&&['state','region','town'].indexOf(place.level)>=0;
 }
 function legacyCountry(item){
  return !!item&&(item.level==='country'||/^[A-Z]{2}$/.test(String(item.placeId||'')));
 }
 function itemDetails(item){
  var parts=typeof item.path==='string'?item.path.split(' · ').filter(Boolean):[];
  var id=String(item.placeId||'');
  var label=item.label||parts[0]||item.path||'';
  var country=item.country||(/^[A-Z]{2}$/.test(id)?id:id.split('-')[0].toUpperCase());
  var countryName=item.countryName||(legacyCountry(item)?label:(parts.length>1?parts[parts.length-1]:(country==='AU'?'Australia':country)));
  var stateShort=item.stateShort;
  if(stateShort===undefined){
   if(item.level==='state')stateShort=label;
   else if(item.level==='region')stateShort=parts.length>=3?parts[1]:'';
   else if(item.level==='town')stateShort=parts.length>=4?parts[2]:(parts.length===3?parts[1]:'');
   else stateShort='';
  }
  return {label:label,country:country,countryName:countryName,stateShort:stateShort||''};
 }
 function savedText(item,list){
  var d=itemDetails(item);
  if(legacyCountry(item))return d.label;
  var bits=[d.label];
  if(item.level!=='state'&&d.stateShort)bits.push(d.stateShort);
  var def=list.filter(function(x){return x.default;})[0]||list[0]||item;
  var dc=itemDetails(def).country;
  if(d.country&&dc&&d.country!==dc&&d.countryName)bits.push(d.countryName);
  return bits.join(', ');
 }
 function searchContext(p){
  var bits=[];
  if(p.level==='town'&&p.regionName)bits.push(p.regionName);
  if(p.level!=='state'&&p.stateShort)bits.push(p.stateShort);
  var list=locations();
  var def=list.filter(function(x){return x.default;})[0]||list[0];
  var dc=def?itemDetails(def).country:'AU';
  if(p.level==='state'||p.country!==dc)bits.push(p.countryName);
  return bits.filter(Boolean).join(', ');
 }
 function addLocation(place){
  if(!selectable(place))return;
  var list=locations().slice();
  if(list.length>=5){
   ui.adding=false;ui.query='';ui.path=[];ui.error='';
   paint();
   return;
  }
  if(list.some(function(x){return x.placeId===place.id;})){
   ui.error='That location is already on your list.';
   paint();
   return;
  }
  list.push({placeId:place.id, level:place.level, label:place.label||place.name, path:place.path, country:place.country, countryName:place.countryName, stateShort:place.stateShort||'', default:list.length===0});
  saveLocations(list);
  ui.adding=false; ui.query=''; ui.path=[]; ui.error='';
  paint();
 }
 function removeLocation(id){
  var list=locations().filter(function(x){return x.placeId!==id;});
  saveLocations(list);
  paint();
 }
 function makeDefault(id){
  var list=locations().map(function(x){x.default=x.placeId===id;return x;});
  saveLocations(list);
  paint();
 }
 function levelName(level){
  return {country:'Country',state:'State',region:'Region',town:'Town/City'}[level]||level;
 }
 function paintPicker(root){
  var wrap=el('div','yp-loc-picker');
  var search=el('input','yp-loc-search');
  search.type='search';
  search.placeholder=ui.path.length?'Search in '+ui.path[0].name:'Search for a state, region or town';
  search.setAttribute('aria-label','Search for a place');
  search.value=ui.query;
  search.addEventListener('input',function(){
   ui.query=search.value;
   ui.error='';
   paintResults(results);
  });
  wrap.appendChild(search);
  var crumbs=el('div','yp-loc-crumbs');
  wrap.appendChild(crumbs);
  var results=el('div','yp-loc-results');
  wrap.appendChild(results);
  if(ui.error)wrap.appendChild(el('p','yp-loc-error',ui.error));
  var cancel=el('button','yp-loc-cancel','Cancel');
  cancel.type='button';
  cancel.addEventListener('click',function(){ui.adding=false;ui.query='';ui.path=[];ui.error='';paint();});
  wrap.appendChild(cancel);
  root.appendChild(wrap);
  paintCrumbs(crumbs);
  paintResults(results);
  search.addEventListener('input',function(){paintCrumbs(crumbs);});
  setTimeout(function(){search.focus();},0);
 }
 function paintCrumbs(box){
  box.replaceChildren();
  var searching=!!ui.query.trim();
  box.hidden=searching&&!ui.path.length;
  box.style.display=box.hidden?'none':'';
  if(searching&&ui.path.length){
   box.appendChild(el('span','yp-loc-context','Searching in '+ui.path[0].name));
   return;
  }
  var all=el('button','yp-loc-crumb','Countries');
  all.type='button';
  all.addEventListener('click',function(){ui.path=[];ui.query='';paint();});
  box.appendChild(all);
  ui.path.forEach(function(step,i){
   box.appendChild(el('span','yp-loc-sep','›'));
   var b=el('button','yp-loc-crumb',step.name);
   b.type='button';
   b.addEventListener('click',function(){ui.path=ui.path.slice(0,i+1);ui.query='';paint();});
   box.appendChild(b);
  });
 }
 function paintResults(box){
  box.replaceChildren();
  var q=ui.query.trim().toLowerCase();
  if(q){
   var filter=ui.path.length?(ui.path[0].level==='country'?ui.path[0].id:ui.path[0].country):'AU';
   var source=filter==='AU'?buildIndex():loadCountries().then(function(list){
    var country=list.filter(function(c){return c.id===filter;})[0]||{id:filter,name:filter};
    return loadShard(filter).then(function(doc){return decorate(country,doc);});
   });
   source.then(function(all){
    if(ui.query.trim().toLowerCase()!==q)return;
    box.replaceChildren();
    var matches=all.filter(function(p){return selectable(p)&&p.country===filter;});
    var hits=matches.filter(function(p){return p.name.toLowerCase().indexOf(q)>=0;});
    var official=matches.filter(function(p){return hits.indexOf(p)<0&&String(p.official_name||'').toLowerCase().indexOf(q)>=0;});
    hits=hits.concat(official);
    var parentMatches=matches.filter(function(p){return hits.indexOf(p)<0&&[p.regionName,p.stateShort].join(' ').toLowerCase().indexOf(q)>=0;});
    hits=hits.concat(parentMatches).slice(0,30);
    if(!hits.length){box.appendChild(el('p','yp-loc-empty','No places match that search.'));return;}
    hits.forEach(function(p){box.appendChild(resultRow(p,true));});
   }).catch(function(){box.appendChild(el('p','yp-loc-empty','Places could not be loaded.'));});
   return;
  }
  var current=ui.path[ui.path.length-1]||null;
  var countryId=null;
  if(current){
   countryId=current.level==='country'?current.id:current.country;
  }
  var parentId=current?current.id:null;
  if(current&&selectable(current)&&current.level!=='town'){
   var use=el('button','yp-loc-use','Use '+current.name);
   use.type='button';
   use.addEventListener('click',function(){addLocation(current);});
   box.appendChild(use);
  }
  if(current&&current.level==='town'){
   var useTown=el('button','yp-loc-use','Use '+current.name);
   useTown.type='button';
   useTown.addEventListener('click',function(){addLocation(current);});
   box.appendChild(useTown);
   return;
  }
  childrenOf(parentId, countryId).then(function(kids){
   kids.sort(function(a,b){return a.name.localeCompare(b.name);});
   if(!kids.length&&current)box.appendChild(el('p','yp-loc-empty','No smaller places are listed here.'));
   kids.forEach(function(p){box.appendChild(resultRow(p,false));});
  }).catch(function(){box.appendChild(el('p','yp-loc-empty','Places could not be loaded.'));});
 }
 function resultRow(p, showPath){
  var row=el('div','yp-loc-row');
  var open=el('button','yp-loc-open');
  open.type='button';
  if(showPath){
   var names=el('span','yp-loc-name yp-loc-search-name');
   names.appendChild(el('b','',p.name));
   var context=searchContext(p);
   if(context)names.appendChild(el('span','yp-loc-context',context));
   open.appendChild(names);
  }else open.appendChild(el('span','yp-loc-name',p.name));
  if(!showPath)open.appendChild(el('span','yp-loc-level',levelName(p.level)));
  open.addEventListener('click',function(){
   if(showPath){addLocation(p);return;}
   if(p.level==='country')ui.path=[p];
   else ui.path=ui.path.concat([p]);
   ui.query='';
   paint();
  });
  row.appendChild(open);
  if(!showPath&&selectable(p)){
   var pick=el('button','yp-loc-pick','Use');
   pick.type='button';
   pick.setAttribute('aria-label','Use '+p.name);
   pick.addEventListener('click',function(){addLocation(p);});
   row.appendChild(pick);
  }
  return row;
 }
 function closeLocationMenus(){
  document.querySelectorAll('#yp-career-locations .yp-loc-menu').forEach(function(m){m.hidden=true;});
  document.querySelectorAll('#yp-career-locations .yp-loc-more').forEach(function(b){b.setAttribute('aria-expanded','false');});
  document.querySelectorAll('#yp-career-locations .yp-loc-saved-open').forEach(function(r){r.classList.remove('yp-loc-saved-open');});
 }
 document.addEventListener('click',function(e){
  if(e.target.closest&&e.target.closest('#yp-career-locations .yp-loc-saved-actions'))return;
  closeLocationMenus();
 });
 document.addEventListener('keydown',function(e){
  if(e.key!=='Escape')return;
  var open=document.querySelector('#yp-career-locations .yp-loc-more[aria-expanded="true"]');
  closeLocationMenus();
  if(open)open.focus();
 });
 function paint(){
  addCSS();
  var feed=document.getElementById('yp-feed');
  if(!feed||feed.dataset.section!=='career')return;
  var old=document.getElementById('yp-career-locations');
  var card=el('section','yp-week-card');
  card.id='yp-career-locations';
  card.setAttribute('aria-label','Desired Work Locations');
  card.dataset.yprCareer='1';
  card.appendChild(el('h2','yp-week-title','Desired Work Locations'));
  var root=el('div','yp-loc');
  root.appendChild(el('p','yp-loc-note','Your locations are never shown to businesses.'));
  var list=locations();
  if(!list.length)root.appendChild(el('p','yp-loc-empty','No desired work locations added yet.'));
  list.forEach(function(item){
   var row=el('div','yp-loc-saved');
   var text=el('div','yp-loc-saved-text');
   text.appendChild(el('div','yp-loc-saved-path',savedText(item,list)));
   if(item.default)text.appendChild(el('span','yp-loc-default','Default'));
   if(legacyCountry(item))text.appendChild(el('span','yp-loc-legacy','Whole country saved earlier.'));
   row.appendChild(text);
   var actions=el('div','yp-loc-saved-actions');
   var more=el('button','yp-loc-more','⋯');
   more.type='button';
   more.setAttribute('aria-label','Options for '+(item.label||item.path));
   more.setAttribute('aria-haspopup','true');
   more.setAttribute('aria-expanded','false');
   var menu=el('div','yp-loc-menu');
   menu.hidden=true;
   more.addEventListener('click',function(){
    var open=menu.hidden;
    closeLocationMenus();
    menu.hidden=!open;
    more.setAttribute('aria-expanded',String(open));
    row.classList.toggle('yp-loc-saved-open',open);
   });
   actions.append(more,menu);
   if(!item.default){
    var def=el('button','yp-loc-make','Make Default');
    def.type='button';
    def.addEventListener('click',function(){makeDefault(item.placeId);});
    menu.appendChild(def);
   }
   var rm=el('button','yp-loc-remove','Remove');
   rm.type='button';
   rm.addEventListener('click',function(){removeLocation(item.placeId);});
   menu.appendChild(rm);
   row.appendChild(actions);
   root.appendChild(row);
  });
  if(list.length>=5){
   root.appendChild(el('p','yp-loc-note yp-loc-cap','You can add up to 5 locations.'));
  }else if(ui.adding)paintPicker(root);
  else{
   var add=el('button','yp-loc-add',list.length?'Add Another Location':'Add A Location');
   add.type='button';
   add.addEventListener('click',function(){ui.adding=true;ui.path=[];ui.query='';ui.error='';paint();});
   root.appendChild(add);
  }
  card.appendChild(root);
  if(typeof ypFeedSection==='function')ypFeedSection(card,'career-locations');
  if(old)old.replaceWith(card);
  else{
   var status=document.getElementById('yp-career-current-status');
   if(status&&status.parentNode===feed)status.after(card);
   else feed.appendChild(card);
  }
 }

 var PRIVACY=[
  ['nameToBusinesses','Show My Name To Businesses In Match','When off, businesses only see your profile code.'],
  ['photoToBusinesses','Show My Photo To Businesses','When off, businesses see a plain placeholder.'],
  ['contactOnShared','Show Phone And Email On My Shared Resume','When off, viewers cannot see your phone or email.'],
  ['photoOnShared','Show My Photo On My Shared Resume','When off, resume viewers cannot see your photo.']
 ];
 function privacy(){
  var c=careerObj();
  if(!c)return {nameToBusinesses:false,photoToBusinesses:false,contactOnShared:false,photoOnShared:false};
  if(!c.privacy||typeof c.privacy!=='object'||Array.isArray(c.privacy))c.privacy={};
  var out={};
  PRIVACY.forEach(function(row){out[row[0]]=c.privacy[row[0]]===true;});
  return out;
 }
 function paintPrivacy(){
  var feed=document.getElementById('yp-feed');
  if(!feed||feed.dataset.section!=='career')return;
  addCSS();
  if(!document.getElementById('yp-privacy-css')){var ps=document.createElement('style');ps.id='yp-privacy-css';ps.textContent='#yp-feed #yp-career-privacy { color: #3d4a63; }\n#yp-feed #yp-career-privacy .ypx-privacy-intro {\n  font-size: 14px; line-height: 1.45; margin: 0 0 6px;\n}\n#yp-career-privacy .ypx-privacy-row {\n  padding: 10px 0; border-bottom: 1px solid #e6eaf1;\n}\n#yp-career-privacy [hidden] { display: none !important; }\n#yp-feed #yp-career-privacy .yp-wx .yp-wx-tg,\n#yp-feed #yp-career-work-status .yp-wx .yp-wx-tg {\n  margin: 0; min-height: 36px; color: #3d4a63; line-height: 1.3;\n  align-items: center; font-size: 14px;\n}\n#yp-career-privacy .ypx-privacy-label { flex: 1; min-width: 0; }\n#yp-feed #yp-career-privacy .ypx-privacy-hint,\n#yp-feed #yp-career-privacy .ypx-privacy-link,\n#yp-feed #yp-career-work-status .ypx-note {\n  margin: 2px 0 0; padding-right: 0; color: #3d4a63;\n  font: 400 13px/1.4 Inter, system-ui, sans-serif;\n}\n#yp-feed #yp-career-privacy .ypx-privacy-link { margin-top: 4px; font-size: 12px; }\n#yp-feed #yp-career-privacy .yp-wx .yp-wx-tg[aria-checked="false"] .yp-wx-sw,\n#yp-feed #yp-career-work-status .yp-wx .yp-wx-tg[aria-checked="false"] .yp-wx-sw {\n  background: #d4dcea;\n}\n#yp-feed #yp-career-privacy .yp-wx .yp-wx-tg[aria-checked="true"] .yp-wx-sw,\n#yp-feed #yp-career-work-status .yp-wx .yp-wx-tg[aria-checked="true"] .yp-wx-sw {\n  background: #1e40af;\n}\n#yp-feed #yp-career-privacy .yp-wx-tg:focus-visible,\n#yp-feed #yp-career-work-status .yp-wx-tg:focus-visible {\n  outline: 2px solid #1e40af; outline-offset: 3px; border-radius: 4px;\n}\n#yp-feed #yp-career-privacy .ypx-privacy-footer {\n  margin: 12px 0 4px; color: #3d4a63;\n  font: 400 12px/1.45 Inter, system-ui, sans-serif;\n}\n#yp-feed #yp-career-privacy .ypx-privacy-alt {\n  margin: 12px 0 0; color: #3d4a63;\n  font: 400 13px/1.4 Inter, system-ui, sans-serif;\n}\n@media (max-width: 375px) {\n  #yp-feed #yp-career-privacy .ypx-privacy-hint,\n  #yp-feed #yp-career-privacy .ypx-privacy-link { padding-right: 0; }\n}\n\n#yp-feed #yp-career-privacy [data-key="appearInMatches"] { cursor: default; }';document.head.appendChild(ps);}
  var old=document.getElementById('yp-career-privacy');
  var card=el('section','yp-week-card');
  card.id='yp-career-privacy';
  card.setAttribute('aria-label','Privacy');
  card.dataset.yprCareer='1';
  card.appendChild(el('h2','yp-week-title','Privacy'));
  var body=el('div','yp-wx ypx-career');
  body.appendChild(el('p','ypx-note ypx-privacy-intro','Choose what businesses and resume viewers can see. Everything is private until you turn it on.'));
  var state=privacy();
  PRIVACY.forEach(function(row){
   var wrap=el('div','ypx-privacy-row');
   wrap.setAttribute('data-row',row[0]);
   var btn=el('button','yp-wx-tg');
   btn.type='button';
   btn.setAttribute('role','switch');
   btn.setAttribute('aria-checked',String(state[row[0]]));
   btn.dataset.key=row[0];
   btn.setAttribute('aria-labelledby','privacy-'+row[0]+'-label');
   btn.setAttribute('aria-describedby','privacy-'+row[0]+'-hint');
   var lab=el('span','ypx-privacy-label',row[1]);
   lab.id='privacy-'+row[0]+'-label';
   var sw=el('span','yp-wx-sw');
   sw.setAttribute('aria-hidden','true');
   btn.append(lab,sw);
   btn.addEventListener('click',function(){
    var c=careerObj();
    privacy();
    c.privacy[row[0]]=c.privacy[row[0]]!==true;
    if(typeof save==='function')save();
    paintPrivacy();
   });
   var hint=el('p','ypx-note ypx-privacy-hint',row[2]);
   hint.id='privacy-'+row[0]+'-hint';
   wrap.append(btn,hint);
   body.appendChild(wrap);
  });
  body.appendChild(el('p','ypx-note ypx-privacy-alt',"Businesses can only find you in Match while you're Actively Looking or Open To Offers (see Current Status)."));
  body.appendChild(el('p','ypx-note ypx-privacy-footer','Your shared resume link always stays locked until the right password is entered. Your desired work locations are never shown to businesses.'));
  card.appendChild(body);
  if(typeof ypFeedSection==='function')ypFeedSection(card,'career-privacy');
  if(old)old.replaceWith(card);
  else{
   var loc=document.getElementById('yp-career-locations');
   if(loc&&loc.parentNode===feed)loc.after(card);
   else feed.appendChild(card);
  }
 }

 function schedule(){
  setTimeout(function(){
   var feed=document.getElementById('yp-feed');
   if(!feed||feed.dataset.section!=='career')return;
   if(!document.getElementById('yp-career-locations'))paint();
   if(!document.getElementById('yp-career-privacy'))paintPrivacy();
  },0);
 }
 document.addEventListener('click',schedule);
 window.addEventListener('resize',schedule);
 setInterval(schedule,800);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',schedule);
 else schedule();
})();
