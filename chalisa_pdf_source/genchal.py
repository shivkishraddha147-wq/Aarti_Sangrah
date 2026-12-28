import json,html,re,subprocess,sys
sys.path.insert(0,'/home/claude/work/pdf')
from playwright.sync_api import sync_playwright
from pypdf import PdfReader,PdfWriter
from gen import CSS,dn,vtxt,find_pages
r=json.load(open('/home/claude/work/chal18.json'))
EXTRA='''
.ch{break-before:page;text-align:center}
.ch h2{font-size:22pt;color:#7a1f12;margin:0 0 2mm;line-height:1.4}
.ch .tag{font-size:10pt;color:#8a6a4a;margin-bottom:4mm}
.vy{break-before:page}
.vy h2{font-size:17pt;color:#7a1f12;text-align:center;margin:0 0 1mm}
.vy .tag{font-size:10pt;color:#8a6a4a;text-align:center;margin-bottom:4mm}
.u{margin:0 0 5mm;break-inside:avoid;border-bottom:1px dotted #c9a46a;padding-bottom:3mm}
.u .m{text-align:center;color:#7a1f12;font-size:12pt;line-height:1.6;margin-bottom:1.5mm}
.u .a,.u .b{text-align:left;font-size:11.5pt;line-height:1.65;margin:0 0 1mm}
.u .a b,.u .b b{color:#7a1f12}
.note{font-size:10pt;color:#6a5030;text-align:center;margin:6mm 0 0}
.toc .row{font-size:10.5pt;line-height:1.0;margin:0}.toc .row .t{font-size:10.5pt}
h2.ix{margin-bottom:2mm;font-size:18pt;padding-bottom:2mm}
.disc{margin:4mm 0 0;padding:2mm 3mm;break-inside:avoid;border:1px solid #c9a46a;background:#f6f6f6;font-size:9pt;line-height:1.4;color:#5a3a1a;text-align:left}
.disc b{color:#7a1f12}
.pic{break-before:page;text-align:center;break-after:avoid}.pic img{width:112mm;height:auto;border:1.2px solid #333;display:block;margin:2mm auto 0}.pic .cap{font-size:15pt;color:#222;margin-top:4mm}
'''
def units(k):
    d={}
    for l in open('/home/claude/chal/%02d.txt'%k,encoding='utf8'):
        l=l.rstrip('\n')
        if not l: continue
        key,a,v=l.split('|',2); d[key]=(a,v)
    return d
def mool_of(bl,key):
    if '-' in key:
        a,b=map(int,key.split('-')); return '\n'.join(bl[i]['x'] for i in range(a,b+1) if bl[i]['t']=='v')
    return bl[int(key)]['x']
def build(pages=None,mk=True):
    o=['<html><head><meta charset="utf-8"><style>'+CSS+EXTRA+'</style></head><body>']
    o.append('<div class="cover"><div class="om">ॐ</div><h1>चालीसा संग्रह<br>अर्थ सहित व्याख्या</h1><div class="rule"></div><div class="sub">%s पाठ · मूल पाठ के बाद सरल हिन्दी अर्थ और व्याख्या</div><div class="cl">नित्यश्रद्धा</div></div>'%dn(len(r)))
    o.append('<h2 class="ix">विषय-सूची</h2><div class="toc">')
    for k,it in enumerate(r):
        pg=dn(pages[k]) if pages else '००'
        o.append(f'<div class="row"><span class="t">{dn(k+1)}. {html.escape(it["title"])}</span><span class="d"></span><span class="p">{pg}</span></div>')
    o.append('</div>')
    if not __import__('os').environ.get('NODISC'): o.append('<div class="disc"><b>सूचना:</b> यह अर्थ और व्याख्या AI द्वारा मूल पाठ से सरल शब्दों में लिखी गई है। मूल पाठ अलग-अलग प्रकाशनों में थोड़ा भिन्न मिलता है, इसलिए कृपया अपनी परम्परा के प्रामाणिक संस्करण से मिलान करके ही पाठ करें।</div>')
    for k,it in enumerate(r):
        bl=it['blocks']
        o.append(f'<div class="pic"><img src="file:///home/claude/chalimg/{k:02d}.jpg"><div class="cap">{html.escape(it["title"])}</div></div>')
        o.append(f'<div class="ch"><h2>{(f'<span class="mk">@@{k}@@</span>' if mk else '')}{html.escape(it["title"])}</h2><div class="tag">मूल पाठ</div>')
        for b in bl:
            if b['t']=='h': o.append(f'<div class="h">{html.escape(b["x"])}</div>')
            elif b['t']=='v': o.append(f'<div class="v">{vtxt(b["x"])}</div>')
        o.append('</div>')
        o.append(f'<div class="vy"><h2>{html.escape(it["title"])} · अर्थ सहित व्याख्या</h2><div class="tag">पाठ पूरा हुआ, अब हर पद का अर्थ और व्याख्या</div>')
        for key,(a,v) in units(k).items():
            o.append(f'<div class="u"><div class="m">{vtxt(mool_of(bl,key))}</div><div class="a"><b>अर्थ:</b> {html.escape(a)}</div><div class="b"><b>व्याख्या:</b> {html.escape(v)}</div></div>')
        o.append('</div>')
    o.append('</body></html>')
    return '\n'.join(o)
out='/home/claude/work/pdf/Chalisa_Sangrah_Arth_Vyakhya.pdf'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); pg=b.new_page()
    def pdf(h,path):
        open('/tmp/_c.html','w',encoding='utf8').write(h); pg.goto('file:///tmp/_c.html'); pg.wait_for_timeout(500)
        pg.pdf(path=path,prefer_css_page_size=True,print_background=True)
    pdf(build(),'/tmp/c1.pdf'); res,n=find_pages('/tmp/c1.pdf',18)
    pages=[res[k] for k in range(len(r))]
    pdf(build(pages),'/tmp/c2.pdf'); res2,n2=find_pages('/tmp/c2.pdf',18); pdf(build(pages,False),out)
    print('stable',all(res2[k]==pages[k] for k in range(len(r))),'pages',n2)
    rd=PdfReader(out); wr=PdfWriter(); wr.append(rd)
    wr.add_outline_item('विषय-सूची',1)
    for k,it in enumerate(r): wr.add_outline_item(it['title'],pages[k]-1)
    wr.add_metadata({'/Title':'चालीसा संग्रह · अर्थ सहित व्याख्या','/Author':'नित्यश्रद्धा'}); wr.write(out)
