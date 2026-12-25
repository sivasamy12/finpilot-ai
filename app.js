const $ = id => document.getElementById(id)
const money = n => (n/100).toLocaleString('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:n%100?2:0})
const esc = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const pad = n => String(n).padStart(2,'0')
const now = new Date()
const current = now.getFullYear()+'-'+pad(now.getMonth()+1)
const shift = (m,i) => {
  const d = new Date(m+'-01T00:00Z')
  d.setUTCMonth(d.getUTCMonth()+i)
  return d.toISOString().slice(0,7)
}
const colors=['#e3ae51','#87a9e4','#27795f','#a391ca','#e58c70','#a2cf65','#55bfc1','#a8b1aa']
function sample(){
  const rows=[]
  for(let i=-5;i<=0;i++){
    const m=shift(current,i)
    const data=[['Salary',65000],['Apartment rent',-14000],['Fresh groceries',-3650],
      ['Airtel broadband',-950],['Uber rides',-1290],['Myntra',-2150],['Netflix',-499],
      ['Cafe lunch',-865],['Electricity',-1720],['IRCTC train',-[2600,5600,1300,8200,4600,3650][i+5]]]
    data.forEach(([name,sum],j)=>rows.push(entry(m+'-'+pad(Math.min(i?28:now.getDate(),1+j*2)),name,String(sum),'',[])))
  }
  return {rows,limits:{[current]:35000}}
}
let demo=true, state, month=current
const key=()=>demo?'finpilot-demo-v1':'finpilot-personal-v1'
function load(){
  state=JSON.parse(localStorage.getItem(key())) || (demo?sample():{rows:[],limits:{}})
  $('search').value=''
  month=current
  render()
}
function save(next){
  try {localStorage.setItem(key(),JSON.stringify(next))}
  catch {throw Error('Storage unavailable. Changes were not saved.')}
  state=next
  render()
}
const options = cat => categories.map(c=>'<option '+(c===cat?'selected':'')+'>'+c+'</option>').join('')
function render(){
  $('month').value=month
  $('mode').textContent=demo?'Sample data':'Personal'
  $('toggle').textContent=demo?'Use my own data':'View demo'
  $('reset').textContent=demo?'Reset demo':'Clear personal data'
  const {income,spent,net}=totals(state.rows,month)
  const limit=state.limits[month]*100
  $('caption').textContent=demo?'Explore six months of fictional transactions.':'Your personal ledger on this device.'
  $('balance').innerHTML='<small>Net cash flow</small><div class="amount">'+money(net)+'</div><div class="row"><div><small>↙ Income</small><b>'+money(income)+'</b></div><div><small>↗ Expenses</small><b>'+money(spent)+'</b></div></div>'
  $('budget').innerHTML='<div class="row"><h2>Monthly budget</h2><button id="edit">'+(limit?'Edit limit':'Set limit')+'</button></div>'+
    (limit?'<div class="amount">'+money(Math.abs(limit-spent))+' <small>'+(spent>limit?'over budget':'left')+'</small></div><div class="track"><div style="width:'+Math.min(100,100*spent/limit)+'%;background:'+(spent>limit?'#c85343':'#66b28f')+'"></div></div><p>'+money(spent)+' spent of '+money(limit)+'</p>':'<p>Choose a spending limit for this month.</p>')
  $('edit').onclick=()=>openForm('Monthly budget',field('Limit in rupees','limit','number','min="1" max="999999999" value="'+(limit/100||'')+'"'),f=>save({...state,limits:{...state.limits,[month]:Number(f.limit)}}))
  const months=Array.from({length:6},(_,i)=>shift(month,i-5))
  const sums=months.map(m=>totals(state.rows,m).spent)
  $('trend').innerHTML='<div class="row"><h2>Spending trend</h2><small>Last 6 months</small></div><div class="chart">'+months.map((m,i)=>'<div class="bar" title="'+money(sums[i])+'" style="height:'+100*sums[i]/Math.max(...sums,1)+'%"><small>'+new Intl.NumberFormat('en-IN',{notation:'compact',maximumFractionDigits:1}).format(sums[i]/100)+'</small><span>'+new Date(m+'-01T12:00Z').toLocaleString('en',{month:'short',timeZone:'UTC'})+'</span></div>').join('')+'</div>'
  const breakdown=categories.map((cat,i)=>({cat,color:colors[i],sum:totals(state.rows.filter(r=>r.cat===cat),month).spent})).filter(x=>x.sum).sort((a,b)=>b.sum-a.sum)
  $('split').innerHTML='<h2>Where it went</h2>'+(spent?'<div class="slice">'+breakdown.map(x=>'<div style="flex:'+x.sum+';background:'+x.color+'"></div>').join('')+'</div>'+breakdown.map(x=>'<div class="row item"><span><i class="dot" style="background:'+x.color+'"></i>'+x.cat+'</span><b>'+money(x.sum)+'</b></div>').join(''):'<p>No expenses this month.</p>')
  historyList()
}
function historyList(){
  const found=state.rows.map((r,i)=>({...r,i})).filter(r=>r.date.startsWith(month)&&r.name.toLowerCase().includes($('search').value.toLowerCase())).sort((a,b)=>b.date.localeCompare(a.date)||b.i-a.i)
  $('history').innerHTML=found.map(r=>'<div class="tx"><div>'+esc(r.name)+'<small>'+r.date+(r.amount<0&&!r.manual?' · Auto':'')+'</small></div>'+(r.amount<0?'<select aria-label="Category for transaction '+r.i+'" data-id="'+r.i+'">'+options(r.cat)+'</select>':'<small>Income</small>')+'<b class="'+(r.amount>0?'green':'')+'">'+money(r.amount)+'</b><button aria-label="Delete transaction" data-id="'+r.i+'">×</button></div>').join('')||'<p>No matching transactions.</p>'
}
$('history').onchange=e=>save({...state,rows:state.rows.map((r,i)=>i===Number(e.target.dataset.id)?{...r,cat:e.target.value,manual:true}:r)})
$('history').onclick=e=>{
  if(e.target.tagName==='BUTTON'&&confirm('Delete this transaction?')) save({...state,rows:state.rows.filter((r,i)=>i!==Number(e.target.dataset.id))})
}
function field(label,id,type,attrs=''){
  return '<label>'+label+'<input required name="'+id+'" type="'+type+'" '+attrs+'></label>'
}
function openForm(title,fields,submit){
  $('fields').innerHTML=fields
  $('title').textContent=title
  $('save').textContent=title==='Import CSV'?'Import':'Save'
  $('error').textContent=''
  $('form').onsubmit=async e=>{
    e.preventDefault()
    $('save').disabled=true
    try {await submit(Object.fromEntries(new FormData(e.target)));$('modal').close()}
    catch(err){$('error').textContent=err.message}
    finally{$('save').disabled=false}
  }
  $('modal').showModal()
}
$('close').onclick=()=>$('modal').close()
$('add').onclick=()=>{
  openForm('Add transaction','<label>Type<select name="kind"><option>Expense</option><option>Income</option></select></label>'+
    field('Description','name','text','maxlength="100"')+field('Amount in rupees','amount','number','min="0.01" step="0.01"')+
    field('Date','date','date','value="'+month+'-'+(month===current?pad(now.getDate()):'01')+'"')+
    '<label id="choose">Category<select name="cat"><option value="">Auto-detect</option>'+options()+'</select></label><p id="hint"></p>',f=>{
      const exp=f.kind==='Expense'
      const r=entry(f.date,f.name,(exp?'-':'')+f.amount,exp?f.cat:'',state.rows)
      month=r.date.slice(0,7)
      $('search').value=''
      save({...state,rows:[...state.rows,r]})
    })
  $('fields').oninput=()=>{
    const f=Object.fromEntries(new FormData($('form')))
    if(!f.kind)return
    $('choose').hidden=f.kind==='Income'
    $('hint').textContent=f.kind==='Expense'&&!f.cat&&f.name?'Suggested category: '+predict(f.name,state.rows):''
  }
}
$('import').onclick=()=>openForm('Import CSV','<p>Use date,description,amount with optional category. Enter expenses as negative numbers.</p><p>2026-01-15,Uber,-220.50</p><p>Imports append all rows, including duplicates.</p>'+field('CSV file','file','file','accept=".csv"'),async f=>{
  if(f.file.size>500000)throw Error('Choose a CSV under 500 KB.')
  const rows=parseCSV(await f.file.text(),state.rows)
  if(rows.length+state.rows.length>3000)throw Error('Import limit: 3,000 total transactions.')
  month=rows.map(r=>r.date).sort().pop().slice(0,7)
  $('search').value=''
  save({...state,rows:state.rows.concat(rows)})
})
$('toggle').onclick=()=>{demo=!demo;load()}
$('reset').onclick=()=>{if(confirm($('reset').textContent+'? This cannot be undone.')){localStorage.removeItem(key());load()}}
$('month').onchange=e=>{month=e.target.value||current;render()}
$('search').oninput=historyList
load()
