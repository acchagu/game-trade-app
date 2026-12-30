const P=["PS","Switch","その他"], B=["ゲオ","Amazon","オンライン","DLC","その他"], S=["ゲオ","その他"];
let platform="",buyPlace="",sellPlace="",bonusPlace="",editingId=null;
const $=id=>document.getElementById(id);
const yen=n=>Number(n||0).toLocaleString("ja-JP")+"円";
const number=n=>Number(n)||0;
const dateToday=()=>{let d=new Date();return new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)};
function show(id){document.querySelectorAll(".screen").forEach(x=>x.classList.remove("active"));$(id).classList.add("active");scrollTo(0,0)}
function today(){$("buyDate").value=dateToday()}
function buttons(id,vals,get,set,other){
  const c=$(id);c.innerHTML="";
  vals.forEach(v=>{
    const b=document.createElement("button");b.type="button";b.textContent=v;b.className=v===get()?"sel":"";
    b.onclick=()=>{set(v);[...c.children].forEach(x=>x.classList.remove("sel"));b.classList.add("sel");if(other){const o=$(other);v==="その他"?(o.classList.remove("hidden"),o.focus()):(o.classList.add("hidden"),o.value="")}};
    c.appendChild(b);
  });
}
function build(){
  buttons("platformBtns",P,()=>platform,v=>platform=v,"platformOther");
  buttons("buyPlaceBtns",B,()=>buyPlace,v=>buyPlace=v,"buyPlaceOther");
  buttons("sellPlaceBtns",S,()=>sellPlace,v=>sellPlace=v,"sellPlaceOther");
  buttons("bonusPlaceBtns",S,()=>bonusPlace,v=>bonusPlace=v,"bonusPlaceOther");
}
function recs(){return JSON.parse(localStorage.getItem("gameTradeRecords")||"[]")}
function save(a){localStorage.setItem("gameTradeRecords",JSON.stringify(a))}
function bonusRecs(){return JSON.parse(localStorage.getItem("gameTradeBonusRecords")||"[]")}
function saveBonus(a){localStorage.setItem("gameTradeBonusRecords",JSON.stringify(a))}
function val(choice,other){if(choice==="その他"){let x=$(other).value.trim();return x?`その他：${x}`:"その他"}return choice}
function dlcsOf(record){return Array.isArray(record.dlcs)?record.dlcs:[]}
function dlcSum(record){return dlcsOf(record).reduce((sum,d)=>sum+number(d.price),0)}
function esc(s=""){const d=document.createElement("div");d.textContent=s??"";return d.innerHTML}
function readDlcRows(){
  return [...$("dlcRows").querySelectorAll(".dlc-row")].map(row=>({
    name:row.querySelector(".dlc-name").value.trim(),
    date:row.querySelector(".dlc-date").value,
    price:number(row.querySelector(".dlc-price").value)
  }));
}
function renumberDlcs(){
  [...$("dlcRows").children].forEach((row,i)=>row.querySelector(".dlc-number").textContent="DLC "+(i+1));
}
function addDlcRow(data={}){
  const row=document.createElement("div");row.className="dlc-row";
  row.innerHTML='<div class="dlc-head"><b class="dlc-number">DLC</b><button type="button" class="del dlc-remove">削除</button></div><label>DLC名称<input class="dlc-name" required placeholder="追加シナリオなど"></label><label>購入日<input class="dlc-date" type="date" required></label><label>購入価格<input class="dlc-price" type="number" min="0" step="1" required placeholder="0"></label>';
  row.querySelector(".dlc-name").value=data.name??"";
  row.querySelector(".dlc-date").value=data.date??dateToday();
  row.querySelector(".dlc-price").value=data.price??"";
  row.querySelector(".dlc-remove").onclick=()=>{row.remove();renumberDlcs();calc()};
  row.querySelector(".dlc-price").addEventListener("input",calc);
  $("dlcRows").appendChild(row);renumberDlcs();calc();
}
function calc(){
  const b=number($("buyPrice").value),s=number($("sellPrice").value),ds=readDlcRows().reduce((sum,d)=>sum+d.price,0),total=b+ds,n=total-s;
  $("calcDlc").textContent=yen(ds);$("calcBuy").textContent=yen(total);
  $("calcSell").textContent=yen(s);$("calcNet").textContent=yen(n);
  return{b,s,n};
}
$("addDlc").onclick=()=>addDlcRow();
["buyPrice","sellPrice"].forEach(id=>$(id).addEventListener("input",calc));
$("gameForm").onsubmit=e=>{
  e.preventDefault();
  if(!platform)return alert("機種を選んでください");
  if(!buyPlace)return alert("購入場所を選んでください");
  const dlcs=readDlcRows();
  if(dlcs.some(d=>!d.name||!d.date))return alert("DLCの名称と購入日を入力してください");
  let sd=$("sellDate").value,sp=number($("sellPrice").value);
  if((sd||sp)&&!sellPlace)return alert("売却場所を選んでください");
  const c=calc(),a=recs(),old=editingId===null?null:a.find(x=>x.id===editingId);
  const r={
    ...old,id:editingId??Date.now(),title:$("title").value.trim(),
    platform:val(platform,"platformOther"),buyDate:$("buyDate").value,
    buyPrice:c.b,buyPlace:val(buyPlace,"buyPlaceOther"),
    dlcs,sellDate:sd,sellPrice:c.s,sellTotal:c.s,
    sellPlace:sellPlace?val(sellPlace,"sellPlaceOther"):"",net:c.n
  };
  if(editingId!==null)save(a.map(x=>x.id===editingId?r:x));else save([r,...a]);
  resetGameForm();updateSummary();show("list");renderList();renderBonusList();
};
function resetGameForm(){
  $("gameForm").reset();editingId=null;platform=buyPlace=sellPlace="";
  $("sellPrice").value="";$("dlcRows").replaceChildren();
  ["platformOther","buyPlaceOther","sellPlaceOther"].forEach(id=>{$(id).classList.add("hidden");$(id).value=""});
  $("formTitle").textContent="ゲームを記録";$("gameSaveBtn").textContent="保存する";
  build();today();calc();
}
function splitChoice(value,choices){
  if(!value)return{choice:"",other:""};
  if(choices.includes(value))return{choice:value,other:""};
  if(value.startsWith("その他："))return{choice:"その他",other:value.slice(4)};
  return{choice:"その他",other:value};
}
function editGame(id){
  const r=recs().find(x=>x.id===id);if(!r)return;
  resetGameForm();editingId=id;
  $("title").value=r.title||"";$("buyDate").value=r.buyDate||"";$("buyPrice").value=r.buyPrice??0;
  $("sellDate").value=r.sellDate||"";$("sellPrice").value=r.sellPrice??0;
  const p=splitChoice(r.platform,P);platform=p.choice;$("platformOther").value=p.other;$("platformOther").classList.toggle("hidden",platform!=="その他");
  const bp=splitChoice(r.buyPlace,B);buyPlace=bp.choice;$("buyPlaceOther").value=bp.other;$("buyPlaceOther").classList.toggle("hidden",buyPlace!=="その他");
  const sp=splitChoice(r.sellPlace,S);sellPlace=sp.choice;$("sellPlaceOther").value=sp.other;$("sellPlaceOther").classList.toggle("hidden",sellPlace!=="その他");
  build();dlcsOf(r).forEach(addDlcRow);
  $("formTitle").textContent="ゲームを編集";$("gameSaveBtn").textContent="変更を保存";calc();show("form");
}
function fdate(s){if(!s)return"未売却";let[y,m,d]=String(s).split("-");return`${y}/${+m}/${+d}`}
function renderList(){
  const a=recs().sort((x,y)=>new Date(y.buyDate)-new Date(x.buyDate));
  $("count").textContent=`${a.length}本 記録中`;
  $("records").innerHTML=a.length?a.map((r,i)=>{
    const dlcs=dlcsOf(r),ds=dlcSum(r),total=number(r.buyPrice)+ds,sale=number(r.sellTotal??r.sellPrice);
    return `
    <div class="card">
      <h3>${esc(r.title)} <span class="badge">${esc(r.platform)}</span></h3>
      <div class="badges">
        <span class="badge">購入 ${esc(fdate(r.buyDate))}</span>
        <span class="badge">${esc(r.buyPlace)}</span>
        <span class="badge">売却 ${esc(fdate(r.sellDate))}</span>
        ${r.sellPlace?`<span class="badge">${esc(r.sellPlace)}</span>`:""}
      </div>
      <div class="money">
        <div><small>購入総額</small><b>${yen(total)}</b></div>
        <div><small>売却総額</small><b>${yen(sale)}</b></div>
        <div><small>実質負担額</small><b>${yen(total-sale)}</b></div>
      </div>
      ${dlcs.length?`<div class="dlc-details">
        <div class="dlc-detail-heading"><span>ソフト購入価格</span><b>${yen(r.buyPrice)}</b></div>
        <div class="dlc-detail-heading"><span>DLC ${dlcs.length}件</span><b>${yen(ds)}</b></div>
        ${dlcs.map(d=>`<div class="dlc-detail"><div>${esc(d.name)}<small>${esc(fdate(d.date))}</small></div><b>${yen(d.price)}</b></div>`).join("")}
      </div>`:""}
      ${r.sellDate?`<div class="badges" style="margin-top:8px"><span class="badge">買取 ${yen(r.sellPrice)}</span></div>`:""}
      <div class="card-actions"><button class="edit" data-edit="${i}">編集</button><button class="del" data-delete="${i}">削除</button></div>
    </div>`;
  }).join(""):'<div class="empty">まだ記録がありません</div>';
  $("records").querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>editGame(a[Number(b.dataset.edit)].id));
  $("records").querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>del(a[Number(b.dataset.delete)].id));
}
function del(id){if(!confirm("このゲームと登録されたDLCの記録を削除しますか？"))return;save(recs().filter(r=>r.id!==id));renderList();updateSummary()}
$("bonusFormEl").onsubmit=e=>{
  e.preventDefault();
  if(!bonusPlace)return alert("売却場所を選んでください");
  const amount=number($("bonusTotalInput").value);
  if(amount<=0)return alert("ボーナス総額を入力してください");
  const r={id:Date.now(),date:$("bonusDate").value,place:val(bonusPlace,"bonusPlaceOther"),games:$("bonusGames").value.trim(),amount};
  saveBonus([r,...bonusRecs()]);e.target.reset();bonusPlace="";
  $("bonusPlaceOther").classList.add("hidden");build();setBonusDateToday();updateSummary();
  alert("まとめ売りボーナスを保存しました");show("list");renderList();renderBonusList();
};
function setBonusDateToday(){$("bonusDate").value=dateToday()}
function renderBonusList(){
  const a=[...bonusRecs()].sort((x,y)=>new Date(y.date)-new Date(x.date));
  $("bonusCount").textContent=`${a.length}件 記録中`;
  $("bonusRecords").innerHTML=a.length?a.map((r,i)=>`
    <div class="bonus-card"><h3>${esc(r.place)}</h3>
      <div class="badges"><span class="badge">${esc(fdate(r.date))}</span>${r.games?`<span class="badge">${esc(r.games)}</span>`:""}</div>
      <div class="bonus-amount">＋${yen(r.amount)}</div><button class="del" data-bonus-delete="${i}">削除</button>
    </div>`).join(""):'<div class="empty">まとめ売りボーナスの記録はありません</div>';
  $("bonusRecords").querySelectorAll("[data-bonus-delete]").forEach(b=>b.onclick=()=>delBonus(a[Number(b.dataset.bonusDelete)].id));
}
function delBonus(id){if(!confirm("このボーナス記録を削除しますか？"))return;saveBonus(bonusRecs().filter(r=>r.id!==id));renderBonusList();updateSummary()}
function updateSummary(){
  const y=new Date().getFullYear(),prefix=String(y)+"-",a=recs(),ba=bonusRecs();
  const inYear=d=>typeof d==="string"&&d.startsWith(prefix);
  const software=a.filter(r=>inYear(r.buyDate)).reduce((sum,r)=>sum+number(r.buyPrice),0);
  const dlcs=a.reduce((sum,r)=>sum+dlcsOf(r).filter(d=>inYear(d.date)).reduce((s,d)=>s+number(d.price),0),0);
  const gameSales=a.filter(r=>inYear(r.sellDate)).reduce((sum,r)=>sum+number(r.sellPrice),0);
  const bonusSales=ba.filter(r=>inYear(r.date)).reduce((sum,r)=>sum+number(r.amount),0);
  const b=software+dlcs,t=gameSales+bonusSales;
  $("year").textContent=y;$("softwareTotal").textContent=yen(software);$("dlcTotal").textContent=yen(dlcs);
  $("buyTotal").textContent=yen(b);$("sellTotal").textContent=yen(t);$("netTotal").textContent=yen(b-t);
}
function exportBackup(){
  const data={records:recs(),bonuses:bonusRecs()};
  const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
  const url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download="game-trade-backup.json";document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
}
const isDate=d=>typeof d==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(d);
const isMoney=n=>typeof n==="number"&&Number.isFinite(n)&&n>=0;
function validBackup(data){
  if(!data||!Array.isArray(data.records)||!Array.isArray(data.bonuses))return false;
  const games=data.records.every(r=>r&&typeof r==="object"&&Number.isSafeInteger(r.id)&&typeof r.title==="string"&&typeof r.platform==="string"&&typeof r.buyPlace==="string"&&typeof r.sellPlace==="string"&&isDate(r.buyDate)&&(r.sellDate===""||isDate(r.sellDate))&&isMoney(r.buyPrice)&&isMoney(r.sellPrice)&&(r.sellTotal===undefined||isMoney(r.sellTotal))&&(r.dlcs===undefined||(Array.isArray(r.dlcs)&&r.dlcs.every(d=>d&&typeof d.name==="string"&&d.name.trim()&&isDate(d.date)&&isMoney(d.price)))));
  const bonuses=data.bonuses.every(r=>r&&typeof r==="object"&&Number.isSafeInteger(r.id)&&typeof r.place==="string"&&typeof r.games==="string"&&isDate(r.date)&&isMoney(r.amount));
  return games&&bonuses&&new Set(data.records.map(r=>r.id)).size===data.records.length&&new Set(data.bonuses.map(r=>r.id)).size===data.bonuses.length;
}
async function importBackup(file){
  if(!file)return;
  try{
    const data=JSON.parse(await file.text());
    if(!validBackup(data))throw new Error("Invalid backup");
    const count=data.records.reduce((s,r)=>s+dlcsOf(r).length,0);
    if(!confirm("ゲーム "+data.records.length+"本、DLC "+count+"件、ボーナス "+data.bonuses.length+"件を復元しますか？\n現在の記録は上書きされます。"))return;
    const previousGames=localStorage.getItem("gameTradeRecords"),previousBonuses=localStorage.getItem("gameTradeBonusRecords");
    try{save(data.records);saveBonus(data.bonuses)}catch(e){
      if(previousGames===null)localStorage.removeItem("gameTradeRecords");else localStorage.setItem("gameTradeRecords",previousGames);
      if(previousBonuses===null)localStorage.removeItem("gameTradeBonusRecords");else localStorage.setItem("gameTradeBonusRecords",previousBonuses);
      throw e;
    }
    updateSummary();renderList();renderBonusList();alert("復元が完了しました");
  }catch(e){alert("復元に失敗しました。ファイルを確認してください。")}
}
$("exportBtn").onclick=exportBackup;
$("importBtn").onclick=()=>$("backupInput").click();
$("backupInput").onchange=async()=>{await importBackup($("backupInput").files[0]);$("backupInput").value=""};
build();today();setBonusDateToday();calc();updateSummary();
