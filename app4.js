D={rows:[],type:"all",q:"",only:false,loaded:false,err:"",showMap:false,map:null,open:{},minis:[],rmap:null};
var DT={all:"الكل",restaurant:"مطاعم",hotel:"فنادق",pharmacy:"صيدليات",transport:"نقل",delivery:"توصيل"};
var DM="color:var(--mut);font-size:.88rem";
function nz(s){return String(s||"").toLowerCase().replace(/[\u064B-\u0652]/g,"").replace(/[أإآ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي")}
function hasLoc(x){return x&&x.lat!=null&&x.lng!=null}

function dirUrl(x){return /iPad|iPhone|iPod/.test(navigator.userAgent)?"maps://?daddr="+x.lat+","+x.lng:"geo:"+x.lat+","+x.lng+"?q="+x.lat+","+x.lng}
function wazeUrl(x){return "https://waze.com"+x.lat+","+x.lng+"&navigate=yes"}
function sysMapUrl(x){
  var isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent);
  return isIOS?"maps://?daddr="+x.lat+","+x.lng:"geo:"+x.lat+","+x.lng+"?q="+x.lat+","+x.lng+"("+encodeURIComponent(x.name||"الموقع")+")";
}

function waNum(n){var d=String(n).replace(/\D/g,"");if(d.indexOf("00")===0)d=d.slice(2);else if(d.charAt(0)==="0")d="964"+d.slice(1);return d}
function baseTiles(onErr){
  var tl=L.tileLayer("https://openstreetmap.org{z}/{x}/{y}.png",{maxZoom:19,attribution:"© OpenStreetMap"});
  if(onErr)tl.on("tileerror",onErr);
  return tl;
}
var NOLIB="تعذّر تحميل مكتبة الخريطة. تأكد من الإنترنت وحدّث الصفحة (Ctrl + F5). روابط الاتجاهات تعمل بدونها.";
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
    rows.forEach(function(x,i){x.k="k"+i});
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
    var btn="display:inline-block;text-decoration:none;padding:9px 14px;margin:8px 6px 0 0";
    var mapBtn=btn+";border:1.5px solid var(--brand);color:var(--brand);border-radius:12px;font-weight:700;font-size:.9rem";
    var acts="";
    if(x.slug)acts+='<a class="pri" style="'+btn+'" href="?r='+encodeURIComponent(x.slug)+'">افتح المنيو</a>';
    if(x.phone)acts+='<a class="pri" style="'+btn+'" href="tel:'+esc(String(x.phone).replace(/[^\d+]/g,""))+'">اتصال</a>';
    if(x.wa)acts+='<a class="pri" style="'+btn+'" href="https://wa.me+'">واتساب</a>';
    if(hasLoc(x)){
      acts+='<a style="'+mapBtn+'" href="'+dirUrl(x)+'" target="_blank" rel="noopener">🧭 جوجل</a>';
      acts+='<a style="'+mapBtn+'" href="'+wazeUrl(x)+'" target="_blank" rel="noopener">🚗 ويز</a>';
      acts+='<a style="'+mapBtn+'" href="'+sysMapUrl(x)+'">📍 تطبيق الخرائط</a>';
      acts+='<button class="sm" style="margin:8px 6px 0 0;height:40px" data-pm="'+x.k+'">'+(D.open[x.k]?'إخفاء الخريطة':'🗺️ معاينة')+'</button>';
    }
    return '<div class="card" id="c-'+x.k+'"><div class="row" style="border:0;padding:0"><strong>'+esc(x.name)+'</strong><span class="'+(x.ok?'okm':'err')+'" style="margin:0">'+esc(x.status)+'</span></div>'
      +'<div style="'+DM+'">'+esc(place)+'</div>'
      +x.lines.map(function(l){return '<div>'+esc(l)+'</div>'}).join("")
      +(x.upd?'<div style="'+DM+';margin-top:6px">آخر تحديث: '+fmtT(x.upd)+'</div>':'')
      +'<div style="display:flex;flex-wrap:wrap;align-items:center">'+acts+'</div>'
      +(D.open[x.k]&&hasLoc(x)?'<div id="pm-'+x.k+'" style="height:200px;border-radius:12px;margin-top:10px;position:relative;z-index:0"></div>':'')
      +'</div>';
  }).join("");
}
function dirHTML(){
  if(!D.loaded)return "جارٍ التحميل…";
  var h=hero("دليل الخدمات","ابحث عن مطعم أو فندق أو صيدلية أو وسيلة نقل أو شركة توصيل");
  h+='<p style="margin:14px 0 0"><a href="#" style="color:var(--mut)">← الرجوع إلى الصفحة الرئيسية</a></p>';
  h+='<div class="f" style="margin-top:18px"><label for="dq">بحث</label><input id="dq" type="search" value="'+esc(D.q)+'" placeholder="مثال: الكرادة أو فندق أو صيدلية"></div><div class="tabs">';
  Object.keys(DT).forEach(function(k){h+='<button data-ty="'+k+'" class="'+(D.type===k?'act':'')+'">'+DT[k]+'</button>'});
  h+='</div><div style="display:flex;gap:14px;flex-wrap:wrap;align-items:center;margin:8px 0"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="donly" '+(D.only?'checked':'')+'> المتاح الآن فقط</label><button class="sm" data-dmap="1">'+(D.showMap?'📋 إخفاء الخريطة العامة':'🗺️ الخريطة العامة')+'</button></div>';
  if(D.showMap)h+='<div id="dmap" style="height:320px;border-radius:14px;margin:10px 0;position:relative;z-index:0;background:#e6e1d8"></div><p id="dnote" class="mt"></p>';
  if(D.err)h+='<p class="err" role="alert">'+D.err+'</p>';
  return h+'<div id="dres">'+dirList()+'</div>';
}
function focusCard(k){
  var c=$("c-"+k);if(!c)return;
  if(c.scrollIntoView)c.scrollIntoView({behavior:"smooth",block:"center"});
  c.style.outline="3px solid var(--brand)";
  setTimeout(function(){c.style.outline=""},2200);
}
function drawDirMap(){
  if(D.map){try{D.map.remove()}catch(e){}D.map=null}
  var el=$("dmap");if(!el)return;
  var n=$("dnote");
  if(typeof L==="undefined"){el.innerHTML='<p class="err" style="padding:16px">'+NOLIB+'</p>';return}
  D.map=L.map(el).setView(new Array(33.3152,44.3661),11);
  baseTiles(function(){var m=$("dnote");if(m&&!m.dataset.te){m.dataset.te="1";m.textContent=(m.textContent?m.textContent+" ":"")+"⚠️ تعذّر تحميل صور الخريطة (قد تكون محجوبة في شبكتك). الدبابيس وروابط الاتجاهات تعمل."}}).addTo(D.map);
  var rows=dirFilter(),pts=[];
  rows.forEach(function(x){
    if(!hasLoc(x))return;
    pts.push(new Array(x.lat,x.lng));
    L.marker(new Array(x.lat,x.lng)).addTo(D.map).bindPopup(
      "<strong>"+esc(x.name)+"</strong><br>"+esc(x.status)+
      '<br><a href="'+dirUrl(x)+'" target="_blank" rel="noopener">🧭 جوجل</a> | '+
      '<a href="'+wazeUrl(x)+'" target="_blank" rel="noopener">🚗 ويز</a> | '+
      '<a href="'+sysMapUrl(x)+'">📍 خرائط الجهاز</a>'+
      '<br><a href="#" data-fc="'+x.k+'">عرض البطاقة ↓</a>'
    );
  });
  if(n)n.textContent=pts.length?pts.length+" من "+rows.length+" نتيجة لها موقع على الخريطة. اضغط على الدبوس لرؤية التفاصيل والاتجاهات.":"لا توجد مواقع محددة على الخريطة لهذه النتائج بعد (يحدد صاحب المشروع موقعه من لوحته).";
  if(pts.length===1)D.map.setView(pts.at(0),15);else if(pts.length>1)D.map.fitBounds(pts,{padding:new Array(30,30)});
}
function drawMinis(){
  D.minis.forEach(function(m){try{m.remove()}catch(e){}});D.minis=[];
  Object.keys(D.open).forEach(function(k){
    if(!D.open[k])return;
    var el=$("pm-"+k);if(!el)return;
    if(typeof L==="undefined"){el.innerHTML='<p class="err" style="padding:12px">'+NOLIB+'</p>';return}
    var x=D.rows.find(function(r){return r.k===k});if(!hasLoc(x))return;
    var m=L.map(el).setView(new Array(x.lat,x.lng),16);baseTiles().addTo(m);L.marker(new Array(x.lat,x.lng)).addTo(m);D.minis.push(m);
  });
}

var _ch4=customerHTML;
customerHTML=function(){
  var h=_ch4();
  if(slug&&C.loaded&&C.rest&&!C.done&&hasLoc(C.rest)){
    var mBtn="display:inline-block;text-decoration:none;padding:9px 14px;margin:6px 6px 0 0;border:1.5px solid var(--brand);color:var(--brand);border-radius:12px;font-weight:700;font-size:.9rem";
    var card='<div class="card"><strong>📍 موقعنا</strong><div id="rmap" style="height:200px;border-radius:12px;margin:8px 0;position:relative;z-index:0"></div>'
      +'<div style="display:flex;flex-wrap:wrap">'
      +'<a style="'+mBtn+'" href="'+dirUrl(C.rest)+'" target="_blank" rel="noopener">🧭 جوجل</a>'
      +'<a style="'+mBtn+'" href="'+wazeUrl(C.rest)+'" target="_blank" rel="noopener">🚗 ويز</a>'
      +'<a style="'+mBtn+'" href="'+sysMapUrl(C.rest)+'">📍 تطبيق الخرائط</a>'
      +'</div></div>';
    var i=h.indexOf('<div class="dock">');
    h=i>-1?h.slice(0,i)+card+h.slice(i):h+card;
  }
  return h;
};
function ensureRestLoc(){
  if(!slug||!C.rest||C.rest.lat!==undefined||C.rest._f)return;
  C.rest._f=1;
  sb.from("restaurants").select("lat,lng").eq("id",C.rest.id).maybeSingle().then(function(r){
    C.rest.lat=r.data?r.data.lat:null;C.rest.lng=r.data?r.data.lng:null;render();
  });
}
function drawRestMap(){
  if(D.rmap){try{D.rmap.remove()}catch(e){}D.rmap=null}
  var el=$("rmap");if(!el||!hasLoc(C.rest))return;
  if(typeof L==="undefined"){el.innerHTML='<p class="err" style="padding:12px">'+NOLIB+'</p>';return}
  D.rmap=L.map(el).setView(new Array(C.rest.lat,C.rest.lng),16);baseTiles().addTo(D.rmap);L.marker(new Array(C.rest.lat,C.rest.lng)).addTo(D.rmap);
}

var _render4=render;
render=function(){_render4();ensureRestLoc();drawDirMap();drawMinis();drawRestMap();};
document.addEventListener("click",function(e){
  var a=e.target.closest("a[data-fc]");if(a){e.preventDefault();focusCard(a.dataset.fc);return}
  var t=e.target.closest("button");if(!t)return;
  if(t.dataset.dmap){D.showMap=!D.showMap;render();return}
  if(t.dataset.pm){D.open[t.dataset.pm]=!D.open[t.dataset.pm];render();return}
