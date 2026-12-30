import {read,prepare,guide,classes} from './agents.js'
const $=s=>document.querySelector(s),icons=await (await fetch('icons.json')).json(),i=k=>icons[k],
 esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),
 money=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2,minimumFractionDigits:0}),
 btn=(id,label,c='')=>`<button class="${c}" data-a="${id}">${label}</button>`,
 now=()=>new Date().toISOString(),key='tarnfield-v1',modal=$('dialog')
let queue=JSON.parse(localStorage.getItem(key)||'[]'),selected=0,tab=0,filter='All',query='',role=0
const users=['Maya Chen · Underwriter','Leo Park · Assistant'],actor=()=>users[role]
function save(next){
 if(JSON.stringify(queue)!==(localStorage.getItem(key)||'[]'))throw Error('The inbox changed in another tab. Reload before continuing.')
 localStorage.setItem(key,JSON.stringify(next))
 queue=next
}
let pending
function process(docs,old,by=actor(),ai){
 const analysis=prepare(docs,ai)
 return {id:old?.id||'TF-'+(2841+queue.length),docs,analysis,events:[...(old?.events||[]),{at:now(),by,type:old?'Reprocessed':'Received',docs,analysis}]}
}
async function seed(){
 const paths=await (await fetch('manifest.json')).json()
 const batch=await Promise.all(paths.map(async(files,j)=>{
 const docs=await Promise.all(files.map(async path=>{
 const r=await fetch(path)
 return read(new File([await r.blob()],path.split('/')[1]))
 }))
 return {...process(docs,null,'Broker inbox'),id:'TF-'+(2841-j)}
 }))
 save(batch)
}
const field=(r,k)=>r.analysis.fields[k]?.v||'—',status=r=>r.decision?'Decided':r.analysis.issues.length?'Needs info':'Ready',
 badge=r=>`<span class="pill ${status(r).split(' ')[0]}">${status(r)}</span>`,
 symbol=r=>i(['building-2','warehouse','printer','factory','fuel','briefcase','wheat','shirt'][2841-Number(r.id.slice(3))]||'building-2')
function controls(){
 $('#bar').innerHTML=`<strong><em></em>Tarnfield</strong><span class=nav>${i('inbox')} Submissions</span>${btn('guide',i('book-open')+' Appetite guide')}<small>Demo</small><select aria-label="Demo user" id=user>${users.map((u,j)=>`<option ${role===j?'selected':''}>${u}</option>`).join('')}</select>`
 $('#user').onchange=e=>{role=e.target.selectedIndex;render()}
 $('#filters').innerHTML=`<div class=row><h2>Inbox <small>${queue.length}</small></h2>${btn('add',i('plus')+' New','primary')}</div><label class=search>${i('search')}<input placeholder="Search submissions" value="${esc(query)}"></label><div class=chips>${['All','Ready','Needs info','Decided'].map(f=>btn('filter:'+f,f,filter===f?'on':'')).join('')}</div>`
 $('.search input').oninput=e=>{query=e.target.value;list()}
}
function list(){
 $('#list').innerHTML=queue.map((r,j)=>(filter==='All'||status(r)===filter)&&[field(r,'Insured'),field(r,'Broker'),r.id].join(' ').toLowerCase().includes(query.toLowerCase())?
 btn('select:'+j,`<div class=icon>${symbol(r)}</div><div><b>${esc(field(r,'Insured'))}</b><div class=muted>${esc(field(r,'Broker'))}</div><div class=row>${badge(r)} ${r.reviewed&&!r.decision?'✓ Reviewed':''} <small>${r.id}</small></div></div>`,selected===j?'active':''):'').join('')||'<p>No matching submissions</p>'
}
function render(){
 controls();list()
 const r=queue[selected],a=r.analysis,d=r.decision
 const source=(s,label)=>btn('source:'+s.d+':'+s.p,i('file-text')+esc(label||r.docs[s.d].name.replace(/^\d-/,'')),'source')
 const facts=['Operations','State','Coverage','Effective','Declared value','GL limit','Incurred','Period','Broker','Insured'].map(k=>{
 const s=a.fields[k],n=Number(s?.v.replace(/[$,]/g,''))
 return `<div class=fact><span>${k==='Incurred'?'Incurred losses':k}</span><b>${s&&['Declared value','GL limit','Incurred'].includes(k)&&isFinite(n)?money(n):esc(field(r,k))}</b>${s?source(s):'Missing'}</div>`
 }).join('')
 const rec=d?d.action:a.rec
 const summary=`<section class="rec ${rec}"><div class=row><b>${i(d?'circle-check':'sparkles')} ${d?'Human decision':'Agent recommendation'+(a.ai?' · LLM reviewed':'')}</b>${btn('trace','View analysis '+i('arrow-up-right'))}</div><h2>${rec==='Hold'?'Request missing information':rec}</h2>${d?esc(d.reason)+' · '+esc(d.by):[...a.issues,...a.hits.map(h=>h[0]+' · '+h[1])].map(esc).join('<br>')}${!d&&a.draft?btn('draft','Review broker draft','outline'):''}</section>
 <section><h3>Submission details</h3>${facts}</section>
 <section><h3>Locations & values</h3>${a.sites.map(s=>`<div class=fact><span>${esc(s.address)}</span><b>${money(s.amount)}</b>${source(s)}</div>`).join('')}</section>`
 $('article').innerHTML=`<div class=scroll><div class=heading><div class=row><div class=meta>${r.id} &nbsp; / &nbsp; NEW BUSINESS</div>${badge(r)}</div><h1>${esc(field(r,'Insured'))}</h1><div class=muted>${esc(field(r,'Broker'))} &nbsp; · &nbsp; Received ${new Date(r.events[0].at).toLocaleString()}</div></div>
 <div class=metrics>${[['Scheduled value',money(a.total)],['Locations',a.sites.length],['GL limit',!isFinite(Number(field(r,'GL limit').replace(/[$,]/g,'')))?'—':money(Number(field(r,'GL limit').replace(/[$,]/g,'')))],['Effective date',field(r,'Effective')]].map(([k,v])=>`<div>${k}<b>${esc(v)}</b></div>`).join('')}</div>
 <nav>${['Overview','Documents ('+r.docs.length+')','Audit trail'].map((l,j)=>btn('tab:'+j,l,tab===j?'current':'')).join('')}</nav>
 ${tab===0?summary:tab===1?`<section><h3>Source documents</h3>Click a file to inspect its extracted text.${r.docs.map((f,j)=>'<p>'+source({d:j,p:0},f.name)+'</p>').join('')}${btn('export','Export policy record','outline')}</section>`:
 `<section><div class=row><h3>Activity history</h3>${btn('export',i('download')+' Audit JSON','outline')}</div>${r.events.map((e,j)=>`<p><b>${esc(e.type)} · ${esc(e.by)}</b><br>${new Date(e.at).toLocaleString()}<br>${esc(e.reason||e.body||e.analysis?.steps.join(' ')||'')} ${e.analysis?btn('event:'+j,'Inspect snapshot','source'):''}</p>`).join('')}</section>`}
 </div><footer>${d?btn('export','Download decision record','primary'):btn('replace',i('paperclip')+' Update files','outline')+(role?(a.issues.length?btn('draft','Review broker draft','primary'):r.reviewed?'✓ Sent to underwriter':btn('handoff','Send to underwriter','primary')):a.issues.length?btn('draft','Review broker draft','primary'):btn('decide','Record decision '+i('arrow-right'),'primary'))}</footer>`
}
function show(title,body){
 modal.innerHTML=`<div class=row><h2>${title}</h2>${btn('close','×')}</div>${body}`
 if(!modal.open)modal.showModal()
}
function update(r,e){
 const next=queue.slice()
 next[selected]={...r,events:[...r.events,{at:now(),by:actor(),...e}]}
 save(next);modal.close();tab=2;render()
}
function evidence(ai,docs,edit){
 return ai.proposals.map((f,j)=>`<div class=proof><b>${esc(f.key)}</b> · ${esc(f.method)}<br>
 ${edit?`<input id="fact${j}" value="${esc(f.value)}" placeholder="Leave blank if unknown">`:'Reviewed value · '+esc(f.confirmed||'Missing')+'<br>'}
 <small>${esc(docs[f.d].name)} · p. ${f.p+1}</small><br>${esc(f.text)}
 ${f.alternatives.length?'<p>Also check '+esc(f.alternatives.join(' / '))+'</p>':''}
 <details><summary>Model answer</summary>${esc(f.answer)}</details></div>`).join('')+
 ai.schedules.map(s=>`<p><b>${esc(s.label)}</b><br>${esc(s.columns.join(' · '))}<br>${s.rows.map(t=>esc('Row '+t.row+' · '+t.address+' · '+t.value)).join('<br>')}</p>`).join('')+
 ai.warnings.map(w=>'<p>'+esc(w)+'</p>').join('')+
 ai.trace.filter(t=>t.agent==='Loss review agent').map(t=>'<p><b>Loss review · verify model answer</b><br>'+(t.supported?esc(t.answer):'Unsupported answer withheld. Inspect the source.')+'<br>Source · '+esc(t.text)+'</p>').join('')+
 '<details><summary>All model calls ('+ai.trace.length+')</summary><pre>'+esc(JSON.stringify(ai.trace,null,2))+'</pre></details>'+
 '<details><summary>Full source text</summary><pre>'+esc(docs.map(d=>d.name+'\n'+d.pages.join('\n')).join('\n'))+'</pre></details>'
}
function commit(docs,mode,ai){
 const next=queue.slice()
 if(mode==='add'){next.unshift(process(docs,null,actor(),ai));save(next);selected=0}
 else{next[selected]=process(docs,queue[selected],actor(),ai);save(next)}
 filter='All';query='';tab=0;modal.close();render()
}
document.onclick=async e=>{
 const b=e.target.closest('button')
 if(!b)return
 const [cmd,x,y]=b.dataset.a.split(':'),r=queue[selected],a=r.analysis
 try{
 switch(cmd){
 case 'close':modal.close();break
 case 'select':selected=+x;tab=0;render();if(innerWidth<=730)$('article').scrollIntoView();break
 case 'filter':filter=x;controls();list();break
 case 'tab':tab=+x;render();break
 case 'guide':show('Appetite guide · v1.0','Fictional combined Property + GL program. Missing or inconsistent inputs take priority, then decline, referral and quote in that order.'+guide.map(([id,t,v])=>`<p><b>${id} · ${v}</b><br>${t}</p>`).join('')+'Standard operations include '+classes.join(', ')+'.');break
 case 'source':show(esc(r.docs[x].name),r.docs[x].pages.map((p,j)=>`<p>Page ${j+1} ${j===+y?'• Selected source':''}</p><pre>${esc(p)}</pre>`).join(''));break
 case 'event':show('Saved evidence','<pre>'+esc(JSON.stringify(r.events[x],null,2))+'</pre>');break
 case 'trace':show('Agent analysis',a.steps.map(s=>'<p>'+esc(s)+'</p>').join('')+a.hits.map(h=>esc(h.join(' · '))).join('<br>')+(a.ai?'<h3>Local model evidence</h3>'+evidence(a.ai,r.docs,false):'<p>Structured intake · no language model used.</p>')+'<p>Appetite rules are deterministic. An underwriter owns the decision.</p>'+btn('guide','Review appetite guide','outline'));break
 case 'add':case 'replace':
 show(cmd==='add'?'New submission':'Update submission',`<p>Synthetic data only. Records stay in this browser. Use readable PDFs, Excel (.xlsx), TXT or CSV. ${cmd==='replace'?'Matching filenames replace prior files. Other files are added.':''}</p>
 ${cmd==='add'?`<section class="rec"><b>Try the local LLM agents</b><p>Read a narrative broker letter and a two-tab property schedule. First run downloads about 90 MB.</p>${btn('example','Analyze sample packet','primary')}<p><a href="samples/Broker-letter.pdf" download>Letter PDF</a> · <a href="samples/Warehouse-values.xlsx" download>Excel workbook</a></p></section>`:''}
 ${cmd==='replace'&&field(r,'Insured')==='Beacon Print Works'?'<p><a href="samples/Beacon-losses.txt" download>Download Beacon’s missing loss report</a></p>':''}
 <p><input type=file multiple accept=".pdf,.txt,.csv,.xlsx"></p>
 <p>PDF and Excel uploads run the local model. Labeled TXT and CSV use structured intake.</p>${btn('run:'+cmd,'Run intake','primary')}`);break
 case 'example':case 'run':{
 const mode=cmd==='example'?'add':x
 const files=cmd==='example'?await Promise.all(['Broker-letter.pdf','Warehouse-values.xlsx'].map(async name=>{
  const res=await fetch('samples/'+name)
  if(!res.ok)throw Error('Sample unavailable')
  return new File([await res.blob()],name)
 })):[...$('dialog input').files]
 if(!files.length)throw Error('Select files first.')
 const progress=msg=>{if(!modal.open||!b.isConnected)throw Error('Intake cancelled');b.textContent=msg}
 modal.querySelectorAll('button:not([data-a=close])').forEach(el=>el.disabled=true)
 progress('Reading…')
 const fresh=await Promise.all(files.map(read))
 const docs=mode==='add'?fresh:[...r.docs.filter(f=>!fresh.some(g=>g.name===f.name)),...fresh]
 progress('Checking evidence…')
 if(fresh.some(f=>/\.(pdf|xlsx)$/i.test(f.name))||mode==='replace'&&a.ai){
  const ai=await (await import('./inference.js')).investigate(docs,progress)
  progress('Preparing review…')
  pending={docs,ai,mode}
  show('Review extracted evidence','<p>FLAN-T5 Small · '+ai.trace.length+' local calls. Verify each value against its source. Clear unsupported guesses. Missing fields stay on hold.</p>'+evidence(ai,docs,true)+'<p>'+btn('accept','Confirm evidence & run rules','primary')+'</p>')
  modal.scrollTop=0
 }else commit(docs,mode)
 break}
 case 'accept':{
 const {docs,ai,mode}=pending
 ai.proposals.forEach((f,j)=>f.confirmed=$('#fact'+j).value.trim())
 ai.by=actor();ai.at=now()
 commit(docs,mode,ai);pending=null;break}
 case 'draft':show('Broker follow-up','<p>Demo outbox only. No email will be sent.</p><textarea>'+esc(a.draft)+'</textarea>'+btn('outbox','Save to demo outbox','primary'));break
 case 'outbox':case 'handoff':{
 const body=cmd==='outbox'?$('textarea').value.trim():''
 if(cmd==='outbox'&&!body)throw Error('Write a message first.')
 if(cmd==='handoff'&&a.issues.length)throw Error('Resolve open checks before handoff.')
 update(body?r:{...r,reviewed:true},{type:body?'Broker draft saved':'Assistant review complete',body});break}
 case 'decide':show('Record decision',`<p>${esc(field(r,'Insured'))} · Agent suggests ${a.rec}</p><p>Select your own outcome. This closes the demo file. No quote or message is issued.</p><select id=choice><option value="">Choose outcome</option><option>Quote</option><option>Decline</option><option>Refer</option></select><textarea placeholder="Explain your decision, including any override or referral destination"></textarea>${btn('confirm','Confirm as Maya Chen','primary')}`);break
 case 'confirm':{
 const reason=$('textarea').value.trim(),action=$('#choice').value
 if(role||r.decision||a.issues.length||!reason||!action)throw Error('Select an outcome and enter your rationale.')
 const decision={action,reason,by:actor(),at:now(),recommendation:a.rec}
 update({...r,decision},{type:'Decision · '+action,...decision});break}
 case 'export':{
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify(r,null,2)],{type:'application/json'}))
 link.download=r.id+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000);break}
 }
 }catch(error){if(error.message==='Intake cancelled')return;alert(error.message);modal.querySelectorAll('button').forEach(el=>el.disabled=false);if(['example','run'].includes(cmd))b.textContent='Retry intake'}
}
if(!queue.length)await seed()
render()
