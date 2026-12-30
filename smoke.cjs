const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert');
(async()=>{
const browser=await chromium.launch({channel:'chrome'}),p=await browser.newPage({viewport:{width:1440,height:900}})
try{
p.setDefaultTimeout(9000)
p.on('pageerror',console.error);p.on('dialog',async d=>{console.error(d.message());await d.accept()})
await p.goto(process.argv[2]||'http://localhost:8094')
const click=a=>p.locator('[data-a="'+a+'"]').first().click(),texts=[]
await p.waitForSelector('h1')
const data=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('tarnfield-v1')))
assert.deepEqual((await data()).map(r=>r.analysis.rec),['Quote','Refer','Hold','Refer','Decline','Quote','Hold','Quote'])
await click('trace')
await click('close');await p.selectOption('#user',{index:1});await click('filter:Needs info');await click('select:2')
await click('draft')
await click('outbox');await click('replace')
await p.setInputFiles('input[type=file]','samples/Beacon-losses.txt');await click('run:replace')
await p.waitForSelector('[data-a=handoff]')
await click('handoff');await p.selectOption('#user',{index:0});await click('tab:1');await click('source:3:0')
await click('close');await click('tab:0');await click('decide')
await p.selectOption('#choice','Refer');await p.fill('textarea','Refer to the property lead. The $310,000 press fire exceeds my authority. Verify suppression upgrades before terms.')
await click('confirm')
await p.reload();await p.waitForSelector('h1');assert.equal((await data())[2].decision.action,'Refer')
await click('select:0');await click('decide');await p.selectOption('#choice','Refer');await p.fill('textarea','Request a senior property review of the two-site concentration before quoting.')
await click('confirm');const r=(await data())[0];assert.equal(r.decision.recommendation,'Quote');assert.equal(r.decision.action,'Refer')
console.log('Smoke test passed')
await click('guide')
await click('close');await click('select:1')
}finally{await browser.close()}
})()