"use strict";
const $=id=>document.getElementById(id), uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const colors=["#658b79","#b18b75","#718ca7","#a08aa9","#b6a064","#648e91","#b27781"];
const themes={wechat:{name:"微信·浅色",bg:"#eceeef",head:"#f6f7f7",own:"#b8e5ad",other:"#ffffff",ink:"#191c1b"},qq:{name:"QQ 风格",bg:"#eff5fa",head:"#dbeaf6",own:"#bde4f8",other:"#ffffff",ink:"#17364c"},imessage:{name:"iMessage 风格",bg:"#ffffff",head:"#f0f3f8",own:"#427abe",other:"#ebedf0",ink:"#272e36"}};
function localTime(d=new Date()){return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16)}
const starter=()=>({active:"p1",projects:[{id:"p1",title:"未寄出的晚安",roles:[{id:"r1",name:"林栖",nick:"林栖",color:colors[0],avatar:""},{id:"r2",name:"周时",nick:"时",color:colors[1],avatar:""},{id:"r3",name:"许弥",nick:"小弥",color:colors[2],avatar:""}],active:"c1",chats:[{id:"c1",title:"林栖 & 周时",type:"private",members:["r1","r2"],skin:"wechat",view:"r1",speaker:"r1",times:true,messages:[{id:"m1",sender:"r2",text:"还醒着吗？",time:"2026-12-24T23:48"},{id:"m2",sender:"r1",text:"嗯，刚把灯关了。",time:"2026-12-24T23:49"},{id:"m3",sender:"r2",text:"今天路过那家店，发现它还开着。",time:"2026-12-24T23:49"},{id:"m4",sender:"r1",text:"你说的是以前常去的那家？",time:"2026-12-24T23:50"},{id:"m5",sender:"r2",text:"对。\n他们换了招牌，但门口的树还在。",time:"2026-12-24T23:51"}]},{id:"c2",title:"周末见面小组",type:"group",members:["r1","r2","r3"],skin:"qq",view:"r1",speaker:"r1",times:true,messages:[]},{id:"c3",title:"林栖 & 许弥",type:"private",members:["r1","r3"],skin:"imessage",view:"r1",speaker:"r1",times:true,messages:[]}]}]});
const KEY="echo-studio-v1";let state;try{state=JSON.parse(localStorage.getItem(KEY))||starter();if(!state.projects?.length)state=starter()}catch{state=starter()}
let filter="all",selected=null,preview=false,modalSave=null,toastTimer,drafts={},workspaceMode="write",imageLayout="long";
const p=()=>state.projects.find(x=>x.id===state.active)||state.projects[0];
const c=()=>p().chats.find(x=>x.id===p().active)||p().chats[0];
const role=id=>p().roles.find(x=>x.id===id)||{name:"未知角色",nick:"未知角色",color:"#82948b",avatar:""};
const name=id=>role(id).nick||role(id).name;
const avatar=(r)=>'<span class="avatar" style="background:'+esc(/^#[0-9a-f]{6}$/i.test(r.color)?r.color:colors[0])+'">'+(/^data:image\/(?:png|jpeg|webp|gif);base64,/i.test(r.avatar||"")?'<img src="'+esc(r.avatar)+'" alt="">':esc((r.nick||r.name||"?").slice(0,2)))+'</span>';
const opt=(id,label,sel)=>'<option value="'+esc(id)+'" '+(id===sel?"selected":"")+'>'+esc(label)+'</option>';
function toast(t){$("toast").textContent=t;$("toast").style.display="block";clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").style.display="none",3000)}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));$("saveStatus").textContent="● 已保存到本地";return true}catch{$("saveStatus").textContent="本地保存失败";toast("保存空间不足，请立即导出工程备份。");return false}}
function update(scroll=false){save();render(scroll)}
function syncWorkspace(){const canvas=workspaceMode==="canvas";$("workspace").classList.toggle("canvas-mode",canvas);$("writingArea").hidden=canvas;$("composer").hidden=canvas;$("canvasArea").hidden=!canvas;$("editChat").hidden=canvas;$("preview").hidden=!canvas;$("downloadCanvas").hidden=!canvas;for(const [id,active] of [["writeMode",!canvas],["canvasMode",canvas]]){$(id).classList.toggle("active",active);$(id).setAttribute("aria-pressed",String(active))}}
function setWorkspace(mode){if(mode==="canvas"&&!c())return;workspaceMode=mode;render();}
$("writeMode").onclick=()=>setWorkspace("write");$("canvasMode").onclick=()=>setWorkspace("canvas");$("canvasEdit").onclick=()=>setWorkspace("write");
function render(scroll=false){const project=p(),chat=c();state.active=project.id;if(chat)project.active=chat.id;
$("project").innerHTML=state.projects.map(x=>opt(x.id,x.title,project.id)).join("");
$("projectMeta").textContent=project.chats.length+" 场会话 · "+project.roles.length+" 位角色";
$("roleCount").textContent=project.roles.length+" 位角色";
const q=$("search").value.trim().toLowerCase();
$("conversations").innerHTML=project.chats.filter(x=>(filter==="all"||x.type===filter)&&x.title.toLowerCase().includes(q)).map(x=>{let last=x.messages.at(-1);return '<button class="chatrow '+(x.id===chat?.id?"active":"")+'" data-chat="'+esc(x.id)+'">'+avatar(x.type==="group"?{nick:"群",color:"#879b8a"}:role(x.members.find(v=>v!==x.view)||x.members[0]))+'<span class="chattext"><strong>'+esc(x.title)+'</strong><small>'+esc(last?last.recalled?name(last.sender)+" 撤回了一条消息":last.text:"暂无消息")+'</small></span><span class="chatmeta">'+esc(themes[x.skin]?.name.split(" ")[0].replace("风格","")||"")+'</span></button>'}).join("")||'<div class="empty">没有会话</div>';
$("roles").innerHTML=project.roles.map(r=>'<div class="role"><button type="button" class="avatar-action" data-avatar-role="'+esc(r.id)+'" aria-label="更换 '+esc(r.name)+' 的头像" title="更换头像">'+avatar(r)+'<span class="avatar-action-label">换头像</span></button><div class="roleinfo"><strong>'+esc(r.name)+'</strong><small>'+esc(r.nick||r.name)+(chat?.members.includes(r.id)?" · 当前会话":"")+'</small></div><button class="icon" data-role="'+esc(r.id)+'" title="编辑角色">✎</button></div>').join("")||'<p class="note">添加角色后即可创建会话。</p>';
$("skins").innerHTML=Object.entries(themes).map(([k,t])=>'<button class="skin '+(chat?.skin===k?"active":"")+'" data-skin="'+k+'" '+(!chat?"disabled":"")+'><span class="swatches" style="--sw:'+t.head+';--sw2:'+t.own+'"></span>'+t.name+'</button>').join("");
for(const id of ["editChat","preview","send","draft","switchTime","viewpoint","showTimes","export","canvasMode"])$(id).disabled=!chat;
if(!chat)workspaceMode="write";
syncWorkspace();
if(!chat){$("chatTitle").textContent="尚未创建会话";$("chatSubtitle").textContent="请先添加角色，再创建私聊或群聊";$("chatType").textContent="会话";$("editMessages").innerHTML='<div class="writing-empty">在左侧点击 ＋ 创建会话。</div>';$("count").textContent="0 条消息";$("speakers").innerHTML="";$("viewpoint").innerHTML="";$("inspector").innerHTML='<p class="note">尚无消息。</p>';$("draft").value="";$("draftCount").textContent="0 字";return}
$("chatTitle").textContent=chat.title;$("chatType").textContent=chat.type==="group"?"群聊":"私聊";$("chatSubtitle").textContent=chat.members.map(name).join(" · ");
$("count").textContent=chat.messages.length+" 条消息";$("viewpoint").innerHTML=chat.members.map(id=>opt(id,name(id),chat.view)).join("");$("showTimes").checked=chat.times;
$("speakers").innerHTML=chat.members.map(id=>'<button class="speaker '+(chat.speaker===id?"active":"")+'" data-speaker="'+esc(id)+'">'+avatar(role(id))+esc(name(id))+'</button>').join("");
let oldScroll=$("editMessages").scrollTop;
$("editMessages").innerHTML=chat.messages.map(m=>'<div class="edit-message '+(selected===m.id?"selected":"")+'"><button type="button" class="edit-message-main" data-message="'+esc(m.id)+'" aria-pressed="'+(selected===m.id)+'">'+avatar(role(m.sender))+'<span class="edit-message-body"><span class="edit-message-meta"><strong>'+esc(name(m.sender))+'</strong><time>'+esc(m.time.replace("T"," "))+'</time>'+(m.recalled?'<span class="recall-label">已撤回</span>':'')+'</span><span class="edit-message-text '+(m.recalled?"is-recalled":"")+'">'+esc(m.text)+'</span></span></button><div class="edit-message-actions"><button type="button" class="edit-message-action" data-message="'+esc(m.id)+'" aria-label="编辑 '+esc(name(m.sender))+' 的消息">编辑</button><button type="button" class="edit-message-delete" data-delete-message="'+esc(m.id)+'" aria-label="删除 '+esc(name(m.sender))+' 的消息">删除</button></div></div>').join("")||'<div class="writing-empty"><b>还没有对话</b><p>在下方选择发言角色并添加第一条消息。</p></div>';
$("editMessages").scrollTop=scroll?$("editMessages").scrollHeight:oldScroll;
if(workspaceMode==="canvas")refreshCanvas(chat);
$("draft").value=drafts[chat.id]||"";$("draftCount").textContent=$("draft").value.length+" 字";
$("preview").textContent="手机预览";
const msg=chat.messages.find(x=>x.id===selected);
$("inspector").innerHTML=msg&&!preview?'<label>发言角色<select id="editSender">'+chat.members.map(id=>opt(id,name(id),msg.sender)).join("")+'</select></label><label>消息内容<textarea id="editText" rows="4">'+esc(msg.text)+'</textarea></label><label>发送时间<input type="datetime-local" id="editTime" value="'+esc(msg.time)+'"></label><div class="actions"><button id="saveMessage" class="primary">保存修改</button><button id="toggleRecall">'+(msg.recalled?"恢复消息":"撤回消息")+'</button><button id="deleteMessage" class="danger">删除</button></div>':'<p class="note">选择一条对话，修改内容、角色或时间。</p>';
}
function openModal(title,body,onSave,label="保存"){ $("modalTitle").textContent=title;$("modalBody").innerHTML=body;$("confirmModal").textContent=label;$("confirmModal").disabled=false;modalSave=onSave;$("modal").showModal() }
function closeModal(){$("modal").close();modalSave=null}
$("closeModal").onclick=$("cancelModal").onclick=closeModal;
$("modalForm").onsubmit=async e=>{e.preventDefault();try{let result=await modalSave?.();if(result!==false)closeModal()}catch(err){toast(err.message||"操作失败")}};
function switchChat(id){p().active=id;selected=null;preview=false;$("messageTime").value="";$("timeRow").hidden=true;update(true)}
$("conversations").onclick=e=>{let b=e.target.closest("[data-chat]");if(b)switchChat(b.dataset.chat)};
$("filters").onclick=e=>{let b=e.target.closest("[data-filter]");if(!b)return;filter=b.dataset.filter;document.querySelectorAll("[data-filter]").forEach(x=>x.classList.toggle("selected",x===b));render()};
$("search").oninput=()=>render();
$("project").onchange=()=>{state.active=$("project").value;selected=null;preview=false;filter="all";$("search").value="";document.querySelectorAll("[data-filter]").forEach(x=>x.classList.toggle("selected",x.dataset.filter==="all"));update(true)};
$("newProject").onclick=()=>openModal("新建小说",'<label>小说名称<input id="projectName" required placeholder="输入作品名称" maxlength="80"></label>',()=>{let title=$("projectName").value.trim();if(!title)return false;let id=uid();state.projects.push({id,title,roles:[],chats:[],active:null});state.active=id;selected=null;preview=false;filter="all";$("search").value="";document.querySelectorAll("[data-filter]").forEach(x=>x.classList.toggle("selected",x.dataset.filter==="all"));update();toast("小说已创建，先添加角色吧。")});
$("renameProject").onclick=()=>openModal("重命名小说",'<label>小说名称<input required id="projectName" value="'+esc(p().title)+'" maxlength="80"></label>',()=>{let t=$("projectName").value.trim();if(!t)return false;p().title=t;update()});
function roleModal(id){let r=id?role(id):{name:"",nick:"",color:colors[p().roles.length%colors.length],avatar:""};
openModal(id?"编辑角色":"新建角色",'<label>角色姓名<input id="rName" required maxlength="40" value="'+esc(r.name)+'" placeholder="例如：林栖"></label><label>聊天昵称<input id="rNick" maxlength="40" value="'+esc(r.nick)+'" placeholder="留空则使用姓名"></label><label>头像底色<input id="rColor" type="color" value="'+esc(r.color)+'"></label><label>自定义头像（可选）<input id="rImage" type="file" accept="image/png,image/jpeg,image/webp,image/gif"></label>'+(r.avatar?'<label class="check"><input id="removeAvatar" type="checkbox"> 恢复文字头像</label>':"")+(id?'<button type="button" class="danger" id="removeRole">删除角色</button>':""),async()=>{let nm=$("rName").value.trim();if(!nm)return false;let a=$("removeAvatar")?.checked?"":r.avatar;let f=$("rImage").files[0];if(f)a=await resizeImage(f);let data={name:nm,nick:$("rNick").value.trim()||nm,color:$("rColor").value,avatar:a};if(id)Object.assign(r,data);else p().roles.push({id:uid(),...data});update()});
if(id)$("removeRole").onclick=()=>{if(p().chats.some(x=>x.members.includes(id))){toast("该角色仍在会话中，不能删除。");return}if(confirm("删除角色？")){p().roles=p().roles.filter(x=>x.id!==id);closeModal();update()}}}
async function resizeImage(f){if(!/^image\/(png|jpeg|webp|gif)$/.test(f.type))throw Error("请选择 PNG、JPG、WebP 或 GIF 图片");const url=URL.createObjectURL(f);try{let im=await loadImage(url);let cv=document.createElement("canvas");cv.width=cv.height=160;let x=Math.min(im.width,im.height);cv.getContext("2d").drawImage(im,(im.width-x)/2,(im.height-x)/2,x,x,0,0,160,160);return cv.toDataURL("image/png")}finally{URL.revokeObjectURL(url)}}
function loadImage(src){return new Promise((res,rej)=>{let im=new Image();im.onload=()=>res(im);im.onerror=()=>rej(Error("无法读取图片"));im.src=src})}
function avatarModal(id){
  const r=role(id),original=r.avatar||"";let candidate=original,revision=0,pending=false,error=false;
  openModal("更换角色头像",'<div class="avatar-dialog-preview" id="avatarPreview">'+avatar(r)+'</div><p class="avatar-dialog-name">'+esc(r.name)+'</p><label>选择新图片<input id="avatarFile" type="file" accept="image/png,image/jpeg,image/webp,image/gif"></label><p id="avatarHelp" class="note" aria-live="polite">支持 PNG、JPG、WebP、GIF。图片将居中裁剪为方形，保存后同步到此角色的所有会话。</p><button type="button" id="resetRoleAvatar">使用文字头像</button>',()=>{
    if(pending||error){return false}
    if(candidate===original){return true}
    r.avatar=candidate;
    if(!save()){r.avatar=original;return false}
    render();toast("头像已更新");return true
  },"保存头像");
  const input=$("avatarFile"),help=$("avatarHelp"),confirmButton=$("confirmModal");
  const defaultHelp="保存后将同步更新该角色在会话、预览和长图中的头像。";
  function refresh(){if($("avatarFile")!==input)return;$("avatarPreview").innerHTML=avatar({...r,avatar:candidate});help.textContent=defaultHelp;confirmButton.disabled=false}
  input.onchange=async()=>{
    const f=input.files[0];if(!f)return;let ticket=++revision;pending=true;error=false;confirmButton.disabled=true;help.textContent="正在处理图片…";
    try{const a=await resizeImage(f);if(ticket!==revision||$("avatarFile")!==input||!$("modal").open)return;candidate=a;pending=false;refresh();}
    catch(e){if(ticket!==revision||$("avatarFile")!==input||!$("modal").open)return;pending=false;error=true;help.textContent=e.message||"无法读取该图片，请重新选择。";confirmButton.disabled=true;input.value="";}
  };
  $("resetRoleAvatar").onclick=()=>{revision++;pending=false;error=false;candidate="";input.value="";refresh();};
}
$("newRole").onclick=()=>roleModal();$("roles").onclick=e=>{let a=e.target.closest("[data-avatar-role]");if(a){avatarModal(a.dataset.avatarRole);return}let b=e.target.closest("[data-role]");if(b)roleModal(b.dataset.role)};
function chatModal(edit=false){let x=edit?c():null;if(p().roles.length<2){toast("请先在角色库创建至少两个角色。");return}
openModal(edit?"会话设置":"新建会话",'<label>会话名称<input id="cName" maxlength="80" value="'+esc(x?.title||"")+'" placeholder="留空则使用参与者名称"></label><label>会话类型<select id="cType">'+opt("private","私聊",x?.type||"private")+opt("group","群聊",x?.type)+'</select></label><label>参与角色</label><div class="options">'+p().roles.map(r=>'<label class="check"><input type="checkbox" name="member" value="'+esc(r.id)+'" '+(x?.members.includes(r.id)?"checked":"")+'> '+esc(r.name)+"（"+esc(r.nick)+"）</label>").join("")+'</div><label>聊天皮肤<select id="cSkin">'+Object.entries(themes).map(([id,t])=>opt(id,t.name,x?.skin||"wechat")).join("")+'</select></label>'+(edit?'<button type="button" id="removeChat" class="danger">删除此会话</button>':""),()=>{let members=[...document.querySelectorAll('input[name="member"]:checked')].map(a=>a.value),type=$("cType").value;if((type==="private"&&members.length!==2)||(type==="group"&&members.length<3)){toast(type==="private"?"私聊需要选择两位角色。":"群聊需要至少三位角色。");return false}if(x?.messages.some(m=>!members.includes(m.sender))){toast("无法移除已经发过消息的角色。");return false}
let data={title:$("cName").value.trim()||members.map(name).join(" & "),type,members,skin:$("cSkin").value,view:members.includes(x?.view)?x.view:members[0],speaker:members.includes(x?.speaker)?x.speaker:members[0]};if(x){Object.assign(x,data);update()}else{let id=uid();p().chats.push({id,...data,times:true,messages:[]});switchChat(id)}});
if(edit)$("removeChat").onclick=()=>{if(confirm("删除此会话及全部消息？此操作无法撤销。")){p().chats=p().chats.filter(a=>a.id!==x.id);p().active=p().chats[0]?.id;selected=null;closeModal();update(true)}}}
$("newChat").onclick=()=>chatModal();$("editChat").onclick=()=>chatModal(true);
$("skins").onclick=e=>{let b=e.target.closest("[data-skin]");if(b&&c()){c().skin=b.dataset.skin;update()}};
$("viewpoint").onchange=()=>{c().view=$("viewpoint").value;update()};
$("showTimes").onchange=()=>{c().times=$("showTimes").checked;update()};
$("speakers").onclick=e=>{let b=e.target.closest("[data-speaker]");if(b){c().speaker=b.dataset.speaker;update();$("draft").focus()}};
$("draft").oninput=()=>{if(c())drafts[c().id]=$("draft").value;$("draftCount").textContent=$("draft").value.length+" 字"};
$("switchTime").onclick=()=>{$("timeRow").hidden=!$("timeRow").hidden;if(!$("messageTime").value)$("messageTime").value=localTime()};
$("resetTime").onclick=()=>{$("messageTime").value=localTime()};
function send(){let chat=c(),val=$("draft").value.trim();if(!chat||!val)return;let time=$("messageTime").value||localTime();chat.messages.push({id:uid(),sender:chat.speaker,text:val,time});drafts[chat.id]="";selected=null;update(true);$("draft").focus()}
$("send").onclick=send;$("draft").onkeydown=e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();send()}};
function removeMessage(chat,id){if(!chat||!chat.messages.some(m=>m.id===id))return;if(!confirm("删除这条消息？"))return;chat.messages=chat.messages.filter(m=>m.id!==id);if(selected===id)selected=null;update();toast("消息已删除")}
$("editMessages").onclick=e=>{let del=e.target.closest("[data-delete-message]");if(del){removeMessage(c(),del.dataset.deleteMessage);return}let b=e.target.closest("[data-message]");if(b){selected=b.dataset.message;render();if(matchMedia("(max-width:760px)").matches)$("inspector").scrollIntoView({block:"start",behavior:"smooth"})}};
$("inspector").onclick=e=>{let chat=c(),m=chat?.messages.find(a=>a.id===selected);if(!m)return;if(e.target.id==="saveMessage"){let t=$("editText").value.trim();if(!t||!$("editTime").value){toast("内容与时间不能为空");return}m.text=t;m.sender=$("editSender").value;m.time=$("editTime").value;update();toast("消息已修改")}if(e.target.id==="toggleRecall"){m.recalled=!m.recalled;update();toast(m.recalled?"已撤回，原文仍保留在编辑器中":"消息已恢复")}if(e.target.id==="deleteMessage")removeMessage(chat,m.id)};
$("preview").onclick=showPhonePreview;
function download(blob,filename){let url=URL.createObjectURL(blob);let a=document.createElement("a");a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function safeName(s){return s.replace(/[\\/:*?"<>|]/g,"_").slice(0,80)||"回声"}
function txt(chat){return chat.title+"\n"+themes[chat.skin].name+" · "+name(chat.view)+" 的视角\n\n"+chat.messages.map(m=>(chat.times?m.time.replace("T"," ")+"  ":"")+(m.recalled?recallText(chat,m):name(m.sender)+"：\n"+m.text)).join("\n\n")}
$("backup").onclick=()=>openModal("工程备份",'<p class="note">导出全部小说、角色、头像及聊天记录。导入会替换当前本地工程，请先备份。</p><div class="actions"><button type="button" id="backupDownload">下载 JSON</button><button type="button" id="backupImport">导入 JSON</button></div>',()=>true,"完成");
$("modalBody").addEventListener("click",e=>{if(e.target.id==="backupDownload"){download(new Blob([JSON.stringify(state,null,2)],{type:"application/json"}),"回声-工程备份.json");toast("工程备份已导出")}if(e.target.id==="backupImport")$("importFile").click()});
function valid(s){return s&&Array.isArray(s.projects)&&s.projects.length>0&&s.projects.every(p=>typeof p.id==="string"&&typeof p.title==="string"&&Array.isArray(p.roles)&&p.roles.every(r=>typeof r.id==="string"&&typeof r.name==="string"&&typeof r.nick==="string")&&Array.isArray(p.chats)&&p.chats.every(c=>typeof c.id==="string"&&typeof c.title==="string"&&["private","group"].includes(c.type)&&themes[c.skin]&&Array.isArray(c.members)&&c.members.length>=2&&c.members.every(id=>p.roles.some(r=>r.id===id))&&c.members.includes(c.view)&&c.members.includes(c.speaker)&&Array.isArray(c.messages)&&c.messages.every(m=>typeof m.id==="string"&&typeof m.text==="string"&&typeof m.time==="string"&&c.members.includes(m.sender))))}
$("importFile").onchange=async()=>{try{let f=$("importFile").files[0];if(!f)return;let data=JSON.parse(await f.text());if(!valid(data))throw Error("不是有效的回声工程备份");if(confirm("导入后会替换本地工程，确定继续？")){state=data;drafts={};selected=null;preview=false;filter="all";$("search").value="";closeModal();update(true);toast("工程已导入")}}catch(e){toast(e.message)}finally{$("importFile").value=""}};
$("export").onclick=()=>{openModal("导出聊天记录",'<label>导出范围<select id="exportScope"><option value="chat">当前会话</option><option value="project">整部小说（仅文本）</option></select></label><label>导出格式<select id="exportFormat"><option value="png">PNG 聊天长图</option><option value="txt">TXT 纯文本</option></select></label><label id="exportLayoutField">图片尺寸<select id="exportLayout">'+opt("long","完整长图",imageLayout)+opt("screen","手机分屏（780 × 1688 PNG）",imageLayout)+'</select></label><p class="note">手机分屏按消息边界分页，每张保留标题栏及输入栏；多张图片将打包为 ZIP。长图保留原有导出方式。</p>',async()=>{let scope=$("exportScope").value,format=$("exportFormat").value,chat=c();if(scope==="project"&&format==="png"){toast("整部小说请选择 TXT 格式");return false}if(format==="txt"){let content=scope==="project"?p().title+"\n\n"+p().chats.map(txt).join("\n\n----------------\n\n"):txt(chat);download(new Blob(["\ufeff",content],{type:"text/plain;charset=utf-8"}),safeName(scope==="project"?p().title:chat.title)+".txt")}else{toast("正在生成聊天长图…");await exportPNG(chat,$("exportLayout").value)}toast("导出完成") },"导出");$("exportFormat").onchange=()=>{$("exportLayoutField").hidden=$("exportFormat").value!=="png"};};

function phoneClock(chat){return chat.messages.at(-1)?.time?.slice(11,16)||"09:41"}
function timeStamp(chat,i){if(!chat.times)return "";let m=chat.messages[i],prev=chat.messages[i-1];const day=m.time.slice(0,10),time=m.time.slice(11,16);if(!prev||prev.time.slice(0,10)!==day){let [y,mo,d]=day.split("-");return y+"年"+Number(mo)+"月"+Number(d)+"日 "+time}let delta=new Date(m.time)-new Date(prev.time);return delta>=5*60000||delta<0?time:""}
function recallText(chat,m){return (m.sender===chat.view?"你":name(m.sender))+" 撤回了一条消息"}
function rounded(ctx,x,y,w,h,r,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
function lines(ctx,text,width){let all=[];for(let para of String(text).split("\n")){let line="";for(let ch of Array.from(para)){if(line&&ctx.measureText(line+ch).width>width){if(/[，。！？、；：）】》”’…,.!?;:]/.test(ch)&&Array.from(line).length>1){let chars=Array.from(line);let last=chars.pop();all.push(chars.join(""));line=last+ch}else{all.push(line);line=ch}}else line+=ch}all.push(line)}return all}
const PHONE={w:390,scale:2,maxHeight:7400,minHeight:740,header:84,footer:60,pad:13,avatar:39,gap:10,maxBubble:268,line:23,bubblePad:11,space:17,avatarRadius:7,bubbleRadius:9,stampH:38};
const LIGHT_PHONE={...PHONE,w:390,minHeight:844,header:84,footer:70,pad:11,avatar:38,gap:12,maxBubble:260,line:23,space:16,avatarRadius:6,bubbleRadius:7,stampH:38};
const SCREEN_HEIGHT=844;
const phoneSpec=(chat,mode="long")=>{let spec=chat.skin==="wechat"?LIGHT_PHONE:PHONE;return mode==="screen"?{...spec,maxHeight:SCREEN_HEIGHT,minHeight:SCREEN_HEIGHT}:spec};
const fontFamily='-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif';
function phoneTitle(chat){return chat.type==="group"?chat.title+"（"+chat.members.length+"）":name(chat.members.find(id=>id!==chat.view)||chat.members[0])}
function createLayout(chat,measure,mode="long"){
  const spec=phoneSpec(chat,mode),max=spec.maxHeight-spec.header-spec.footer-32,extra=chat.skin==="wechat"?16:18;
  measure.font="16px "+fontFamily;
  const pages=[[]];let height=0;
  function next(){if(pages.at(-1).length){pages.push([]);height=0}}
  function add(row){if(height+row.h>max)next();pages.at(-1).push(row);height+=row.h}
  chat.messages.forEach((m,i)=>{
    const stamp=timeStamp(chat,i),stampH=stamp?spec.stampH:0;
    if(m.recalled){add({m,stamp,stampH,recall:true,h:stampH+34});return}
    const own=m.sender===chat.view,showName=chat.type==="group"&&!own,nameH=showName?(chat.skin==="wechat"?19:20):0;
    const ls=lines(measure,m.text,spec.maxBubble-2*spec.bubblePad);
    const rowHeight=(n,sh)=>sh+Math.max(spec.avatar,n*spec.line+extra+nameH)+spec.space;
    // Ordinary bubbles remain intact; only a bubble taller than an entire screen can be split.
    const oversized=mode==="screen"&&rowHeight(ls.length,stampH)>max;
    for(let start=0;start<ls.length;){
      const sh=start===0?stampH:0;
      let maxLines;
      if(mode!=="screen"){maxLines=Math.max(1,Math.floor((spec.maxHeight-spec.header-spec.footer-150)/spec.line));}
      else if(!oversized){maxLines=ls.length;}
      else{
        const capacity=()=>Math.floor((max-height-sh-nameH-extra-spec.space)/spec.line);
        if(capacity()<Math.min(2,ls.length-start))next();
        maxLines=Math.max(1,capacity());
      }
      const part=ls.slice(start,start+maxLines),bw=Math.min(spec.maxBubble,Math.max(chat.skin==="wechat"?40:36,...part.map(l=>measure.measureText(l).width+2*spec.bubblePad))),bh=part.length*spec.line+extra;
      add({m,stamp:start===0?stamp:"",stampH:sh,own,showName,ls:part,bw,bh,nameH,h:rowHeight(part.length,sh)});
      start+=part.length;
      if(oversized&&start<ls.length)next();
    }
  });
  return pages;
}
function drawText(ctx,text,x,y,size,color,align="left",weight="",maxWidth){ctx.font=(weight?weight+" ":"")+size+"px "+fontFamily;ctx.fillStyle=color;ctx.textAlign=align;if(maxWidth)ctx.fillText(text,x,y,maxWidth);else ctx.fillText(text,x,y)}
function drawTail(ctx,x,y,own,color){ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(own?6:-6),y+5);ctx.lineTo(x,y+10);ctx.closePath();ctx.fill()}
function drawPhone(chat,page,index,total,images,mode="long"){let s=phoneSpec(chat,mode),t=themes[chat.skin],light=chat.skin==="wechat",W=s.w,H=mode==="screen"?SCREEN_HEIGHT:Math.max(s.minHeight,s.header+16+page.reduce((v,r)=>v+r.h,0)+s.footer+10),cv=document.createElement("canvas");cv.width=W*s.scale;cv.height=H*s.scale;cv.style.width="min("+W+"px,100%)";cv.setAttribute("role","img");cv.setAttribute("aria-label",phoneTitle(chat)+" 聊天记录"+(total>1?" 第 "+(index+1)+" 段":""));let clock=mode==="screen"?(page.at(-1)?.m.time?.slice(11,16)||phoneClock(chat)):phoneClock(chat);let ctx=cv.getContext("2d");ctx.scale(s.scale,s.scale);ctx.fillStyle=t.bg;ctx.fillRect(0,0,W,H);ctx.fillStyle=t.head;ctx.fillRect(0,0,W,s.header);
if(light){
  drawText(ctx,"回声 · 虚构",15,21,11,"#66756f","left","600");drawText(ctx,clock,W-15,22,15,"#262a29","right","600");
  rounded(ctx,13,44,28,28,8,"#e0eae5");drawText(ctx,"回",27,63,15,"#386351","center","600");
  const suffix=chat.type==="group"?"（"+chat.members.length+"）":"";
  let title=chat.type==="group"?chat.title:phoneTitle(chat);
  ctx.font="600 17px "+fontFamily;
  const maxTitleWidth=W-146;
  if(ctx.measureText(title+suffix).width>maxTitleWidth){
    const chars=Array.from(title);while(chars.length&&ctx.measureText(chars.join("")+"…"+suffix).width>maxTitleWidth)chars.pop();
    title=chars.join("")+"…";
  }
  drawText(ctx,title+suffix,W/2,64,17,"#191c1b","center","600");
  rounded(ctx,W-65,46,52,25,12,"#e7ebea");
  ctx.fillStyle="#52625c";
  for(const dx of [-7,0,7]){ctx.beginPath();ctx.arc(W-39+dx,58.5,1.8,0,Math.PI*2);ctx.fill();}
  ctx.fillStyle="#d8dddc";ctx.fillRect(0,s.header-1,W,1);
}else{
  drawText(ctx,clock,17,19,13,t.ink,"left","600");drawText(ctx,"回声 · 虚构",W/2,19,10,"#768078","center","600");drawText(ctx,"▂▄▆  ▰",W-17,19,12,t.ink,"right");
  drawText(ctx,"‹",17,61,29,"#677e72");drawText(ctx,phoneTitle(chat),45,50,17,t.ink,"left","600",W-100);drawText(ctx,chat.type==="group"?"群聊 · "+chat.members.length+" 人":"私聊",45,68,11,"#7b847b");drawText(ctx,"···",W-18,57,23,"#677e72","right");ctx.fillStyle="#dce1dc";ctx.fillRect(0,s.header-1,W,1);
}
let y=s.header+(light?12:16);
for(let row of page){let startY=y,m=row.m;if(row.stamp){if(light){drawText(ctx,row.stamp,W/2,y+15,13,"#939b98","center")}else drawText(ctx,row.stamp,W/2,y+17,12,"#7b817b","center");y+=row.stampH}
if(row.recall){drawText(ctx,recallText(chat,m),W/2,y+16,12,"#79817a","center","",W-26);y=startY+row.h;continue}
let own=row.own,ax=own?W-s.pad-s.avatar:s.pad,bx=own?ax-s.gap-row.bw:ax+s.avatar+s.gap,r=role(m.sender),by=y+row.nameH;
rounded(ctx,ax,y,s.avatar,s.avatar,s.avatarRadius,r.color||colors[0]);if(images[m.sender]){ctx.save();ctx.beginPath();ctx.roundRect(ax,y,s.avatar,s.avatar,s.avatarRadius);ctx.clip();ctx.drawImage(images[m.sender],ax,y,s.avatar,s.avatar);ctx.restore()}else drawText(ctx,name(m.sender).slice(0,2),ax+s.avatar/2,y+24,13,"#fff","center","600");
if(row.showName)drawText(ctx,name(m.sender),bx+(light?0:2),y+13,12,light?"#7c8582":"#707b74","left","",light?s.maxBubble:row.bw);
let bg=own?t.own:t.other;rounded(ctx,bx,by,row.bw,row.bh,s.bubbleRadius,bg);drawTail(ctx,own?bx+row.bw:bx,by+12,own,bg);
row.ls.forEach((l,k)=>drawText(ctx,l,bx+s.bubblePad,by+(light?24:25)+k*s.line,16,own&&chat.skin==="imessage"?"#fff":t.ink));
y=startY+row.h}
const fy=H-s.footer;
if(light){
  ctx.fillStyle="#f6f7f7";ctx.fillRect(0,fy,W,s.footer);ctx.fillStyle="#d8dddc";ctx.fillRect(0,fy,W,1);
  rounded(ctx,12,fy+17,34,36,9,"#e3e9e6");drawText(ctx,"＋",29,fy+41,22,"#476357","center");
  rounded(ctx,56,fy+17,W-132,36,9,"#fff");drawText(ctx,"消息",67,fy+40,14,"#a0a8a4");
  rounded(ctx,W-66,fy+17,54,36,9,"#e0eae1");drawText(ctx,"发送",W-39,fy+40,13,"#3f6650","center","600");
}else{
  ctx.fillStyle=t.head;ctx.fillRect(0,fy,W,s.footer);ctx.fillStyle="#dce1dc";ctx.fillRect(0,fy,W,1);rounded(ctx,12,fy+9,30,32,10,"#dce5dd");drawText(ctx,"＋",27,fy+32,22,"#51655a","center");rounded(ctx,52,fy+9,W-124,34,9,"#fff");drawText(ctx,"消息",63,fy+31,13,"#a3aaa3");rounded(ctx,W-62,fy+9,50,34,9,"#d9e8dc");drawText(ctx,"发送",W-37,fy+31,12,"#52725b","center","600");
}
if(total>1&&mode!=="screen")drawText(ctx,(index+1)+"/"+total,W/2,fy+54,10,"#7b817b","center");return cv}
async function preparePhone(chat,mode="long"){const measure=document.createElement("canvas").getContext("2d");const pages=createLayout(chat,measure,mode),images={};await Promise.all(chat.members.map(async id=>{let a=role(id).avatar;if(a)try{images[id]=await loadImage(a)}catch{}}));return {pages,images}}
function placePages(target,canvases,mode){
  if(mode!=="screen"){target.replaceChildren(...canvases);return}
  const nodes=canvases.map((cv,i)=>{const figure=document.createElement("figure");figure.className="screen-page";const cap=document.createElement("figcaption");cap.textContent="第 "+(i+1)+" / "+canvases.length+" 屏";figure.append(cap,cv);return figure});target.replaceChildren(...nodes);
}
function screenHint(n){return n+" 屏 · 780 × 1688 px"}
function downloadLabel(n,mode){return mode==="screen"?(n>1?"下载 "+n+" 张图片（ZIP）":"下载分屏 PNG"):"下载长图"}
let canvasKey="",canvasTicket=0,canvasImages=[];
async function refreshCanvas(chat){const mode=imageLayout,key=JSON.stringify([chat,chat.members.map(role),mode]);if(canvasKey===key)return;canvasKey=key;let ticket=++canvasTicket;canvasImages=[];$("canvasLayout").value=mode;$("canvasSkin").textContent=themes[chat.skin].name;$("canvasHint").textContent=name(chat.view)+" 的视角";$("downloadCanvas").disabled=true;$("downloadCanvas").textContent=mode==="screen"?"生成分屏中…":"下载长图";$("canvasPages").innerHTML='<p class="canvas-loading">正在生成画布…</p>';
try{const {pages,images}=await preparePhone(chat,mode);if(ticket!==canvasTicket)return;canvasImages=pages.map((page,i)=>drawPhone(chat,page,i,pages.length,images,mode));placePages($("canvasPages"),canvasImages,mode);$("canvasPages").scrollTop=0;$("canvasHint").textContent=name(chat.view)+" 的视角 · "+chat.messages.length+" 条消息"+(mode==="screen"?" · "+screenHint(pages.length):pages.length>1?" · "+pages.length+" 张长图":"");$("downloadCanvas").textContent=downloadLabel(pages.length,mode);$("downloadCanvas").disabled=false}catch(e){if(ticket!==canvasTicket)return;canvasKey="";$("canvasPages").textContent="画布生成失败："+e.message;}}
$("canvasLayout").onchange=()=>{imageLayout=$("canvasLayout").value;if(c())refreshCanvas(c())};
$("downloadCanvas").onclick=async()=>{if(!canvasImages.length)return;const ticket=canvasTicket,images=canvasImages.slice(),title=c().title,mode=imageLayout;$("downloadCanvas").disabled=true;try{await downloadCanvases(images,title,mode);toast("导出完成")}catch(e){toast(e.message)}finally{if(ticket===canvasTicket)$("downloadCanvas").disabled=false}};
let previewCanvases=[],previewChatName="",previewTicket=0,previewMode="long";
async function showPhonePreview(){let chat=c();if(!chat)return;let ticket=++previewTicket,mode=imageLayout;previewMode=mode;previewCanvases=[];previewChatName=chat.title;$("previewLayout").value=mode;$("previewDownload").disabled=true;$("previewPages").innerHTML='<div class="loading">正在生成手机预览…</div>';$("previewHint").textContent="与导出图片一致";if(!$("phonePreview").open)$("phonePreview").showModal();try{let {pages,images}=await preparePhone(chat,mode);if(ticket!==previewTicket||!$("phonePreview").open)return;previewCanvases=pages.map((page,i)=>drawPhone(chat,page,i,pages.length,images,mode));placePages($("previewPages"),previewCanvases,mode);$("previewPages").scrollTop=0;$("previewHint").textContent=mode==="screen"?screenHint(pages.length):pages.length>1?"共 "+pages.length+" 段 · 与导出长图一致":"与导出长图一致";$("previewDownload").textContent=mode==="screen"?downloadLabel(pages.length,mode):"下载 PNG";$("previewDownload").disabled=false}catch(e){if(ticket===previewTicket)$("previewPages").textContent="预览生成失败："+e.message}}
$("previewLayout").onchange=()=>{imageLayout=$("previewLayout").value;if(c()&&workspaceMode==="canvas")refreshCanvas(c());showPhonePreview()};
$("previewClose").onclick=()=>$("phonePreview").close();
$("phonePreview").addEventListener("close",()=>{previewTicket++;previewCanvases=[];$("previewPages").innerHTML=""});
// Store PNG files without further compression in a standard ZIP archive.
// A single download avoids browser restrictions on multiple automatic downloads.
const crcTable=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let b=0;b<8;b++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0});
function crc32(bytes){let c=0xffffffff;for(let b of bytes)c=crcTable[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0}
function zipHeader(n){let bytes=new Uint8Array(n),v=new DataView(bytes.buffer);return {bytes,u16:(o,x)=>v.setUint16(o,x,true),u32:(o,x)=>v.setUint32(o,x,true)}}
async function zipFiles(files){
  const parts=[],central=[];let offset=0,centralSize=0;const enc=new TextEncoder();
  for(let f of files){
    const name=enc.encode(f.name),data=new Uint8Array(await f.blob.arrayBuffer()),crc=crc32(data),size=data.byteLength;
    if(offset+size>0xffffffff||files.length>65535)throw Error("图片数量或体积过大，请分批导出");
    const l=zipHeader(30);l.u32(0,0x04034b50);l.u16(4,20);l.u16(6,0x800);l.u16(12,0x21);l.u32(14,crc);l.u32(18,size);l.u32(22,size);l.u16(26,name.length);
    const d=zipHeader(46);d.u32(0,0x02014b50);d.u16(4,20);d.u16(6,20);d.u16(8,0x800);d.u16(14,0x21);d.u32(16,crc);d.u32(20,size);d.u32(24,size);d.u16(28,name.length);d.u32(42,offset);
    parts.push(l.bytes,name,data);central.push(d.bytes,name);offset+=30+name.length+size;centralSize+=46+name.length;
  }
  const end=zipHeader(22);end.u32(0,0x06054b50);end.u16(8,files.length);end.u16(10,files.length);end.u32(12,centralSize);end.u32(16,offset);return new Blob([...parts,...central,end.bytes],{type:"application/zip"});
}
async function downloadCanvases(canvases,title,mode="long"){
  const files=[],base=safeName(title),digits=Math.max(2,String(canvases.length).length);
  for(let i=0;i<canvases.length;i++){const blob=await new Promise(res=>canvases[i].toBlob(res,"image/png"));if(!blob)throw Error("图片生成失败，请尝试文本导出");let filename=mode==="screen"?base+"-第"+String(i+1).padStart(digits,"0")+"屏.png":base+(canvases.length>1?"-"+(i+1):"")+".png";if(mode==="screen"&&canvases.length>1)files.push({name:filename,blob});else download(blob,filename)}
  if(files.length)download(await zipFiles(files),base+"-手机分屏.zip");
}
$("previewDownload").onclick=async()=>{let cvs=previewCanvases.slice(),title=previewChatName,mode=previewMode,ticket=previewTicket;if(!cvs.length)return;$("previewDownload").disabled=true;try{await downloadCanvases(cvs,title,mode);toast("导出完成")}catch(e){toast(e.message)}finally{if(ticket===previewTicket)$("previewDownload").disabled=false}};
async function exportPNG(chat,mode="long"){let {pages,images}=await preparePhone(chat,mode);await downloadCanvases(pages.map((page,i)=>drawPhone(chat,page,i,pages.length,images,mode)),chat.title,mode)}
render(true);save();
