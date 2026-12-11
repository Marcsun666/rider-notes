// Optional browser checks. Run against a local dev server in an isolated Chrome profile.
const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const path=require('node:path');
const shot=process.env.RIDER_SHOTS;
const base=new URL(process.env.RIDER_TEST_URL||'http://127.0.0.1:8834/');
if(!['127.0.0.1','localhost','[::1]'].includes(base.hostname))throw Error('Use a local test server');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
 try{
 const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(4500);
 await page.addInitScript(()=>{
  let t=1000,id=0;const queue=new Map();
  window.requestAnimationFrame=fn=>{queue.set(++id,fn);return id;};
  window.cancelAnimationFrame=id=>queue.delete(id);
  window.testAdvance=seconds=>{let n=Math.ceil(seconds*60);for(let i=0;i<n;i++){t+=1000*seconds/n;const frames=[...queue.values()];queue.clear();for(const fn of frames)fn(t);}};
 });
 const load=async()=>{await page.goto(base.href,{waitUntil:'load'});await page.waitForFunction(()=>typeof document.querySelector('#start').onclick==='function',null,{polling:50});};
 const advance=t=>page.evaluate(t=>window.testAdvance(t),t);
 const click=loc=>loc.evaluate(b=>b.click());
 const named=(t)=>page.getByRole('button',{name:t,exact:true});
 const screen=()=>page.locator('#world').getAttribute('data-screen');
 const talk=page.locator('#story-dialog');
 const saved=()=>page.evaluate(()=>{window.dispatchEvent(new Event('pagehide'));return JSON.parse(localStorage.getItem('rider-notes.beta2.career'));});
 const key=(k,on)=>page.keyboard[on?'down':'up'](k);
 async function seed(scenario,dir='d'){
  await load();
  await page.evaluate(async([scenario,dir])=>{
   const {fresh,saveKey,STORE,offerAt,accept}=await import('/session.js'),{node,neighbor,intersection,nodes,meters,parked,stationId,sites}=await import('/city.js');
   const {weatherAt,signal}=await import('/conditions.js');localStorage.clear();let s=fresh('orange','career',60);s.flags.photoDay=1;
   while(weatherAt(s)!=='clear')s.weatherSeed++;
   if(['forward','late','risk','brake'].includes(scenario)){
    s.story.chapter=2;s.story.choices=['notes','bag'];s.story.snoozed=2;
    s.offer=offerAt(s,()=>.48);const o=accept(s);o.picked=true;
    if(scenario==='late'){s.mode='meet';s.p=parked(o.to);o.door='quiet';o.due=s.minute-4;s.encounter={id:o.id,shop:false,stage:1};}
    else{
     const at=nodes.find(id=>{const x=node(id),next=neighbor(id,dir);return x.x>5&&x.y>1&&x.y<6&&next!==null&&intersection(next)&&neighbor(next,dir)!==null&&meters(id,next)>160&&o.to!==next&&o.to!==id;});
     const to=neighbor(at,dir);s.p={at,to,t:.01,face:dir};s.pace='fast';
     const length=meters(at,to)*.99,arrival=length<200?Math.sqrt(2*length/100):2+(length-200)/200;
     s.trafficMinute=0;
     while(!(signal(to,dir,s.trafficMinute+arrival/1.5).color==='red'&&signal(to,dir,s.trafficMinute+(arrival+.4)/1.5).color==='red'))s.trafficMinute+=.05;
    }
   }
   if(scenario==='story')s.story.snoozed=0;
   if(scenario==='winter'){s.minute=19*60+20;s.trafficMinute=s.minute;s.lastMeal=s.minute;s.story.snoozed=0;}
   localStorage.setItem(saveKey('career',60),JSON.stringify(s));localStorage.setItem(STORE+'.last-mode','career:60');
   localStorage.setItem('rider-notes.winter','on');
  },[scenario,dir]);
  await load();await click(page.locator('#new-life'));await advance(.02);
 }
 if(shot){await seed('winter');await advance(.28);await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(280);await page.screenshot({animations:'disabled',path:path.join(shot,'正式版2-圣诞站口.jpg'),type:'jpeg',quality:85});}
 for(const dir of ['w','a','s','d']){
  await seed('forward',dir);await key(dir,true);await advance(.35);const a=Number(await page.locator('#road-speed').innerText());await advance(.4);const b=Number(await page.locator('#road-speed').innerText());assert.ok(b>a&&a>0,dir+' gains speed');await key(dir,false);await advance(.2);const c=Number(await page.locator('#road-speed').innerText());assert.ok(c>0&&c<b,dir+' coasts');await key('Space',true);await advance(.32);await key('Space',false);assert.equal(Number(await page.locator('#road-speed').innerText()),0);
 }
 for(const [rng,mode] of [[.0002,'end'],[.045,'check'],[.96,'city']]){
  await seed('risk');await page.evaluate(n=>Math.random=()=>n,rng);await key('d',true);await advance(3.15);await key('d',false);assert.equal(await screen(),mode);
  const s=await saved();assert.ok(s.diary.some(l=>l.text.includes('越过了红灯停线')));
  if(mode==='end'){assert.equal(s.life.incidents.length,1);assert.ok(s.story.injury);assert.equal(s.story.deliveries,0);assert.equal(s.orders.length,0);}
  if(mode==='check')assert.equal(s.check.kind,'officer');
  if(mode==='city')assert.ok(s.p.to!==null||s.step>=2);
 }
 await seed('brake');await key('d',true);await advance(.75);await key('Space',true);await advance(.55);await key('Space',false);await key('d',false);assert.equal(await screen(),'city');assert(!(await saved()).diary.some(l=>l.text.includes('越过了红灯停线')));
 await seed('late');await click(named('发到达消息，确认送达'));assert.match(await talk.innerText(),/订单留言/);await click(talk.getByRole('button',{name:'只回复「已送到」'}));await click(named('收好手记，继续'));assert.equal((await saved()).receipts[0].complaint,true);
 await click(page.locator('#phone-toggle'));await click(page.locator('[data-app="wallet"]'));await click(page.getByRole('button',{name:/回访这单/}));assert.equal((await saved()).receipts[0].calledBack,true);assert.equal((await saved()).receipts.length,1);
 await seed('story');await page.evaluate(()=>Math.random=()=>.46);await click(named('手记 · 红皮本'));
 const chapters=[],trips=[];
 const answer=async()=>{
   const title=await page.locator('#story-title').innerText();chapters.push(title);
   if(shot&&title==='群里那张截屏'){await page.evaluate(async()=>{await document.fonts.ready;await document.querySelector('.story-place img').decode();});await page.waitForTimeout(280);await page.screenshot({animations:'disabled',path:path.join(shot,'正式版2-站群截屏.jpg'),type:'jpeg',quality:85});}
   await click(talk.locator('.story-answers .action').first());await click(named('收好手记，继续'));
 };
 await answer();
 for(let j=0;j<3;j++){
  await click(named('看看附近的单'));await click(named('接下这单'));let driving=false,ready=false;const start=(await saved()).minute;
  for(let i=0;i<700;i++){
   await advance(.15);
   if(await talk.isVisible()){
    const title=await page.locator('#story-title').innerText();assert.notEqual(title,'迟到的这一单');await answer();if(title!=='餐袋背面的时间'){ready=true;break;}
   }else if((await screen())==='meet'){
    const b=page.locator('#dock .actions .primary').first();if(await b.count())await click(b);driving=false;
   }else{
    const text=await page.locator('#dock').innerText();
    if(text.includes('正沿'))driving=true;else driving=false;
    if(!driving&&text.includes('沿导航骑一段'))await click(named('沿导航骑一段'));
   }
  }
  assert(ready,'completed trip '+j);const s=await saved();assert.equal(s.receipts.at(-1).late,0);trips.push({elapsedGameMinutes:+(s.minute-start).toFixed(1),spare:s.receipts.at(-1).due-s.receipts.at(-1).at});
 }
 assert.deepEqual(chapters,['红皮本','餐袋背面的时间','群里那张截屏','午峰的搭档','联名那一栏']);assert.equal((await saved()).story.cut,0);assert.deepEqual(errors,[]);
 console.log(JSON.stringify({directions:4,redCases:3,lateCallback:true,chapters,trips,errors}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
