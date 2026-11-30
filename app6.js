/* ---------- موقع المشروع على الخريطة (للمشاريع) ---------- */
var M={lat:null,lng:null,map:null,marker:null,fetched:null,msg:"",bad:false};

function locCard(){
  return '<div class="card"><strong>📍 الموقع على الخريطة</strong><p class="mt">اضغط على الخريطة أو اسحب الدبوس لتحديد موقعك بدقة، أو استخدم موقعك الحالي، ثم اضغط حفظ.</p><div id="omap" style="height:280px;border-radius:12px;margin:8px 0;position:relative;z-index:0"></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="sm" data-loc="gps">📍 استخدم موقعي الحالي</button><button class="pri" data-loc="save">حفظ الموقع</button></div>'+(M.msg?'<p class="'+(M.bad?'err':'okm')+'" role="status">'+esc(M.msg)+'</p>':'')+'</div>';
}
var _ownerHTML=ownerHTML;
ownerHTML=function(){
  var h=_ownerHTML();
  if(!O.user)return h;
  if(O.listing)return h.replace('<p class="foot"><a href="#directory">',locCard()+'<p class="foot"><a href="#directory">');
  if(O.rest){
    var tabBtn='<button data-t="loc" class="'+(O.tab==="loc"?'act':'')+'">الموقع</button>';
    h=h.replace('<button data-t="qr"',tabBtn+'<button data-t="qr"');
    if(O.tab==="loc")h=h.replace('<p class="foot"><a href="'+menuUrl("5")+'">',locCard()+'<p class="foot"><a href="'+menuUrl("5")+'">');
  }
  return h;
};

function putMarker(la,ln){
  M.lat=la;M.lng=ln;
  if(M.marker){M.marker.setLatLng([la,ln])}
  else{
    M.marker=L.marker([la,ln],{draggable:true}).addTo(M.map);
    M.marker.on("dragend",function(){var p=M.marker.getLatLng();M.lat=p.lat;M.lng=p.lng});
  }
}
var _render=render;
render=function(){
  _render();
  if(M.map){try{M.map.remove()}catch(e){}M.map=null;M.marker=null}
  var el=$("omap");if(!el||typeof L==="undefined")return;
  if(O.listing){
    if(M.fetched!==O.listing.id){M.fetched=O.listing.id;M.lat=O.listing.lat;M.lng=O.listing.lng}
  }else if(O.rest&&M.fetched!==O.rest.id){
    M.fetched=O.rest.id;
    sb.from("restaurants").select("lat,lng").eq("id",O.rest.id).maybeSingle().then(function(r){
      if(r.data&&r.data.lat!=null){M.lat=r.data.lat;M.lng=r.data.lng}
      render();
    });
    return;
  }
  var has=M.lat!=null&&M.lng!=null;
  M.map=L.map(el).setView(has?[M.lat,M.lng]:[33.3152,44.3661],has?15:11);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:"© OpenStreetMap"}).addTo(M.map);
  if(has)putMarker(M.lat,M.lng);
  M.map.on("click",function(ev){putMarker(ev.latlng.lat,ev.latlng.lng)});
};

document.addEventListener("click",function(e){
  var t=e.target.closest("button");if(!t)return;
  if(t.dataset.t){M.msg="";M.bad=false}
  var a=t.dataset.loc;if(!a)return;
  if(a==="gps"){
    if(!navigator.geolocation){M.msg="جهازك لا يدعم تحديد الموقع.";M.bad=true;render();return}
    navigator.geolocation.getCurrentPosition(function(p){
      M.lat=p.coords.latitude;M.lng=p.coords.longitude;M.msg="";M.bad=false;render();
      if(M.map)M.map.setView([M.lat,M.lng],16);
    },function(){M.msg="لم يُسمح بتحديد الموقع. اضغط على الخريطة لتحديده يدوياً.";M.bad=true;render();},{enableHighAccuracy:true,timeout:10000});
    return;
  }
  if(a==="save"){
    if(M.lat==null){M.msg="اضغط على الخريطة لتحديد الموقع أولاً.";M.bad=true;render();return}
    var q=O.listing?sb.from("listings").update({lat:M.lat,lng:M.lng}).eq("id",O.listing.id):sb.from("restaurants").update({lat:M.lat,lng:M.lng}).eq("id",O.rest.id);
    q.then(function(r){M.bad=!!r.error;M.msg=r.error?"تعذّر الحفظ: "+r.error.message:"تم حفظ الموقع ✅";render();});
  }
});
