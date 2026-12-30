// Lazy local inference. No document or prompt is sent to an inference service.
const model='Xenova/flan-t5-small'
let loading
async function load(){
 const {pipeline,env}=await import('./vendor/transformers.min.js')
 env.allowRemoteModels=false
 env.localModelPath=new URL('./models/',import.meta.url).href
 env.backends.onnx.wasm.numThreads=1
 env.backends.onnx.wasm.wasmPaths=new URL('./vendor/',import.meta.url).href
 return pipeline('text2text-generation',model)
}
export async function workbook(file){
 if(!window.ExcelJS)await new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  script.src='vendor/exceljs.min.js';script.onload=resolve;script.onerror=()=>reject(Error('ExcelJS unavailable'))
  document.head.append(script)
 })
 const book=new ExcelJS.Workbook()
 await book.xlsx.load(await file.arrayBuffer())
 const pages=[],sheets=[]
 book.eachSheet(sheet=>{
  const rows=[]
  sheet.eachRow((row,n)=>{
   if(n>1500||row.cellCount>80)throw Error('Limit each sheet to 1,500 rows and 80 columns.')
   const cells=Array.from({length:row.cellCount},(_,j)=>{
    const c=row.getCell(j+1)
    if(c.formula)return '[formula requires values-only copy]'
    return c.text.trim()
   })
   rows.push({n,cells})
  })
  sheets.push({name:sheet.name,rows})
  pages.push(sheet.name+'\n'+rows.map(r=>r.n+' | '+r.cells.join(' | ')).join('\n'))
 })
 if(!sheets.length)throw Error('Empty workbook')
 return {name:file.name,pages,sheets}
}
const questions=[
 ['Insured',/applicant|insured|policyholder|client|coverage for|renewal for/i,'Who is the applicant?',null],
 ['Broker',/broker|agency|submitted by/i,'Who is the broker?',null],
 ['Operations',/business|operat|distribut|manufactur|storage|wholesale|printing/i,'What is the main business?',/food distribution|furniture distribution|cold storage|commercial printing|plastics manufacturing|office supply wholesale|textile wholesale|bulk fuel storage/i],
 ['State',/\b(?:in|state|located|based)\b.*\b[A-Z]{2}\b/i,'What is the two letter state code?',/\b(?!GL\b|US\b)[A-Z]{2}\b/],
 ['Coverage',/property.*(?:GL\b|liability)/i,'What coverage is requested?',/property.*(?:GL\b|liability)/i],
 ['Effective',/effective|inception|starting|begins/i,'When does coverage start?',/\d{4}-\d\d-\d\d/],
 ['Declared value',/property value|total insured|TIV|property (?:is|worth)|declared/i,'What is the total property value?',/\$[\d,]+(?:\.\d+)?/],
 ['GL limit',/(?:general liability|\bGL\b).*limit|limit.*liability/i,'What is the liability limit?',/\$[\d,]+(?:\.\d+)?/],
 ['Period',/loss|claim|incurred/i,'What years does the loss history cover?',/20\d\d\s*[-–]\s*20\d\d/],
 ['Incurred',/incurred|losses|claims/i,'How much were the incurred losses?',/\$[\d,]+(?:\.\d+)?/]
]
export async function investigate(docs,progress){
 progress('Loading local language model · 89 MB on first use…')
 loading??=load().catch(e=>{loading=null;throw e})
 const generate=await loading,trace=[],proposals=[],schedules=[],warnings=[]
 async function ask(agent,question,context,source){
  progress(agent+' · '+question)
  const prompt='question: '+question+' context: '+context.slice(0,850)
  const [{generated_text:answer}]=await generate(prompt,{max_new_tokens:28,do_sample:false})
  trace.push({agent,question,prompt,answer,...source})
  return answer.trim().replace(/[.]$/,'')
 }
 const sentences=[]
 docs.forEach((doc,d)=>doc.pages.forEach((page,p)=>{
  if(doc.sheets||/\.csv$/i.test(doc.name))return
  for(const text of page.split(/(?<=[.!?])\s+|\n+/)){
   if(text.trim())sentences.push({d,p,text:text.trim()})
  }
 }))
 for(const [key,re,q,pattern] of questions){
  const matches=sentences.filter(s=>re.test(s.text))
  if(!sentences.length)continue
  const labeled=sentences.find(s=>s.text.toLowerCase().startsWith(key.toLowerCase()+':'))
  if(labeled)continue
  const candidates=matches.filter(s=>!pattern||pattern.test(s.text))
  const s=candidates[0]||matches[0]||{...sentences[0],text:sentences.filter(t=>t.d===sentences[0].d&&t.p===sentences[0].p).map(t=>t.text).join(' ').slice(0,850)}
  const answer=await ask('Intake agent',q,s.text,s)
  const grounded=answer&&s.text.toLowerCase().includes(answer.toLowerCase())
  const spans=pattern?[...s.text.matchAll(new RegExp(pattern,'g'+pattern.flags))].map(m=>m[0]):[]
  let value=pattern?(spans.find(v=>answer.includes(v))||(spans.length===1?spans[0]:'')):(grounded?answer:'')
  if(!matches.length)value=''
  if(key==='Operations'&&!value&&grounded)value=answer
  if(key==='Coverage'&&value)value='Property + GL'
  if(key==='Period')value=value.replace(/\s/g,'').replace('–','-')
  if(matches.length&&!value&&!pattern)value=s.text.match(/(?:applicant|broker|insured|client|policyholder)\s*(?:is|:|=)\s*(.+)/i)?.[1]?.replace(/\.$/,'')||''
  if(!pattern)value=value.replace(/^(the )?(applicant|broker|insured|client|policyholder)\s*(?:is|:|=)\s*/i,'')
  const alternatives=candidates.slice(1).map(m=>m.text)
  proposals.push({...s,key,value,answer,alternatives,method:value&&answer.includes(value)?'Model span':'Check source'})
 }
 for(const [d,doc] of docs.entries())for(const [p,sheet] of (doc.sheets||[]).entries()){
  const header=sheet.rows.find(r=>r.cells.some(v=>/address|premises|location|site|street/i.test(v))&&r.cells.length>=2)
  const label=doc.name+' / '+sheet.name
  if(!header){warnings.push('Check workbook tab '+label+' — no location header');continue}
  const example=sheet.rows.find(r=>r.n>header.n)
  const context=header.cells.map((v,i)=>v+': '+(example?.cells[i]||'')).join('. ')
  const indices=[]
  for(const [q,re] of [['Which column is the site address?',/address|premises|street|location|site/i],['Which column contains total insured value?',/total insured|tiv|property value|^value$|total value|insured amount/i]]){
   const answer=await ask('Schedule agent',q,context,{d,p,row:header.n})
   const choices=header.cells.map((v,j)=>({v,j})).filter(c=>re.test(c.v))
   const predicted=choices.filter(c=>answer.toLowerCase().includes(c.v.toLowerCase())||(example?.cells[c.j]&&answer.includes(example.cells[c.j])))
   const hit=predicted.length===1?predicted[0]:choices.length===1?choices[0]:null
   Object.assign(trace.at(-1),{column:hit?.v,method:predicted.length===1?'Model match':'Header check'})
   indices.push(hit?.j)
  }
  const [address,value]=indices
  if(address==null||value==null||address===value){warnings.push('Check column mapping in '+label);continue}
  const rows=sheet.rows.filter(r=>r.n>header.n&&!/^\s*(grand )?total\b/i.test(r.cells[address]||'')).map(r=>({row:r.n,address:r.cells[address]||'',value:r.cells[value]||''}))
  if(!rows.length)warnings.push('No schedule rows in '+label)
  schedules.push({d,p,label,rows,columns:[header.cells[address],header.cells[value]]})
 }
 const loss=sentences.find(s=>/fire|failure|damage|theft|accident|flood|leak/i.test(s.text))
 if(loss){
  const cause=await ask('Loss review agent','What failed or was damaged?',loss.text,loss)
  trace.at(-1).supported=!!cause&&loss.text.toLowerCase().includes(cause.toLowerCase())
 }
 return {model,trace,proposals,schedules,warnings}
}
