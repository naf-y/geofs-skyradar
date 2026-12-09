// Builds the script players paste into GeoFS (browser console or bookmarklet).
export function buildAddonScript(apiUrl: string, token: string, identity?: { geofsId: string; callsign?: string }): string {
  return `(function(){
if(window.__skyRadar){alert('SkyRadar is already running');return;}
window.__skyRadar=true;
var API=${JSON.stringify(apiUrl)};var TOKEN=${JSON.stringify(token)};
var IDENTITY=${JSON.stringify(identity ?? null)};
var LS='skyradar_cfg';
var cfg=JSON.parse(localStorage.getItem(LS)||'{}');
var IN='width:100%;box-sizing:border-box;background:#13213a;color:#fff;border:1px solid #2b4466;border-radius:4px;padding:4px;margin-top:2px;font:12px monospace';
var BTN='background:#38bdf8;color:#0d1626;border:0;border-radius:4px;padding:6px;font-weight:bold;cursor:pointer';
var box=document.createElement('div');
box.style.cssText='position:fixed;top:70px;right:12px;z-index:99999;background:#0d1626;color:#e5f2ff;font:12px monospace;padding:10px;border:1px solid #38bdf8;border-radius:8px;width:230px;box-shadow:0 4px 20px #0008;max-height:80vh;overflow:auto';
function f(id,label,ph,max){return '<label style="display:block;margin-top:6px">'+label+'<input id="sr_'+id+'" placeholder="'+ph+'" maxlength="'+max+'" autocomplete="off" style="'+IN+';text-transform:uppercase"></label>';}
box.innerHTML='<div id="sr_drag" title="Drag to move" style="cursor:move;user-select:none;margin:-10px -10px 0;padding:8px 10px;border-bottom:1px solid #2b4466"><b style="color:#38bdf8">⠿ SKYRADAR</b> <span id="sr_st" style="float:right">OFF</span></div><label style="display:block;margin-top:6px;color:#94a3b8">Hide/show key <input id="sr_hk" maxlength="1" autocomplete="off" style="width:28px;background:#13213a;color:#fff;border:1px solid #2b4466;border-radius:4px;text-align:center;text-transform:uppercase;font:12px monospace"></label><div id="sr_rank" style="display:none;margin-top:6px;background:#facc15;color:#0d1626;border-radius:4px;padding:4px;text-align:center;font-weight:bold"></div><div id="sr_w" style="margin-top:4px;color:#94a3b8"></div>'+f('cs','Callsign','N123AB',24)+f('al','Airline (optional)','KLM',24)+f('dep','Departure (ICAO)','EHAM',4)+f('arr','Arrival (ICAO)','EGLL',4)+f('sq','Squawk','2000',8)+'<div style="display:flex;gap:4px;margin-top:8px"><button id="sr_go" style="'+BTN+';flex:1">START</button><button id="sr_up" style="'+BTN+';flex:1;background:#13213a;color:#38bdf8;border:1px solid #38bdf8">UPDATE</button></div><div id="sr_msg" style="margin-top:6px;color:#fbbf24;min-height:14px"></div><div style="margin-top:8px;border-top:1px solid #2b4466;padding-top:6px"><b style="color:#38bdf8">ACARS</b><textarea id="sr_ac" placeholder="Message to radar" maxlength="200" rows="2" style="'+IN+';resize:vertical"></textarea><div id="sr_cnt" style="color:#94a3b8;text-align:right">0/200</div><button id="sr_acs" style="margin-top:2px;width:100%;background:#13213a;color:#38bdf8;border:1px solid #38bdf8;border-radius:4px;padding:4px;cursor:pointer">SEND ACARS</button><div id="sr_list" style="margin-top:6px"></div></div>';
document.body.appendChild(box);
// Keep GeoFS shortcuts (R reset, A autopilot...) from reacting while typing in this panel.
function typing(){var a=document.activeElement;return !!(a&&box.contains(a)&&/^(INPUT|TEXTAREA)$/.test(a.tagName));}
function guard(e){if(typing()||box.contains(e.target)){e.stopImmediatePropagation();e.stopPropagation();}}
['keydown','keyup','keypress'].forEach(function(t){window.addEventListener(t,guard,true);document.addEventListener(t,guard,true);box.addEventListener(t,function(e){e.stopPropagation();});});
function wrap(o,k){if(o&&typeof o[k]==='function'&&!o[k].__sr){var orig=o[k];o[k]=function(){if(typing())return false;return orig.apply(this,arguments);};o[k].__sr=true;}}
function patch(){var c=window.controls;wrap(c,'keyDown');wrap(c,'keyUp');wrap(c,'keyPress');}
patch();setInterval(patch,3000);
// Hide/show the panel with a chosen key (default W) and drag it by its title bar; both are remembered.
var HK=(cfg.hideKey||'W').toUpperCase();var hk=document.getElementById('sr_hk');hk.value=HK;
hk.addEventListener('input',function(){var v=(hk.value||'').toUpperCase().slice(0,1);if(!v)return;HK=v;hk.value=v;cfg.hideKey=v;localStorage.setItem(LS,JSON.stringify(cfg));hk.blur();});
window.addEventListener('keydown',function(e){if(typing()||e.ctrlKey||e.metaKey||e.altKey)return;if((e.key||'').toUpperCase()===HK){box.style.display=box.style.display==='none'?'block':'none';}},true);
if(cfg.pos){box.style.top=cfg.pos[0]+'px';box.style.left=cfg.pos[1]+'px';box.style.right='auto';}
(function(){var d=document.getElementById('sr_drag'),sx,sy,ox,oy,on=false;
d.addEventListener('mousedown',function(e){on=true;var r=box.getBoundingClientRect();sx=e.clientX;sy=e.clientY;ox=r.left;oy=r.top;e.preventDefault();});
window.addEventListener('mousemove',function(e){if(!on)return;var x=Math.max(0,Math.min(window.innerWidth-60,ox+e.clientX-sx)),y=Math.max(0,Math.min(window.innerHeight-30,oy+e.clientY-sy));box.style.left=x+'px';box.style.top=y+'px';box.style.right='auto';});
window.addEventListener('mouseup',function(){if(!on)return;on=false;cfg.pos=[parseInt(box.style.top),parseInt(box.style.left)];localStorage.setItem(LS,JSON.stringify(cfg));});})();
['mousedown','mouseup','click','wheel'].forEach(function(t){box.addEventListener(t,function(e){e.stopPropagation();});});
function $(i){return document.getElementById('sr_'+i);}
var gcs=(window.geofs&&geofs.userRecord&&geofs.userRecord.callsign)||'';
$('cs').value=cfg.cs||gcs||(IDENTITY&&IDENTITY.callsign)||'';$('al').value=cfg.al||'';$('dep').value=cfg.dep||'';$('arr').value=cfg.arr||'';$('sq').value=cfg.sq||'2000';
$('ac').addEventListener('input',function(){$('cnt').textContent=$('ac').value.length+'/200';});
var timer=null;var sent=[];
function esc(t){return t.replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function renderList(){$('list').innerHTML=sent.map(function(m,i){return '<div style="display:flex;gap:4px;align-items:flex-start;border-top:1px solid #2b4466;padding:3px 0"><span style="flex:1;word-break:break-word">'+esc(m.text)+'</span><button data-i="'+i+'" title="Remove" style="background:none;border:0;color:#f87171;cursor:pointer;font-weight:bold">✕</button></div>';}).join('');}
$('list').addEventListener('click',function(e){var i=e.target.getAttribute&&e.target.getAttribute('data-i');if(i===null||i===undefined)return;var m=sent[+i];if(!m)return;sent.splice(+i,1);renderList();if(m.id)send({acarsDelete:m.id});});
function save(){cfg.cs=$('cs').value.trim().toUpperCase();cfg.al=$('al').value.trim().toUpperCase();cfg.dep=$('dep').value.trim().toUpperCase();cfg.arr=$('arr').value.trim().toUpperCase();cfg.sq=$('sq').value.replace(/\\D/g,'');localStorage.setItem(LS,JSON.stringify(cfg));}
function readPlan(){try{var g=window.geofs||{};var src=(g.flightPlan&&(g.flightPlan.waypointArray||g.flightPlan.waypoints))||(g.nav&&(g.nav.flightPlan||(g.nav.flightPlan&&g.nav.flightPlan.waypoints)))||[];if(!Array.isArray(src))src=Object.values(src||{});return src.slice(0,60).map(function(w){var lat=+(w.lat!=null?w.lat:w.latitude!=null?w.latitude:(w.lla||[])[0]);var lon=+(w.lon!=null?w.lon:w.lng!=null?w.lng:w.longitude!=null?w.longitude:(w.lla||[])[1]);return {id:String(w.ident||w.id||w.name||'').slice(0,12),lat:lat,lon:lon};}).filter(function(w){return isFinite(w.lat)&&isFinite(w.lon)&&(w.lat||w.lon);});}catch(e){return [];}}
function send(extra,onDone){
 try{
  if(IDENTITY&&geofs.userRecord&&geofs.userRecord.id&&String(geofs.userRecord.id)!==IDENTITY.geofsId){$('msg').textContent='This code is for a different GeoFS ID';return;}
  var a=geofs.aircraft.instance;var lla=a.llaLocation;var v=geofs.animation.values||{};
  var htr=a.htr||[];
  var gp=typeof v.gearPosition==='number'?v.gearPosition:window.controls&&controls.gear&&controls.gear.position;
  var gear=typeof gp==='number'&&isFinite(gp)?1-Math.max(0,Math.min(1,gp)):null;
  var body=Object.assign({callsign:cfg.cs,lat:lla[0],lon:lla[1],altitude:Math.round(lla[2]*3.28084),heading:Math.round(typeof v.heading360==='number'?v.heading360:htr[0]||0),pitch:typeof htr[1]==='number'?htr[1]:0,roll:typeof htr[2]==='number'?htr[2]:0,gearPosition:gear,speed:Math.round(v.kias||0),squawk:cfg.sq,departure:cfg.dep,arrival:cfg.arr,airline:cfg.al,aircraft:(a.aircraftRecord&&a.aircraftRecord.name)||'',route:readPlan(),token:TOKEN},extra||{});
  fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),keepalive:!!(extra&&extra.leaving)}).then(function(r){return r.json();}).then(function(j){
   if(onDone)onDone(j);
   $('msg').textContent=j.error||(j.acars?'ACARS sent':j.acarsDeleted?'ACARS removed':extra&&extra.updated?'Updated':'Live on radar');
   if(j.rank===1){$('rank').style.display='block';$('rank').textContent='#1 Tracked Live! 👁 '+j.watchers+' watching';}else{$('rank').style.display=j.rank?'block':'none';if(j.rank)$('rank').textContent='#'+j.rank+' Tracked Live · 👁 '+j.watchers+' watching';}
   $('w').textContent=typeof j.watchers==='number'?j.watchers+' watching your flight':'';
  }).catch(function(){$('msg').textContent='Cannot reach radar. Use the code from the published site.';});
 }catch(e){$('msg').textContent='Waiting for aircraft...';}
}
$('go').onclick=function(){
 if(timer){clearInterval(timer);timer=null;send({leaving:true});sent=[];renderList();$('go').textContent='START';$('st').textContent='OFF';$('st').style.color='';$('rank').style.display='none';$('w').textContent='';return;}
 save();if(!cfg.cs){$('msg').textContent='Enter a callsign';return;}
 sent=[];renderList();
 send();timer=setInterval(function(){send();},2000);$('go').textContent='STOP';$('st').textContent='● LIVE';$('st').style.color='#4ade80';
};
$('up').onclick=function(){save();if(!cfg.cs){$('msg').textContent='Enter a callsign';return;}if(!timer){$('msg').textContent='Press START first';return;}send({updated:true});};
$('acs').onclick=function(){var t=$('ac').value.trim();if(!t)return;if(!timer){$('msg').textContent='Press START first';return;}var m={text:t,id:null};sent.unshift(m);renderList();send({acars:t},function(j){if(j.acarsId)m.id=j.acarsId;});$('ac').value='';$('cnt').textContent='0/200';};
window.addEventListener('beforeunload',function(){if(timer)send({leaving:true});});
})();`;
}
