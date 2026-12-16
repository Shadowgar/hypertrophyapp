const {chromium}=require(process.env.PLAYWRIGHT_MODULE);
const fs=require('fs'),assert=require('assert/strict');
const accounts=JSON.parse(fs.readFileSync('/dev/shm/ferravis-recovery-20261216/accounts.json'));
const out='/dev/shm/ferravis-recovery-20261216/browser';fs.mkdirSync(out,{recursive:true});
const result={environment:'Chromium emulation, real loopback Next/API, disposable PostgreSQL16, December 16 application clock',cases:[],pageErrors:[],consoleErrors:[],passed:false};
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'/home/rocco/.codex/bin/playwright-chrome'});
 try {
 for(const [name,width,height] of [['mobile',390,844],['large-iphone',430,932],['desktop',1440,1000]]){
 if(process.env.BASELINE&&name!=='mobile')continue;
 const context=await browser.newContext({viewport:{width,height},timezoneId:'America/New_York'});
 const page=await context.newPage();page.setDefaultTimeout(25000);
 page.on('pageerror',e=>result.pageErrors.push({case:name,error:e.message}));
 page.on('console',m=>{if(m.type()==='error')result.consoleErrors.push({case:name,message:m.text()});});
 const account=accounts[process.env.BASELINE?'before':name],base=process.env.BASELINE?'http://127.0.0.1:3047':'http://127.0.0.1:3046';
 const button=text=>page.getByRole('button',{name:text,exact:true});
 const shot=async label=>{await page.evaluate(()=>document.querySelector('nextjs-portal')?.setAttribute('hidden',''));return page.screenshot({path:`${out}/${name}-${label}.png`,fullPage:true});};
 async function api(path){const r=await context.request.get(base+'/api'+path,{headers:{Authorization:'Bearer '+account.token}});assert.equal(r.status(),200,path);return r.json();}
 await page.goto(base+'/login',{waitUntil:'load',timeout:90000});
 await page.evaluate(token=>{localStorage.clear();localStorage.setItem('hypertrophy_token',token);},account.token);
 await page.goto(base+'/week',{waitUntil:'load',timeout:90000});
 for(const label of ['Wed, Dec 16','Thu, Dec 17','Fri, Dec 18'])await page.getByRole('checkbox',{name:label,exact:true}).check();
 await button('Preview selected dates').click();
 if(process.env.BASELINE){
   await button('Retry preview').waitFor();await page.getByText(/calendar gap/).waitFor();
   await shot('before');await context.close();continue;
 }
 await page.getByRole('link',{name:'Review earlier workouts',exact:true}).waitFor();
 assert.equal(await button('Retry preview').count(),0);
 await shot('recovery-choice');
 await page.getByRole('link',{name:'Review earlier workouts',exact:true}).click();
 await page.getByRole('heading',{name:'Your earlier workout plans',exact:true}).waitFor();
 await page.getByText('Review unfinished workouts',{exact:true}).click();
 await shot('earlier-plan');
 await button('Preview Switch to Flexible').click();
 await page.getByRole('heading',{name:'Review original source workouts',exact:true}).waitFor();
 await shot('preview');
 assert.equal((await api('/training/next')).mode,'calendar');
 await page.getByRole('checkbox',{name:/I confirm this program/}).check();
 await button('Confirm Flexible enrollment').click();
 await page.waitForURL('**/today');
 await button('Start next workout').click();await button('Confirm start').click();await button('Pause workout').waitFor();
 const skip=button('Skip');
 const next=await api('/training/next');assert.equal(next.action,'active');
 await skip.click();
 await skip.waitFor({state:'hidden'});
 const first=next.session.exercises[0];
 await page.getByText(first.name,{exact:true}).first().click();
 await page.getByRole('region',{name:'Working set entry',exact:true}).waitFor();
 await page.getByLabel('Working weight (lb)',{exact:true}).fill('25');
 await page.getByLabel('Working repetitions',{exact:true}).fill('8');
 const technique=page.getByLabel('I have read the source technique for this set.',{exact:true});
 if(await technique.isVisible())await technique.check();
 await button('Save set 1').click();await button('Save set 2').waitFor();
 async function verifyRecorded(){
   const entry=button('Save set 2');
   const exercise=page.getByRole('button').filter({hasText:first.name,visible:true}).first();
   await entry.or(exercise).first().waitFor();
   if(!await entry.isVisible())await exercise.click();
   await entry.waitFor();
 }
 await page.reload({waitUntil:'domcontentloaded'});await verifyRecorded();
 assert.equal((await api('/training/next')).coverage.completed,1);
 await shot('recorded-reloaded');
 // Home hosts the same lifecycle without the exercise overlay.
 await page.goto(base+'/',{waitUntil:'domcontentloaded'});
 await button('Pause workout').click();await button('Confirm pause').click();
 await button('Resume workout').waitFor();await shot('paused');
 await button('Resume workout').click();await button('Confirm resume').click();await button('Pause workout').waitFor();
 const resumed=await api('/training/next');assert.equal(resumed.occurrence_id,next.occurrence_id);assert.equal(resumed.coverage.completed,1);
 await page.goto(base+'/week',{waitUntil:'load',timeout:90000});
 await page.getByRole('heading',{name:'Your Flexible training',exact:true}).waitFor();
 await page.getByRole('link',{name:'Open current workout',exact:true}).click();
 await page.waitForURL('**/today');await verifyRecorded();
 await shot('resumed');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 result.cases.push({name,viewport:{width,height},historicalPlanDiscovered:true,explicitPreviewAndConsent:true,recordedSets:1,reload:true,pauseResumeSameOccurrence:true,homeTodayWeekAgree:true});
 await context.close();
 }
 assert.deepEqual(result.pageErrors,[]);result.passed=true;
 } catch(e){await browser.contexts().at(-1)?.pages().at(-1)?.screenshot({path:out+'/failure.png'}).catch(()=>{});result.failure={name:e.name,message:e.message};process.exitCode=1;}
 finally{fs.writeFileSync(out+(process.env.BASELINE?'/baseline.json':'/results.json'),JSON.stringify(result,null,2));await browser.close();console.log(JSON.stringify({passed:result.passed,cases:result.cases.length,failure:result.failure}));}
})();
