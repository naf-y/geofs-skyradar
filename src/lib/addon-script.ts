// Builds the script players paste into GeoFS (browser console or bookmarklet).
export function buildAddonScript(apiUrl: string, token: string, identity?: { geofsId: string; callsign: string }): string {
  return `(function(){
if(window.__skyRadar){alert('SkyRadar is already running');return;}
window.__skyRadar=true;
var API=${JSON.stringify(apiUrl)};var TOKEN=${JSON.stringify(token)};
var IDENTITY=${JSON.stringify(identity ?? null)};
var LS='skyradar_cfg';
var cfg=JSON.parse(localStorage.getItem(LS)||'{}');

var box=document.createElement('div');
box.style.cssText='position:fixed;top:70px;right:12px;z-index:99999;background:#0d1626;color:#e5f2ff;font:12px monospace;padding:10px;border:1px solid #38bdf8;border-radius:8px;width:210px;box-shadow:0 4px 20px #0008';
function f(id,label,ph,max){return '<label style="display:block;margin-top:6px">'+label+'<input id="sr_'+id+'" placeholder="'+ph+'" maxlength="'+max+'" style="width:100%;background:#13213a;color:#fff;border:1px solid #2b4466;border-radius:4px;padding:4px;margin-top:2px;text-transform:uppercase"></label>';}
box.innerHTML='<b style="color:#38bdf8">SKYRADAR</b> <span id="sr_st" style="float:right">OFF</span>'+f('cs','Callsign','N123AB',24)+f('dep','Departure (ICAO)','EHAM',4)+f('arr','Arrival (ICAO)','EGLL',4)+f('sq','Squawk','2000',8)+'<button id="sr_go" style="margin-top:8px;width:100%;background:#38bdf8;color:#0d1626;border:0;border-radius:4px;padding:6px;font-weight:bold;cursor:pointer">START</button><div id="sr_msg" style="margin-top:6px;color:#fbbf24;min-height:14px"></div><div style="margin-top:8px;border-top:1px solid #2b4466;padding-top:6px"><b style="color:#38bdf8">ACARS</b><input id="sr_ac" placeholder="Message to radar" maxlength="200" style="width:100%;background:#13213a;color:#fff;border:1px solid #2b4466;border-radius:4px;padding:4px;margin-top:2px"><button id="sr_acs" style="margin-top:4px;width:100%;background:#13213a;color:#38bdf8;border:1px solid #38bdf8;border-radius:4px;padding:4px;cursor:pointer">SEND ACARS</button></div>';
document.body.appendChild(box);
function protectTyping(e){if(box.contains(e.target)&&/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)){e.stopImmediatePropagation();}}
['keydown','keyup','keypress'].forEach(function(type){window.addEventListener(type,protectTyping,true);});
['mousedown','mouseup','click','wheel'].forEach(function(type){box.addEventListener(type,function(e){e.stopPropagation();});});
function $(i){return document.getElementById('sr_'+i);}
var cs=(window.geofs&&geofs.userRecord&&geofs.userRecord.callsign)||'';
$('cs').value=(IDENTITY&&IDENTITY.callsign)||cfg.cs||cs;$('dep').value=cfg.dep||'';$('arr').value=cfg.arr||'';$('sq').value=cfg.sq||'2000';
var timer=null;
function save(){cfg.cs=$('cs').value.trim().toUpperCase();cfg.dep=$('dep').value.trim().toUpperCase();cfg.arr=$('arr').value.trim().toUpperCase();cfg.sq=$('sq').value.replace(/\\D/g,'');localStorage.setItem(LS,JSON.stringify(cfg));}
function send(extra){
 try{
  if(IDENTITY&&String(geofs.userRecord&&geofs.userRecord.id)!==IDENTITY.geofsId){$('msg').textContent='This code is for a different GeoFS ID';return;}
  var a=geofs.aircraft.instance;var lla=a.llaLocation;var v=geofs.animation.values||{};
  var body=Object.assign({callsign:cfg.cs,lat:lla[0],lon:lla[1],altitude:Math.round(lla[2]*3.28084),heading:Math.round(v.heading360||0),speed:Math.round(v.kias||0),squawk:cfg.sq,departure:cfg.dep,arrival:cfg.arr,aircraft:(a.aircraftRecord&&a.aircraftRecord.name)||'',token:TOKEN},extra||{});
  fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),keepalive:!!extra}).then(function(r){return r.json();}).then(function(j){$('msg').textContent=j.error||(j.acars?'ACARS sent':'Live on radar');}).catch(function(){$('msg').textContent='Cannot reach radar. Use the code from the published site.';});
 }catch(e){$('msg').textContent='Waiting for aircraft...';}
}
$('go').onclick=function(){
 if(timer){clearInterval(timer);timer=null;send({leaving:true});$('go').textContent='START';$('st').textContent='OFF';return;}
 save();if(!cfg.cs){$('msg').textContent='Enter a callsign';return;}
 send();timer=setInterval(function(){save();send();},2000);$('go').textContent='STOP';$('st').textContent='● LIVE';$('st').style.color='#4ade80';
};
$('acs').onclick=function(){var t=$('ac').value.trim();if(!t)return;if(!timer){$('msg').textContent='Press START first';return;}send({acars:t});$('ac').value='';};
window.addEventListener('beforeunload',function(){if(timer)send({leaving:true});});
})();`;
}
