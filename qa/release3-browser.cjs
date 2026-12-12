// Exercise the real controls and renderer in an isolated browser; only the test clock is accelerated.
const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const path=require('node:path');
const base=new URL(process.env.RIDER_TEST_URL||'http://127.0.0.1:8834');
if(!['127.0.0.1','localhost','[::1]'].includes(base.hostname))throw Error('Local QA only');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
 try{
 const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[],invalid=[],pathIds=['window','pot','sample','teach','trainee'];
 const protect=p=>{p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)invalid.push(r.status()+' '+new URL(r.url()).pathname);});};
 protect(page);page.setDefaultTimeout(5500);
 await page.addInitScript(()=>{
  let ms=500,id=0;const q=new Map();window.requestAnimationFrame=cb=>{q.set(++id,cb);return id;};window.cancelAnimationFrame=id=>q.delete(id);
  window.advance=seconds=>{const count=Math.ceil(seconds/.125);for(let i=0;i<count;i++){ms+=1000*seconds/count;const c=[...q.values()];q.clear();for(const fn of c)fn(ms);}};
 });
 const shot=async(p,name)=>{if(!process.env.RIDER_SHOTS)return;await p.evaluate(()=>document.fonts.ready);await p.screenshot({type:'jpeg',quality:82,animations:'disabled',path:path.join(process.env.RIDER_SHOTS,name+'.jpg')});};
 const phase=()=>page.locator('#story-stage').getAttribute('data-phase');
 const named=(p,name)=>p.getByRole('button',{name,exact:true});
 await page.goto(base.href+'?modes');await named(page,'剧情模式 · 五天的班签').click();
 await page.waitForSelector('#story-stage[data-phase=intro]');await page.locator('#plate').evaluate(im=>im.decode());await shot(page,'剧情3-第一张餐签');
 const get=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('rider-notes.campaign.v3')));
 let proof=false,resumed=false,rides=0;
 for(let i=0;i<320;i++){
  const ph=await phase();if(ph==='ending')break;
  if(['firstRide','rideA','rideB','rideC'].includes(ph)){
   if(!rides){
    await named(page,'暂停').click();const old=await get();await page.evaluate(()=>window.advance(5));assert.deepEqual(await get(),old);await named(page,'继续').click();
    const dir=await page.evaluate(async()=>{const {rideNav}=await import('/campaign/state.js'),{direction}=await import('/city.js'),state=JSON.parse(localStorage.getItem('rider-notes.campaign.v3')),nav=rideNav(state);return direction(nav.path[0],nav.path[1]);});
    await page.keyboard.down(dir);await page.evaluate(()=>window.advance(7));await page.keyboard.up(dir);await named(page,'暂停').click();assert.ok((await get()).ride.progress>old.ride.progress,'WASD moves rider');await named(page,'继续').click();
    await named(page,'跟随导航').click();await page.evaluate(()=>window.advance(8));await shot(page,'剧情3-苏河骑行');await named(page,'暂停').click();const parked=await get();assert.ok(parked.ride.progress>0);
    await page.reload();await page.waitForSelector('#story-stage[data-phase=firstRide]');assert.deepEqual((await get()).ride.p,parked.ride.p);
   }
   await named(page,'跟随导航').click();await page.evaluate(ph=>{for(let i=0;i<150&&document.querySelector('#story-stage').dataset.phase===ph;i++)window.advance(1);},ph);
   assert.notEqual(await phase(),ph,'到达或触发沿途事件 '+ph);rides++;continue;
  }
  const ids=await page.locator('#actions button').evaluateAll(ns=>ns.map(n=>n.dataset.id));let id=ids[0];assert(id,ph);
  if(id!=='turn'){
   const s=await get();
   if(ph==='fork')id=pathIds[s.day-1];
   if(ph==='at'&&s.day===2&&ids.includes('proof')){id='proof';proof=true;}
   if(ph==='oldPage'){id='share';await shot(page,'剧情3-旧餐签');}
   if(ph==='exchange'&&s.day===2&&ids.includes('2')){id='2';if(!resumed){await page.reload();await page.waitForSelector('#story-stage[data-phase=exchange]');resumed=true;}}
   if(ph==='work')id=ids.find(i=>['finish','next-stop','ready'].includes(i))||id;
  }
  await page.locator('#actions button[data-id="'+id+'"]').click();
 }
 assert.equal(await phase(),'ending');assert(proof&&resumed);const finished=await get();assert.deepEqual(finished.path,pathIds);
 await named(page,'翻看这五天').click();assert.equal(await page.locator('#book-body .book-entry').count(),5);await named(page,'合上手记').click();
 await named(page,'翻看这五天').click();assert.equal(await page.locator('#book-body a[href*="story-map"]').count(),0);await named(page,'合上手记').click();
 await page.goto(new URL('/?saves',base).href);const slot=page.getByRole('region',{name:'剧情存档'});await slot.getByRole('button',{name:'删除'}).click();await named(page,'保留存档').click();assert(await get());
 await slot.getByRole('button',{name:'删除'}).click();await named(page,'确认删除').click();assert.equal(await get(),null);
 const mobile=await browser.newPage({viewport:{width:390,height:760},isMobile:true,hasTouch:true});protect(mobile);
 await mobile.goto(new URL('/story.html',base).href);await mobile.waitForSelector('[data-phase=intro]');await mobile.locator('#plate').evaluate(im=>im.decode());await shot(mobile,'剧情3-手机');
 const box=await mobile.locator('#actions button').first().boundingBox();assert(box.x>=0&&box.y+box.height<=760);assert(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 for(const p of ['/story-map','/story-map.html','/campaign/map.js','/campaign/map.css']){const res=await page.request.get(new URL(p,base).href);assert.equal(res.status(),404,p);}
 assert.deepEqual(errors,[]);assert.deepEqual(invalid,[]);console.log(JSON.stringify({rides,end:finished.episode,oldEvidence:proof,restored:resumed,mobile:true,errors}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
