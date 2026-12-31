/* Run locally or in GitHub Actions: npm ci && npx playwright install chromium && npm run test:browser */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..'),prefix='/';
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.mp4':'video/mp4','.json':'application/json','.txt':'text/plain'};
const core=require('../assets/js/request-core.js');
const today=core.businessToday(),closed=[core.addDays(today,3),core.addDays(today,4)];
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost');
 if(u.pathname==='/api/availability'){res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({connected:true,closed}));return;}
 if(!u.pathname.startsWith(prefix)){res.writeHead(404).end();return;}
 let local=path.resolve(root,decodeURIComponent(u.pathname.slice(prefix.length)));
 if(local!==root&&!local.startsWith(root+path.sep)){res.writeHead(404).end();return;}
 if(fs.existsSync(local)&&fs.statSync(local).isDirectory())local=path.join(local,'index.html');
 if(!fs.existsSync(local)){res.writeHead(404,{'Content-Type':'text/html; charset=utf-8'});fs.createReadStream(path.join(root,'404.html')).pipe(res);return;}
 res.writeHead(200,{'Content-Type':mime[path.extname(local)]||'application/octet-stream'});fs.createReadStream(local).pipe(res);
});
const waitVisible=async locator=>{await locator.waitFor({state:'visible'});assert.ok(await locator.isVisible());};
const waitHidden=async locator=>{await locator.waitFor({state:'hidden'});assert.ok(!await locator.isVisible());};
async function main(){
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port+prefix;
 let browser;
 try{
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce',acceptDownloads:true});
  const problems=[];page.on('pageerror',e=>problems.push(e.message));page.on('response',r=>{if(r.status()>=400)problems.push('HTTP '+r.status()+' '+r.url());});
  for(const width of [320,375,768,1024,1440,1920]){
   await page.setViewportSize({width,height:900});await page.goto(base+'index.html');await page.waitForLoadState('networkidle');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Horizontal overflow at '+width);
   assert.ok(await page.locator('h1').isVisible());
   assert.ok(await page.locator('.hero-visual [data-slide="0"]').evaluate(e=>e.querySelector('img').complete&&e.querySelector('img').naturalWidth>0));
   if(width<=900){await page.getByRole('button',{name:'Open menu'}).click();await waitVisible(page.locator('#mobile-nav'));await page.keyboard.press('Escape');await waitHidden(page.locator('#mobile-nav'));}
   console.log('PASS layout and navigation '+width+'px');
  }
  assert.ok(await page.locator('[data-equipment-video]').count()===1);
  assert.ok(await page.locator('[data-equipment-video]').evaluate(e=>e.paused));
  await waitVisible(page.locator('[data-motion-toggle]'));
  const hero=page.locator('.hero-visual');
  await hero.locator('[data-slide-next]').click();assert.equal(await hero.locator('[data-slide="1"]').getAttribute('aria-hidden'),'false');
  await hero.locator('[data-slide-to="2"]').click();assert.equal(await hero.locator('[data-slide="2"]').getAttribute('aria-hidden'),'false');
  await hero.locator('[data-slide-prev]').click();assert.equal(await hero.locator('[data-slide="1"]').getAttribute('aria-hidden'),'false');
  assert.ok(await hero.locator('[data-slide-play]').isEnabled(),'Pause works with reduced motion');
  const show=page.locator('.project-show'),photos=await show.locator('.project-slide').count();
  assert.equal(photos,7);assert.equal(await show.locator('.project-slide:visible').count(),1);
  await show.locator('[data-slide-next]').click();assert.equal(await show.locator('[data-slide-count]').textContent(),'2 of 7');
  await show.locator('[data-slide-to="6"]').click();assert.equal(await show.locator('[data-slide-title]').textContent(),'Mechanical room connections');
  await show.locator('[data-slide-next]').click();assert.equal(await show.locator('[data-slide-count]').textContent(),'1 of 7');
  // The photos must keep changing by themselves, with and without reduced motion, and after a mouse click on the arrows.
  for(const reducedMotion of ['reduce','no-preference']){
   const p=await browser.newPage({viewport:{width:1280,height:900},reducedMotion});await p.goto(base+'index.html');
   const strip=p.locator('.project-show'),count=()=>strip.locator('[data-slide-count]').textContent();await strip.scrollIntoViewIfNeeded();
   await strip.locator('[data-slide-next]').click();assert.equal(await count(),'2 of 7');
   await p.waitForFunction(()=>document.querySelector('.project-show [data-slide-count]').textContent==='4 of 7',null,{timeout:12000});
   assert.equal(await strip.locator('.project-slide.active img').evaluate(e=>getComputedStyle(e).animationName),reducedMotion==='reduce'?'none':'project-zoom');
   await strip.locator('[data-slide-play]').click();const held=await count();await p.waitForTimeout(6000);assert.equal(await count(),held,'Pause stops the slideshow');await p.close();
  }
  console.log('PASS slideshow keeps changing, with and without reduced motion, and pauses');
  assert.equal(await page.locator('#reviews .review').count(),JSON.parse(fs.readFileSync(path.join(root,'site-settings.json'),'utf8')).reviews.length);
  const deck=page.locator('[data-swipe-panel]');
  await waitVisible(deck);
  assert.equal(await deck.locator('[data-swipe-progress]').textContent(),'Service 1 of 6');
  await deck.locator('[data-swipe-choose]').click();
  assert.equal(await deck.locator('[data-selected-title]').textContent(),'Furnace services');
  assert.match(await deck.locator('[data-selected-request]').getAttribute('href'),/service=furnace/);
  await deck.locator('[data-swipe-skip]').click();
  assert.equal(await deck.locator('[data-swipe-progress]').textContent(),'Service 3 of 6');
  await deck.locator('[data-swipe-undo]').click();
  assert.equal(await deck.locator('[data-swipe-progress]').textContent(),'Service 2 of 6');
  await deck.locator('[data-swipe-reset]').click();
  await deck.locator('[data-swipe-stack]').focus();await page.keyboard.press('ArrowRight');
  assert.equal(await deck.locator('[data-selected-title]').textContent(),'Furnace services');
  await deck.locator('[data-clear-selection]').click();await waitHidden(deck.locator('[data-swipe-selected]'));
  await deck.locator('[data-swipe-reset]').click();
  const swipeCard=deck.locator('[data-swipe-card]:visible');
  await swipeCard.scrollIntoViewIfNeeded();const sb=await swipeCard.boundingBox();
  await page.mouse.move(sb.x+sb.width*.42,sb.y+sb.height*.35);await page.mouse.down();await page.mouse.move(sb.x+sb.width*.83,sb.y+sb.height*.35,{steps:8});await page.mouse.up();
  await waitVisible(deck.locator('[data-swipe-selected]'));assert.equal(await deck.locator('[data-selected-title]').textContent(),'Furnace services');
  await deck.locator('[data-swipe-reset]').click();
  const pills=page.locator('[data-filter-for="services"]');await pills.getByRole('button',{name:'Appliances',exact:true}).click();
  assert.equal(await page.locator('[data-filter-grid="services"] [data-category]:visible').count(),1);
  await pills.getByRole('button',{name:'All',exact:true}).click();assert.equal(await page.locator('[data-filter-grid="services"] [data-category]:visible').count(),6);
  await show.locator('[data-slide-play]').click();const card=page.locator('.project-slide.active [data-lightbox]');await card.click();await waitVisible(page.locator('#lightbox'));
  assert.ok(await page.locator('#lightbox-img').getAttribute('src'));await page.locator('[data-lightbox-next]').click();await page.keyboard.press('Escape');await waitHidden(page.locator('#lightbox'));
  assert.ok(await card.evaluate(e=>e===document.activeElement),'Dialog restores trigger focus');
  const faq=page.locator('[data-accordion] details');await faq.nth(0).locator('summary').click();await faq.nth(1).locator('summary').click();await page.waitForFunction(()=>document.querySelectorAll('[data-accordion] details[open]').length===1);
  const quick=page.locator('[data-quick-form]');await quick.locator('button[type="submit"]').click();await waitVisible(quick.locator('[data-quick-error]'));
  await quick.locator('[name="service"]').selectOption('dryer');await quick.locator('[name="postal"]').fill('k9j1a1');await quick.locator('button[type="submit"]').click();await page.waitForURL('**/request-service/index.html?*');
  assert.equal(await page.locator('#service').inputValue(),'dryer');assert.equal(await page.locator('#postal').inputValue(),'K9J 1A1');
  async function completeForm(){
   if(!await page.locator('[name="dates"]').inputValue()&&await page.locator('[name="timing"][value="Choose dates"]').isChecked())await page.locator('[name="timing"][value="First available"]').check();await page.locator('#issue').fill('Synthetic browser test equipment issue');
   await page.locator('[data-step="0"] [data-next]').click();await waitVisible(page.locator('[data-step="1"]'));
   await page.locator('[data-step="1"] [data-next]').click();await waitVisible(page.locator('#name-error'));
   await page.locator('#name').fill('Test Example');await page.locator('[name="preference"][value="email"]').check();await page.locator('#email').fill('test@example.invalid');
   await page.locator('[data-step="1"] [data-next]').click();await waitVisible(page.locator('[data-step="2"]'));
   await page.locator('[data-submit]').click();await waitVisible(page.locator('#consent-error'));await page.locator('#consent').check();
  }
  await page.locator('[data-step="0"] [data-next]').click();await waitVisible(page.locator('#dates-error'));
  const day=async d=>{const b=page.locator('[data-day="'+d+'"]');if(!await b.count())await page.locator('[data-month-next]').click();return b;};
  const from=core.addDays(today,2),to=core.addDays(today,6),dates=page.locator('[name="dates"]');
  for(const d of [today,closed[0]]){const b=await day(d);assert.equal(await b.getAttribute('aria-disabled'),'true');await b.click({force:true});assert.equal(await dates.inputValue(),'');}
  while(await page.locator('[data-month-prev]').isEnabled())await page.locator('[data-month-prev]').click();
  await (await day(from)).click();assert.equal(await dates.inputValue(),from);
  await (await day(to)).click();assert.equal(await dates.inputValue(),from+'/'+to);
  assert.match(await page.locator('[data-dates-status]').textContent(),/except/);
  await page.keyboard.press('ArrowRight');assert.equal(await page.evaluate(()=>document.activeElement.dataset.day),core.addDays(to,1));
  console.log('PASS calendar: unavailable days, single day, range and keyboard');
  console.log('PASS carousels, reviews, filters, gallery, FAQ, postal check and quick request');
  // Both forms post to Netlify Forms at "/"; intercept so nothing is delivered.
  let formStatus=404,posted=null;
  await page.route(url=>url.pathname==='/',async route=>{if(route.request().method()!=='POST')return route.continue();posted=route.request();await route.fulfill({status:formStatus,contentType:'text/html',body:''});});
  await completeForm();await page.locator('[data-submit]').click();await waitVisible(page.locator('[data-form-error]'));await waitHidden(page.locator('[data-success]'));
  assert.match(await page.locator('[data-form-error]').textContent(),/808-2624/);assert.equal(await page.locator('#name').inputValue(),'Test Example');
  formStatus=200;await page.locator('[data-submit]').click();await waitVisible(page.locator('[data-success]'));
  const request=Object.fromEntries(new URLSearchParams(posted.postData()));
  assert.equal(request['form-name'],'service-request');assert.equal(request.service,'Dryer repair');assert.equal(request.postal,'K9J 1A1');assert.equal(request.timing,'Choose dates');assert.equal(request.dates,core.describeDates(from+'/'+to,{today,minNoticeDays:1,windowDays:60,closedDates:closed}));assert.equal(request.email,'test@example.invalid');assert.equal(request.consent,'yes');assert.equal(request['bot-field'],'');
  await page.locator('[data-reset]').click();await waitVisible(page.locator('[data-step="0"]'));assert.equal(await page.locator('#name').inputValue(),'');
  console.log('PASS service request rejection and acceptance; no real request sent');
  formStatus=500;posted=null;
  await page.goto(base+'contact/index.html');const contact=page.locator('#contact-form');
  await contact.locator('[type="submit"]').click();await waitVisible(page.locator('#contact-name-error'));await waitHidden(page.locator('#contact-phone-error'));assert.equal(posted,null);
  await page.locator('#contact-name').fill('Test Example');await page.locator('#contact-email').fill('test@example.invalid');await page.locator('#contact-message').fill('Synthetic question & details');
  await contact.locator('[type="submit"]').click();await waitVisible(page.locator('[data-contact-error]'));assert.equal(await page.locator('#contact-name').inputValue(),'Test Example');
  formStatus=200;await contact.locator('[type="submit"]').click();await waitVisible(page.locator('[data-contact-success]'));await waitHidden(contact);
  assert.equal(posted.method(),'POST');assert.match(posted.headers()['content-type'],/x-www-form-urlencoded/);
  const sent=new URLSearchParams(posted.postData());assert.equal(sent.get('message'),'Synthetic question & details');assert.equal(sent.get('bot-field'),'');assert.deepEqual(sent.getAll('form-name'),['contact']);
  await page.locator('[data-contact-reset]').click();await waitVisible(contact);assert.equal(await page.locator('#contact-name').inputValue(),'');
  console.log('PASS contact form validation, failure and success; no real message sent');
  // Every page: no sideways scrolling, and working phone and email links in the header, body and footer.
  const pages=fs.readdirSync(root,{recursive:true}).map(String).filter(f=>f.endsWith('index.html')&&!f.includes('node_modules'));
  for(const width of [320,375,768,1024,1280]){
   await page.setViewportSize({width,height:900});
   for(const file of pages){
    await page.goto(base+file);
    const wide=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);assert.ok(wide<=1,file+' is '+wide+'px too wide at '+width);
    assert.ok(await page.locator('footer a[href="tel:+17058082624"]').isVisible());assert.ok(await page.locator('footer a[href="mailto:customer@jghvacapp.ca"]').isVisible());
    if(width<=650)assert.ok(await page.locator('.mobile-dock a[href="tel:+17058082624"]').isVisible(),file+' has no call button at '+width);
   }
  }
  console.log('PASS '+pages.length+' pages at five widths: layout, phone and email links');
  const expected=['HTTP 404 ','HTTP 500 '].map(p=>p+new URL('/',base).href);
  assert.deepEqual(problems.filter(p=>!expected.includes(p)),[]);
  await page.goto(base+'missing/nested/page');assert.equal(await page.locator('.brand-mark img').first().evaluate(e=>e.naturalWidth>0),true);await page.locator('main a').click();await page.waitForURL(base+'index.html');
  console.log('PASS not-found page at a nested path');
  const nojs=await browser.newPage({javaScriptEnabled:false,viewport:{width:375,height:812}});
  await nojs.goto(base+'index.html');assert.ok(await nojs.locator('h1').isVisible());assert.ok(await nojs.locator('.hero-visual [data-slide="0"]').isVisible());await waitVisible(nojs.locator('.no-js-nav'));
  console.log('PASS no-JavaScript primary content and navigation');
  await nojs.close();await page.close();
 }finally{if(browser)await browser.close();server.close();}
}
main().catch(err=>{console.error(err);server.close();process.exitCode=1;});
