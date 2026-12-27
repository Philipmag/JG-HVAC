/* Run locally or in GitHub Actions: npm ci && npx playwright install chromium && npm run test:browser */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..'),prefix='/jg-hvac/';
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.mp4':'video/mp4','.json':'application/json','.txt':'text/plain'};
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost');
 if(!u.pathname.startsWith(prefix)){res.writeHead(404).end();return;}
 let local=path.resolve(root,decodeURIComponent(u.pathname.slice(prefix.length)));
 if(local!==root&&!local.startsWith(root+path.sep)){res.writeHead(404).end();return;}
 if(fs.existsSync(local)&&fs.statSync(local).isDirectory())local=path.join(local,'index.html');
 if(!fs.existsSync(local)){res.writeHead(404).end();return;}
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
   assert.ok(await page.locator('[data-slide="0"]').evaluate(e=>e.querySelector('img').complete&&e.querySelector('img').naturalWidth>0));
   if(width<=900){await page.getByRole('button',{name:'Open menu'}).click();await waitVisible(page.locator('#mobile-nav'));await page.keyboard.press('Escape');await waitHidden(page.locator('#mobile-nav'));}
   console.log('PASS layout and navigation '+width+'px');
  }
  assert.ok(await page.locator('[data-equipment-video]').count()===1);
  assert.ok(await page.locator('[data-equipment-video]').evaluate(e=>e.paused));
  await waitVisible(page.locator('[data-motion-toggle]'));
  await page.locator('[data-slide-next]').click();assert.equal(await page.locator('[data-slide="1"]').getAttribute('aria-hidden'),'false');
  await page.locator('[data-slide-to="2"]').click();assert.equal(await page.locator('[data-slide="2"]').getAttribute('aria-hidden'),'false');
  await page.locator('[data-slide-prev]').click();assert.equal(await page.locator('[data-slide="1"]').getAttribute('aria-hidden'),'false');
  assert.ok(await page.locator('[data-slide-play]').isDisabled(),'Autoplay disabled in reduced motion');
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
  const card=page.locator('[data-lightbox]').first();await card.click();await waitVisible(page.locator('#lightbox'));
  assert.ok(await page.locator('#lightbox-img').getAttribute('src'));await page.locator('[data-lightbox-next]').click();await page.keyboard.press('Escape');await waitHidden(page.locator('#lightbox'));
  assert.ok(await card.evaluate(e=>e===document.activeElement),'Dialog restores trigger focus');
  const faq=page.locator('[data-accordion] details');await faq.nth(0).locator('summary').click();await faq.nth(1).locator('summary').click();await page.waitForFunction(()=>document.querySelectorAll('[data-accordion] details[open]').length===1);
  const area=page.locator('[data-area-form]');await area.locator('[name="postal"]').fill('XXXX');await area.locator('button[type="submit"]').click();assert.match(await area.locator('[data-area-result]').textContent(),/valid Canadian/);
  await area.locator('[name="postal"]').fill('K9J 1A1');await area.locator('button[type="submit"]').click();assert.match(await area.locator('[data-area-result]').textContent(),/not yet been confirmed/);
  const quick=page.locator('[data-quick-form]');await quick.locator('button[type="submit"]').click();await waitVisible(quick.locator('[data-quick-error]'));
  await quick.locator('[name="service"]').selectOption('dryer');await quick.locator('[name="postal"]').fill('k9j1a1');await quick.locator('button[type="submit"]').click();await page.waitForURL('**/request-service/index.html?*');
  assert.equal(await page.locator('#service').inputValue(),'dryer');assert.equal(await page.locator('#postal').inputValue(),'K9J 1A1');
  async function completeForm(){
   await page.locator('#timing').selectOption('Flexible');await page.locator('#issue').fill('Synthetic browser test equipment issue');
   await page.locator('[data-step="0"] [data-next]').click();await waitVisible(page.locator('[data-step="1"]'));
   await page.locator('[data-step="1"] [data-next]').click();await waitVisible(page.locator('#name-error'));
   await page.locator('#name').fill('Test Example');await page.locator('[name="preference"][value="email"]').check();await page.locator('#email').fill('test@example.invalid');
   await page.locator('[data-step="1"] [data-next]').click();await waitVisible(page.locator('[data-step="2"]'));
   await page.locator('[data-submit]').click();await waitVisible(page.locator('#consent-error'));await page.locator('#consent').check();
  }
  await page.locator('[data-step="0"] [data-next]').click();await waitVisible(page.locator('#timing-error'));
  await completeForm();await page.locator('[data-submit]').click();await waitVisible(page.locator('[data-success]'));assert.match(await page.locator('[data-success-message]').textContent(),/Nothing was sent/);
  const downloadPromise=page.waitForEvent('download');await page.locator('[data-download]').click();const download=await downloadPromise;assert.equal(download.suggestedFilename(),'JG-service-request.txt');
  await page.locator('[data-reset]').click();await waitVisible(page.locator('[data-step="0"]'));assert.equal(await page.locator('#name').inputValue(),'');
  console.log('PASS carousel, filters, gallery, FAQ, postal check, request and preview export');
  // The contact form posts to Netlify Forms; intercept it so nothing is delivered.
  let contactStatus=500,posted=null;
  await page.route(url=>url.pathname==='/',async route=>{posted=route.request();await route.fulfill({status:contactStatus,contentType:'text/html',body:''});});
  await page.goto(base+'contact/index.html');const contact=page.locator('#contact-form');
  await contact.locator('[type="submit"]').click();await waitVisible(page.locator('#contact-name-error'));await waitHidden(page.locator('#contact-phone-error'));assert.equal(posted,null);
  await page.locator('#contact-name').fill('Test Example');await page.locator('#contact-email').fill('test@example.invalid');await page.locator('#contact-message').fill('Synthetic question & details');
  await contact.locator('[type="submit"]').click();await waitVisible(page.locator('[data-contact-error]'));assert.equal(await page.locator('#contact-name').inputValue(),'Test Example');
  contactStatus=200;await contact.locator('[type="submit"]').click();await waitVisible(page.locator('[data-contact-success]'));await waitHidden(contact);
  assert.equal(posted.method(),'POST');assert.match(posted.headers()['content-type'],/x-www-form-urlencoded/);
  const sent=new URLSearchParams(posted.postData());assert.equal(sent.get('message'),'Synthetic question & details');assert.equal(sent.get('bot-field'),'');
  await page.locator('[data-contact-reset]').click();await waitVisible(contact);assert.equal(await page.locator('#contact-name').inputValue(),'');
  console.log('PASS contact form validation, failure and success; no real message sent');
  // Simulate an owner-configured endpoint without sending anything to the internet.
  await page.route('**/assets/js/config.js',async route=>{
   const script=fs.readFileSync(path.join(root,'assets/js/config.js'),'utf8')+'\nwindow.JG_CONFIG.launchReady=true; window.JG_CONFIG.bookingEndpoint="https://mock.example.invalid/service";';
   await route.fulfill({body:script,contentType:'application/javascript'});
  });
  let mode='failure',received=null;
  await page.route('https://mock.example.invalid/service',async route=>{
   if(route.request().method()==='OPTIONS'){await route.fulfill({status:204,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'content-type, accept'}});return;}
   received=route.request().postDataJSON();
   await route.fulfill({status:mode==='failure'?503:200,contentType:'application/json',body:JSON.stringify({ok:mode!=='failure'}),headers:{'Access-Control-Allow-Origin':'*'}});
  });
  await page.goto(base+'request-service/index.html?service=dryer&postal=K9J%201A1');await completeForm();
  await page.locator('[data-submit]').click();await waitVisible(page.locator('[data-form-error]'));assert.equal(await page.locator('#name').inputValue(),'Test Example');
  mode='success';await page.locator('[data-submit]').click();await waitVisible(page.locator('[data-success]'));assert.match(await page.locator('[data-success-message]').textContent(),/not a confirmed appointment/);assert.equal(received.service,'dryer');assert.equal(received.email,'test@example.invalid');
  console.log('PASS simulated delivery failure and acknowledgement; no real request sent');
  // Browser page error events are never expected; the mock 503 is deliberately expected.
  assert.deepEqual(problems.filter(p=>!p.startsWith('HTTP 503 https://mock.example.invalid/')&&p!=='HTTP 500 '+new URL('/',base).href),[]);
  const nojs=await browser.newPage({javaScriptEnabled:false,viewport:{width:375,height:812}});
  await nojs.goto(base+'index.html');assert.ok(await nojs.locator('h1').isVisible());assert.ok(await nojs.locator('[data-slide="0"]').isVisible());await waitVisible(nojs.locator('.no-js-nav'));
  console.log('PASS no-JavaScript primary content and navigation');
  await nojs.close();await page.close();
 }finally{if(browser)await browser.close();server.close();}
}
main().catch(err=>{console.error(err);server.close();process.exitCode=1;});
