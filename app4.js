/* ---------- دليل الخدمات (الصفحة العامة) ---------- */
var D={rows:[],type:"all",q:"",only:false,loaded:false,err:"",showMap:false,map:null};
var DT={all:"الكل",restaurant:"مطاعم",hotel:"فنادق",pharmacy:"صيدليات",transport:"نقل",delivery:"توصيل"};
var DM="color:var(--mut);font-size:.88rem";
function nz(s){return String(s||"").toLowerCase().replace(/[\u064B-\u0652]/g,"").replace(/[أإآ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي")}
function dirUrl(x){return "https://www.google.com/maps/dir/?api=1&destination="+x.lat+","+x.lng}
function waNum(n){var d=String(n).replace(/\D/g,"");if(d.indexOf("00")===0)d=d.slice(2);else if(d.charAt(0)==="0")d="964"+d.slice(1);return d}
async function loadDir(){
  try{
    var a=await sb.from("listings").select("*").eq("approved",true).order("name");
    var b=await sb.from("restaurants").select("id,name,slug,color,lat,lng").eq("approved",true).order("name");
    if(a.error)throw a.error;
    var rows=(a.data||[]).map(function(x){
      var ok=x.available!==false;
      return {type:x.type,name:x.name,city:x.city||"",area:x.area||"",phone:x.phone,wa:x.whatsapp,lines:String(x.details||"").split("\n").filter(Boolean),ok:ok,status:x.status_note||(ok?"متاح":"غير متاح"),upd:x.updated_at,lat:x.lat,lng:x.lng};
    });
    (b.data||[]).forEach(function(r){rows.push({type:"restaurant",name:r.name,city:"",area:"",lines:["اطلب من المنيو مباشرة"],ok:true,status:"المنيو متاح",slug:r.slug,lat:r.lat,lng:r.lng})});
    D.rows=rows;
  }catch(e){D.err="تعذّر تحميل الدليل. حاول مرة أخرى."}
  D.loaded=true;C.loaded=true;render();
}
function dirFilter(){
  var ws=nz(D.q).split(/\s+/).filter(Boolean);
  return D.rows.filter(function(x){
    if(D.type!=="all"&&x.type!==D.type)return false;
    if(D.only&&!x.ok)return false;
    var hay=nz([x.name,x.city,x.area,DT[x.type]].concat(x.lines).join(" "));
    return ws.every(function(w){return hay.indexOf(w)>-1});
  });
}
function dirList(){
  var r=dirFilter();
  if(!r.length)return '<p class="mt">لا توجد نتائج. جرّب كلمة أخرى مثل: الكرادة، فندق، صيدليات.</p>';
  return r.map(function(x){
    var place=[DT[x.type],x.city,x.area].filter(Boolean).join(" | ");
    var btn="display:inline-block;text-decoration:none;padding:9px 16px;margin:8px 8px 0 0";
    var acts="";
    if(x.slug)acts+='<a class="pri" style="'+btn+'" href="?r='+encodeURIComponent(x.slug)+'">افتح المنيو</a>';
    if(x.phone)acts+='<a class="pri" style="'+btn+'" href="tel:'+esc(String(x.phone).replace(/[^\d+]/g,""))+'">اتصال</a>';
    if(x.wa)acts+='<a class="pri" style="'+btn+'" href="https://wa.me/'+waNum(x.wa)+'">واتساب</a>';
    if(x.lat!=null&&x.lng!=null)acts+='<a style="'+btn+';border:1.5px solid var(--brand);color:var(--brand);border-radius:12px;font-weight:700" href="'+dirUrl(x)+'" target="_blank" rel="noopener">🧭 الاتجاهات</a>';
    return '<div class="card"><div class="row" style="border:0;padding:0"><strong>'+esc(x.name)+'</strong><span class="'+(x.ok?'okm':'err')+'" style="margin:0">'+esc(x.status)+'</span></div>'
      +'<div style="'+DM+'">'+esc(place)+'</div>'
      +x.lines.map(function(l){return '<div>'+esc(l)+'</div>'}).join("")
      +(x.upd?'<div style="'+DM+';margin-top:6px">آخر تحديث: '+fmtT(x.upd)+'</div>':'')
      +acts+'</div>';
  }).join("");
}
function dirHTML(){
  if(!D.loaded)return "جارٍ التحميل…";
  var h=hero("دليل الخدمات","ابحث عن مطعم أو فندق أو صيدلية أو وسيلة نقل أو شركة توصيل");
  h+='<p style="margin:14px 0 0"><a href="#" style="color:var(--mut)">← الرجوع إلى الصفحة الرئيسية</a></p>';
  h+='<div class="f" style="margin-top:18px"><label for="dq">بحث</label><input id="dq" type="search" value="'+esc(D.q)+'" placeholder="مثال: الكرادة أو فندق أو صيدلية"></div><div class="tabs">';
  Object.keys(DT).forEach(function(k){h+='<button data-ty="'+k+'" class="'+(D.type===k?'act':'')+'">'+DT[k]+'</button>'});
  h+='</div><div style="display:flex;gap:14px;flex-wrap:wrap;align-items:center;margin:8px 0"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="donly" '+(D.only?'checked':'')+'> المتاح الآن فقط</label><button class="sm" data-dmap="1">'+(D.showMap?'📋 إخفاء الخريطة':'🗺️ عرض الخريطة')+'</button></div>';
  if(D.showMap)h+='<div id="dmap" style="height:320px;border-radius:14px;margin:10px 0;position:relative;z-index:0"></div><p id="dnote" class="mt"></p>';
  if(D.err)h+='<p class="err" role="alert">'+D.err+'</p>';
  return h+'<div id="dres">'+dirList()+'</div>';
}
function drawDirMap(){
  if(D.map){try{D.map.remove()}catch(e){}D.map=null}
  var el=$("dmap");if(!el||typeof L==="undefined")return;
  D.map=L.map(el).setView([33.3152,44.3661],11);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:"© OpenStreetMap"}).addTo(D.map);
  var pts=[];
  dirFilter().forEach(function(x){
    if(x.lat==null||x.lng==null)return;
    pts.push([x.lat,x.lng]);
    L.marker([x.lat,x.lng]).addTo(D.map).bindPopup("<strong>"+esc(x.name)+"</strong><br>"+esc(x.status)+'<br><a href="'+dirUrl(x)+'" target="_blank" rel="noopener">🧭 الاتجاهات</a>');
  });
  var n=$("dnote");if(n)n.textContent=pts.length?"":"لا توجد مواقع محددة على الخريطة لهذه النتائج بعد.";
  if(pts.length===1)D.map.setView(pts[0],15);else if(pts.length>1)D.map.fitBounds(pts,{padding:[30,30]});
}
var _render4=render;
render=function(){_render4();drawDirMap();};
document.addEventListener("click",function(e){var t=e.target.closest("button");if(!t)return;if(t.dataset.dmap){D.showMap=!D.showMap;render();return}if(!t.dataset.ty)return;D.type=t.dataset.ty;render();});
document.addEventListener("input",function(e){if(e.target.id==="dq"){D.q=e.target.value;var r=$("dres");if(r)r.innerHTML=dirList();drawDirMap();}});
document.addEventListener("change",function(e){if(e.target.id==="donly"){D.only=e.target.checked;var r=$("dres");if(r)r.innerHTML=dirList();drawDirMap();}});
