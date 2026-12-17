// Isolated fixture only. New York clock Thursday 2026-12-17, Phase 1, one saved set.
// Both the local web proxy and API must point to the same verified disposable database.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs=require('fs'),assert=require('node:assert/strict');
assert.equal(process.env.DISPOSABLE_MOBILE_FIXTURE, 'synthetic-p0-20261217');
const base='http://127.0.0.1:3053',token=fs.readFileSync(process.env.SYNTHETIC_TOKEN_FILE,'utf8').trim();
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 const page=await browser.newPage({viewport:{width:390,height:844},timezoneId:'America/New_York'});
 page.setDefaultTimeout(110000);
 const button=name=>page.getByRole('button',{name,exact:true});
 const shot=async name=>{await page.evaluate(()=>document.querySelector('nextjs-portal')?.setAttribute('hidden',''));await page.waitForTimeout(450);await page.screenshot({path:process.cwd()+'/'+name+'.png'});console.log(name)};
 const errors=[];page.on('pageerror',e=>errors.push(e.message.slice(0,110)));
 await page.addInitScript(t=>localStorage.setItem('hypertrophy_token',t),token);
 try{
 await page.goto(base+'/week',{timeout:150000});
 await page.getByText('Cancel workout or reset training',{exact:true}).click();
 await button('Reset all training data').click();
 const phrase=page.getByLabel('Type DELETE TRAINING to confirm');
 await phrase.waitFor();await page.getByText('1 recorded set to remove',{exact:true}).waitFor();await shot('reset');
 await phrase.fill('DELETE TRAINING');
 await button('Confirm reset all training data').click();
 await page.waitForEvent('load');
 const select=page.getByLabel('Training program',{exact:true});
 await select.selectOption('pure_bodybuilding_phase_1_full_body');
 for(const date of ['Thu, Dec 17','Fri, Dec 18','Sun, Dec 20'])await page.getByRole('checkbox',{name:date,exact:true}).check();
 await select.scrollIntoViewIfNeeded();await shot('dates');
 await button('Preview selected dates').click();
 const summary=page.getByText(/88 of 88 prescribed/);
 await summary.waitFor();await summary.evaluate(el=>el.closest('section').scrollIntoView());await shot('schedule');
 await button('Activate selected dates').click();
 await page.getByText(/Selected dates activated. Today follows/).waitFor();
 await page.goto(base+'/today');
 const skip=button('Skip');await skip.click();
 await page.getByText('Cross-Body Lat Pull-Around',{exact:true}).first().click();
 await page.getByLabel('Working weight (lb)',{exact:true}).fill('25');
 await page.getByLabel('Working repetitions',{exact:true}).fill('8');
 const technique=page.getByLabel('I have read the source technique for this set.',{exact:true});
 if(await technique.isVisible())await technique.check();
 await button('Save set 1').click();await button('Save set 2').waitFor();await page.reload();await button('Save set 2').waitFor();await shot('logged');
 assert.deepEqual(errors,[]);
 }catch(e){console.log(e.message.slice(0,350),errors);await shot('fail');process.exitCode=1}finally{await browser.close()}
})();
