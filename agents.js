import {getDocument, GlobalWorkerOptions} from './vendor/pdf.min.mjs'
GlobalWorkerOptions.workerSrc='./vendor/pdf.worker.min.mjs'
export async function read(file){
 const name=file.name,pages=[]
 if(/\.xlsx$/i.test(name))return (await import('./inference.js')).workbook(file)
 if(/\.pdf$/i.test(name)){
  const pdf=await getDocument({data:await file.arrayBuffer(),isEvalSupported:false}).promise
  for(let i=1;i<=pdf.numPages;i++){
   const {items}=await (await pdf.getPage(i)).getTextContent()
   pages.push(items.map(t=>t.str+(t.hasEOL?'\n':' ')).join('').trim())
  }
  await pdf.destroy()
 }else if(/\.(csv|txt)$/i.test(name))pages.push(await file.text())
 else throw Error('Use PDF, XLSX, CSV or TXT files.')
 return {name,pages}
}
export const guide=[
 ['D1','Bulk fuel storage falls outside appetite.','Decline'],
 ['R1','Scheduled value exceeds $25M.','Refer'],
 ['R2','Three-year incurred losses exceed $250K.','Refer'],
 ['R3','GL limit exceeds $2M.','Refer'],
 ['R4','Operations need specialist review.','Refer'],
 ['Q1','All required inputs agree and no exception applies.','Quote']]
export const classes=['Furniture distribution','Cold storage','Commercial printing','Plastics manufacturing','Office supply wholesale','Food distribution','Textile wholesale']
export function prepare(docs,ai){
 const fields={},sites=[],issues=[],steps=[]
 const number=s=>/^\$?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(s)?Number(s.replace(/[$,]/g,'')):NaN
 const required=['Insured','Operations','State','Coverage','Effective','Declared value','GL limit','Period','Incurred','Broker']
 docs.forEach(({name,pages},d)=>pages.forEach((page,p)=>{
  const source={d,p}
  if(!page.trim())issues.push('Supply readable text for '+name)
  if(docs[d].sheets)return
  if(/\.csv$/i.test(name)){
   const result=Papa.parse(page,{header:true,skipEmptyLines:'greedy',transformHeader:h=>h.trim().toLowerCase()})
   if(result.errors.length)issues.push('Repair schedule columns in '+name)
   result.data.forEach(({address,value},i)=>{
    const amount=number(value)
    if(!address?.trim()||!(amount>0))issues.push('Check '+name+' row '+(i+2))
    else sites.push({address,amount,...source})
   })
  }else for(const line of page.split(/\r?\n/)){
   const pos=line.indexOf(':'),key=required.find(k=>k.toLowerCase()===line.slice(0,pos).trim().toLowerCase()),v=line.slice(pos+1).trim()
   if(pos<1||!key||!v)continue
   if(fields[key]&&fields[key].v!==v)issues.push('Resolve conflicting '+key+' entries')
   else fields[key]={v,...source}
  }
 }))
 if(ai){
  issues.push(...ai.warnings)
  for(const {key,confirmed:v,d,p} of ai.proposals){
   if(!v)continue
   if(fields[key]&&fields[key].v!==v)issues.push('Resolve conflicting '+key+' entries')
   else fields[key]={v,d,p}
  }
  for(const {d,p,rows,label} of ai.schedules)for(const {address,value,row} of rows){
   const amount=number(value)
   if(!address||!(amount>0))issues.push('Check '+label+' row '+row)
   else sites.push({address,amount,d,p,row})
  }
  steps.push(ai.model+' · '+ai.trace.length+' model calls · evidence reviewed by '+ai.by)
 }
 steps.push('Intake read '+docs.length+' files and located '+Object.keys(fields).length+' of 10 fields.')
 const value=k=>fields[k]?.v||''
 for(const k of required)if(!value(k))issues.push('Provide '+k.toLowerCase())
 if(!sites.length)issues.push('Provide a location schedule with values')
 if(new Set(sites.map(s=>s.address.toLowerCase().trim())).size<sites.length)issues.push('Check duplicate locations')
 const total=sites.reduce((a,s)=>a+s.amount,0)
 if(value('Declared value')&&total!==number(value('Declared value')))issues.push('Reconcile declared value with the schedule')
 if(value('Period')&&value('Period')!=='2024-2026')issues.push('Confirm losses for 2024-2026')
 if(value('Coverage')&&value('Coverage')!=='Property + GL')issues.push('Confirm combined Property + GL coverage')
 if(value('State')&&!/^[A-Z]{2}$/.test(value('State')))issues.push('Verify state code')
 const date=value('Effective')
 if(date&&(!/^\d{4}-\d\d-\d\d$/.test(date)||!isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date))issues.push('Correct effective date')
 const loss=number(value('Incurred')),gl=number(value('GL limit'))
 if(value('Incurred')&&!(loss>=0))issues.push('Verify incurred losses')
 if(value('GL limit')&&!(gl>0))issues.push('Verify GL limit')
 steps.push('Validation summed '+sites.length+' locations and found '+issues.length+' open checks.')
 const op=value('Operations').toLowerCase()
 const flags=[op.includes('bulk fuel storage'),total>25e6,loss>250000,gl>2e6,!!op&&!classes.some(c=>c.toLowerCase()===op)&&!op.includes('bulk fuel storage')]
 const hits=guide.filter((_,i)=>flags[i])
 if(!hits.length&&!issues.length)hits.push(guide[5])
 const rec=issues.length?'Hold':hits[0][2]
 steps.push('Appetite v1.0 returned '+rec+' · '+(hits.map(h=>h[0]).join(', ')||'awaiting data'))
 const draft=issues.length?'Thank you for sending '+(value('Insured')||'this submission')+'. Could you please help with the following?\n\n'+issues.map(i=>'• '+i).join('\n')+'\n\nBest,\nTarnfield Underwriting':''
 return {ai,fields,sites,total,issues,hits,rec,steps,draft,version:'1.0'}
}
