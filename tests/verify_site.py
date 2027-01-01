#!/usr/bin/env python3
"""Dependency-free static link, document and asset checks."""
from html.parser import HTMLParser
from html import unescape
from pathlib import Path
from urllib.parse import urlsplit, unquote
import json,re,collections,sys
ROOT=Path(__file__).resolve().parents[1]
class Page(HTMLParser):
 def __init__(self):
  super().__init__(convert_charrefs=True);self.tags=[];self.ld=[];self.in_ld=False
 def handle_starttag(self,tag,attrs):
  a=dict(attrs);self.tags.append((tag,a))
  if tag=='script' and a.get('type')=='application/ld+json':self.in_ld=True;self.ld.append('')
 def handle_data(self,data):
  if self.in_ld:self.ld[-1]+=data
 def handle_endtag(self,tag):
  if tag=='script':self.in_ld=False
def parse(f):
 o=Page();o.feed(f.read_text(encoding='utf-8'));return o
pages=sorted(ROOT.rglob('*.html'));parsed={f:parse(f) for f in pages}
errors=[];links=0;imgs=0;js=0
def check(ok,msg):
 if not ok: errors.append(msg)
for f,o in parsed.items():
 rel=f.relative_to(ROOT); t=o.tags
 ids=[a['id'] for tag,a in t if 'id' in a]; dup=[x for x,n in collections.Counter(ids).items() if n>1]
 check(not dup,f'{rel}: duplicate ids {dup}')
 check(sum(tag=='h1' for tag,a in t)==1,f'{rel}: requires exactly one H1')
 for name in ['viewport','description','robots']:
  check(any(tag=='meta' and a.get('name')==name and a.get('content') for tag,a in t),f'{rel}: missing {name}')
 check(any(tag=='html' and a.get('lang') for tag,a in t),f'{rel}: missing document language')
 check(any(tag=='main' for tag,a in t),f'{rel}: missing main')
 for ld in o.ld:
  try:json.loads(ld)
  except Exception:errors.append(f'{rel}: invalid JSON-LD')
 def ref(value,tag):
  global links
  links+=1
  p=urlsplit(value)
  if p.scheme or p.netloc:
   check(tag not in ['script','img','source','stylesheet'],f'{rel}: unexpected remote runtime resource {value}')
   return
  if f.name=='404.html' and value.startswith('/'):target=(ROOT/unquote(p.path).lstrip('/')).resolve()
  else:
   check(not value.startswith('/'),f'{rel}: use a relative link {value}')
   target=(f.parent/unquote(p.path)).resolve() if p.path else f
  if target.is_dir():target=target/'index.html'
  check(target.exists(),f'{rel}: missing {value}')
  if p.fragment and target in parsed:
   check(any(a.get('id')==p.fragment for _,a in parsed[target].tags),f'{rel}: missing anchor {value}')
 for tag,a in t:
  if tag=='img':
   imgs+=1
   check('alt' in a,f'{rel}: missing image alt')
   if a.get('src'):
    check(bool(a.get('alt')),f'{rel}: content image missing descriptive alt')
    check(a.get('width','').isdigit() and a.get('height','').isdigit(),f'{rel}: image dimensions absent')
  if tag=='script' and a.get('src'):js+=1
  for attr in ['href','src','action','data-src']:
   if a.get(attr):
    kind='stylesheet' if tag=='link' and a.get('rel')=='stylesheet' else tag
    ref(a[attr],kind)
  if a.get('srcset'):
   widths=[]
   for src in a['srcset'].split(','):
    pieces=src.strip().split()
    ref(pieces[0],tag)
    if len(pieces)>1:widths.append(pieces[1])
   check(len(widths)==len(set(widths)),f'{rel}: duplicate srcset descriptor')
  if tag=='label' and a.get('for'):
   check(a['for'] in ids,f'{rel}: label points to missing {a["for"]}')
  for attr in ['aria-controls','aria-labelledby','aria-describedby']:
   if a.get(attr):
    for idref in a[attr].split():check(idref in ids,f'{rel}: missing ARIA target {idref}')
 text=f.read_text()
 check(chr(0x2014) not in unescape(text),f'{rel}: em dash found')
 check(not re.search(r'cdn\.tailwindcss\.com|clarax|lorem ipsum',text,re.I),f'{rel}: legacy or placeholder content')
config=json.loads((ROOT/'site-settings.json').read_text())
tel='tel:+'+re.sub(r'\D','',config['phone'])
for f,o in parsed.items():
 rel=f.relative_to(ROOT);hrefs=[a.get('href','') for t,a in o.tags if t=='a']
 check({x for x in hrefs if x.startswith('tel:')}=={tel},f'{rel}: missing or inconsistent phone link')
 check({x for x in hrefs if x.startswith('mailto:')}=={'mailto:'+config['email']},f'{rel}: missing or inconsistent email link')
 check(any(x.startswith('https://www.google.com/maps/dir/') for x in hrefs),f'{rel}: missing directions link')
 ld=json.loads(o.ld[0]);business=ld.get('provider',ld)
 check(business['name']==config['businessName'] and 'tel:'+business['telephone']==tel and business['address']['streetAddress']==config['address']['street'],f'{rel}: structured data does not match site settings')
 check('J & G' not in unescape(f.read_text()),f'{rel}: old business name')
if not config['launchReady']:check('noindex' in (ROOT/'_headers').read_text(),'_headers: preview indexable')
for name in ['service-request','contact']:check(any(t=='form' and a.get('name')==name and a.get('data-netlify')=='true' for o in parsed.values() for t,a in o.tags),f'Netlify form missing: {name}')
for f,o in parsed.items():
 if not config['launchReady']:check(any(t=='meta' and a.get('name')=='robots' and 'noindex' in a.get('content','') for t,a in o.tags),f'{f.name}: preview indexable')
check((ROOT/'assets/media/equipment-3d.mp4').stat().st_size>0,'Missing 3D clip')
for name in ['logo-horizontal.webp','favicon.png','apple-touch-icon.png','icon-512.png','social-card.png']:check((ROOT/'assets/brand'/name).exists(),'Missing logo file: '+name)
check(len(pages)==20,f'Expected 20 HTML documents, got {len(pages)}')
for f in (ROOT/'assets/css').glob('*.css'):
 for r in re.findall(r'url\(["\']?([^)"\']+)',f.read_text()):
  if not r.startswith('data:'):check((f.parent/r).resolve().exists(),f'CSS missing asset {r}')
if errors:
 print('\n'.join(errors));sys.exit(1)
print(f'PASS: {len(pages)} HTML documents; {links} local/link resource references; {imgs} image elements; {js} script references; metadata, headings, ARIA targets, labels, preview indexing and CSS assets.')
