/* ---------- لوحة الإدارة: الرابط #admin ---------- */
var A={loaded:false,ok:false,rows:[],users:[],uerr:false,msg:"",tab:"pending"};
var _customerHTML=customerHTML;
customerHTML=function(){return location.hash==="#admin"?adminHTML():_customerHTML();};
var _initOwner=initOwner;
initOwner=async function(){await _initOwner();if(location.hash==="#admin")loadAdmin();};

async function loadAdmin(){
  A.loaded=false;A.msg="";render();
  if(!O.user){A.loaded=true;render();return}
  try{
    var r=await sb.rpc("admin_list");
    if(r.error){A.ok=false;A.msg=r.error.message||""}
    else{
      A.ok=true;
      var d=r.data||{};
      A.rows=(d.restaurants||[]).map(function(x){return {kind:"restaurant",id:x.id,name:x.name,sub:"مطعم أو كافيه | "+x.slug,ok:x.approved}})
        .concat((d.listings||[]).map(function(x){return {kind:"listing",id:x.id,name:x.name,sub:[LT[x.type]||x.type,x.city,x.area].filter(Boolean).join(" | "),ok:x.approved}}));
      var u=await sb.rpc("admin_list_users");
      A.uerr=!!u.error;A.users=u.error?[]:(u.data||[]);
    }
  }catch(e){A.ok=false;A.msg="تعذّر الاتصال."}
  A.loaded=true;render();
}
function adminHTML(){
  var h=hero("لوحة الإدارة","المشاريع والحسابات");
  if(!O.loaded)return h+"<p>جارٍ التحميل…</p>";
  if(!O.user)return h+'<div class="card"><p class="mt">سجّل الدخول بحساب الإدارة.</p><div class="f"><label for="aem">البريد الإلكتروني (Email)</label><input id="aem" type="email" dir="ltr" autocomplete="username"></div><div class="f"><label for="apw">كلمة السر (Password)</label><input id="apw" type="password" autocomplete="current-password"></div>'+(A.msg?'<p class="err" role="alert">'+esc(A.msg)+'</p>':'')+'<button class="pri" id="alogin">دخول</button></div>';
  if(!A.loaded)return h+"<p>جارٍ التحميل…</p>";
  var out='<p class="foot"><a href="#">الصفحة الرئيسية</a></p><p class="foot"><button class="lnk" data-aout="1">تسجيل الخروج</button></p>';
  if(!A.ok)return h+'<div class="card"><p class="err">ليس لديك صلاحية الإدارة بهذا الحساب.</p></div>'+out;
  var pend=A.rows.filter(function(x){return !x.ok}).length;
  h+='<div class="tabs"><button data-atab="pending" class="'+(A.tab==="pending"?'act':'')+'">بانتظار الموافقة ('+pend+')</button><button data-atab="approved" class="'+(A.tab==="approved"?'act':'')+'">الموافق عليها</button><button data-atab="all" class="'+(A.tab==="all"?'act':'')+'">الكل</button><button data-atab="users" class="'+(A.tab==="users"?'act':'')+'">الحسابات ('+A.users.length+')</button></div>';
  if(A.msg)h+='<p class="err" role="alert">'+esc(A.msg)+'</p>';
  if(A.tab==="users"){
    if(A.uerr)h+='<div class="card"><p class="err">إدارة الحسابات غير مفعّلة بعد. شغّل كود SQL الخاص بها في Supabase ثم حدّث الصفحة.</p></div>';
    else if(!A.users.length)h+='<p class="mt">لا توجد حسابات.</p>';
    A.users.forEach(function(u){
      var mine=O.user&&u.id===O.user.id;
      h+='<div class="card"><div class="row" style="border:0;padding:0"><strong dir="ltr">'+esc(u.email||"")+'</strong>'+(u.is_admin?'<span class="okm" style="margin:0">مدير</span>':'')+'</div><div class="mt">'+(u.project?'المشروع: '+esc(u.project):'بلا مشروع')+' | أُنشئ '+fmtT(u.created_at)+'</div>'
       +(u.is_admin||mine?'<p class="mt">لا يمكن حذف حساب المدير من هنا.</p>':'<button class="sm del" style="margin-top:8px" data-aud="'+u.id+'">🗑️ حذف الحساب ومشاريعه</button>')+'</div>';
    });
    return h+out;
  }
  var rows=A.rows.filter(function(x){return A.tab==="all"||(A.tab==="pending"?!x.ok:x.ok)});
  if(!rows.length)h+='<p class="mt">لا توجد مشاريع في هذه القائمة.</p>';
  rows.forEach(function(x){
    h+='<div class="card"><div class="row" style="border:0;padding:0"><strong>'+esc(x.name)+'</strong><span class="'+(x.ok?'okm':'err')+'" style="margin:0">'+(x.ok?'موافق عليه':'بانتظار الموافقة')+'</span></div><div class="mt">'+esc(x.sub)+'</div>'
     +'<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">'
     +(x.ok?'<button class="sm del" data-ap="'+x.kind+':'+x.id+':0">إلغاء الموافقة</button>':'<button class="pri" data-ap="'+x.kind+':'+x.id+':1">موافقة</button>')
     +'<button class="sm" data-aren="'+x.kind+':'+x.id+'">✏️ تعديل الاسم</button><button class="sm del" data-adel="'+x.kind+':'+x.id+'">🗑️ حذف المشروع</button></div></div>';
  });
  return h+out;
}
function adminCall(fn,args,okMsg){
  A.msg="";
  sb.rpc(fn,args).then(function(r){
    if(r.error){A.msg="تعذّر التنفيذ: "+r.error.message;render();return}
    loadAdmin();
  });
}
document.addEventListener("click",function(e){
  var t=e.target.closest("button");if(!t)return;var d=t.dataset;
  if(t.id==="alogin"){
    A.msg="";
    sb.auth.signInWithPassword({email:$("aem").value.trim(),password:$("apw").value}).then(function(r){
      if(r.error){A.msg="البريد أو كلمة السر غير صحيحة.";render();return}
      O.user=r.data.user;loadAdmin();
    });return}
  if(d.atab){A.tab=d.atab;A.msg="";render();return}
  if(d.ap){
    var p=d.ap.split(":");
    adminCall("admin_set_approval",{kind:p[0],row_id:p[1],val:p[2]==="1"});return}
  if(d.aren){
    var q=d.aren.split(":"),row=A.rows.filter(function(x){return x.id===q[1]})[0];
    var nn=prompt("اكتب الاسم الجديد:",row?row.name:"");
    if(nn===null)return;nn=nn.trim();
    if(nn.length<2){A.msg="الاسم قصير جداً.";render();return}
    adminCall("admin_rename",{kind:q[0],row_id:q[1],new_name:nn});return}
  if(d.adel){
    var z=d.adel.split(":");
    if(!confirm("سيُحذف هذا المشروع نهائياً مع كل أطباقه وطلباته. لا يمكن التراجع. هل أنت متأكد؟"))return;
    adminCall("admin_delete_project",{kind:z[0],row_id:z[1]});return}
  if(d.aud){
    if(!confirm("سيُحذف هذا الحساب مع كل مشاريعه نهائياً. لا يمكن التراجع. هل أنت متأكد؟"))return;
    adminCall("admin_delete_user",{uid:d.aud});return}
  if(d.aout){sb.auth.signOut().then(function(){O.user=null;O.rest=null;O.listing=null;A.ok=false;A.loaded=false;render();});return}
});
window.addEventListener("hashchange",function(){if(location.hash==="#admin")loadAdmin();});
