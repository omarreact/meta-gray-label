(async function(){
'use strict';
const theme=document.documentElement.dataset.layout;
const root=new URL('.',location.href);
const errorMode=document.documentElement.dataset.error==='true';
const read=async path=>{const r=await fetch(new URL(path,root));if(!r.ok)throw Error('Unable to load '+path);return r.text()};
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const getMain=s=>s.match(/<main\b[\s\S]*?<\/main>/i)?.[0];

function sourceTitle(p){return p.blocks.find(b=>b.type==='h1').text}
function sourceIntro(p){return p.blocks.find(b=>b.type==='p')?.text||''}
function sourceMeta(p){return sourceIntro(p).slice(0,157).replace(/\s+\S*$/,'')+'…'}
function metadata(html,p){
 const title=escape(sourceTitle(p)+' | Meta Grey Label'),description=escape(sourceMeta(p));
 return html.replace(/<title>[\s\S]*?<\/title>/i,()=>'<title>'+title+'</title>')
 .replace(/(<meta\b[^>]*(?:name|property)=["'](?:description|og:description|twitter:description)["'][^>]*content=["'])[^"']*(["'][^>]*>)/gi,(_,a,b)=>a+description+b)
 .replace(/(<meta\b[^>]*(?:name|property)=["'](?:og:title|twitter:title)["'][^>]*content=["'])[^"']*(["'][^>]*>)/gi,(_,a,b)=>a+title+b)
 .replace(/<meta\b[^>]*name=["']keywords["'][^>]*>/gi,'')
 .replace(/<\/head>/i,()=>'<meta name="keywords" content="'+escape(p.keywords)+'"></head>');
}
function contentMarkup(blocks,p,sourcePages){
 const norm=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
 const aliases={'pricingandpackages':'pricing','getaquote':'get-quote','blogsandnews':'insights','mt4andmt5adminlicense':'mt-admin-license','fxcrmandtraderoom':'forex-crm','fxcompanyandlicense':'forex-company-license','brandingandmarketing':'branding-marketing','abookbbookandhybrid':'a-book-b-book-hybrid','ibandaffiliateportal':'ib-portal','backofficeandadminpanel':'back-office','kycandcompliancemodule':'kyc-compliance','depositandwithdrawalautomation':'payments-automation','bankandmerchantaccountsupport':'bank-merchant-account','logoandbrandidentity':'brand-identity','forexseoandmarketing':'forex-marketing','ibandaffiliatemarketing':'ib-marketing','mt4andmt5plugins':'mt-plugins','reportsandanalytics':'reports-analytics','copytradingpammandmam':'copy-trading','mobiletradingappiosandandroid':'mobile-trading-app'};
 let html='',list=false;
 for(const b of blocks){
  if(b.type!=='li'&&list){html+='</ul>';list=false;}
  if(b.type==='li'){
   if(!list){html+='<ul>';list=true;}
   const target=p.slug==='sitemap'&&(sourcePages.find(x=>norm(x.label)===norm(b.text))?.slug||aliases[norm(b.text)]);
   html+='<li>'+(target?'<a href="'+(target==='home'?'index.html':escape(target)+'.html')+'">'+escape(b.text)+'</a>':escape(b.text))+'</li>';
  }else if(/^h[3-6]$/.test(b.type))html+='<'+b.type+'>'+escape(b.text)+'</'+b.type+'>';
  else html+='<p>'+escape(b.text)+'</p>';
 }
 if(list)html+='</ul>';
 return html;
}
function contentSections(p,sourcePages,skipIntro=false){
 const blocks=p.blocks.filter(b=>b.type!=='h1');const sections=[];let cur={heading:'',blocks:[]};
 for(const b of blocks){if(b.type==='h2'){if(cur.blocks.length||cur.heading)sections.push(cur);cur={heading:b.text,blocks:[]};}else cur.blocks.push(b);}
 if(cur.blocks.length||cur.heading)sections.push(cur);
 let n=0;
 return sections.map(s=>{
  if(!s.heading){
   const bs=skipIntro?s.blocks.slice(1):s.blocks;
   return bs.length?'<section class="mgl-inner-section mgl-inner-intro"><div class="mgl-inner-container">'+contentMarkup(bs,p,sourcePages)+'</div></section>':'';
  }
  n++;
  let lead=[],cards=[],card=null;
  for(const b of s.blocks){if(b.type==='h3'){card={heading:b.text,blocks:[]};cards.push(card);}else if(card)card.blocks.push(b);else lead.push(b);}
  const cardHtml=cards.map((c,i)=>'<div class="mgl-inner-card"><p class="mgl-inner-eyebrow">'+String(i+1).padStart(2,'0')+'</p><h3>'+escape(c.heading)+'</h3>'+contentMarkup(c.blocks,p,sourcePages)+'</div>').join('');
  return '<section id="inner-section-'+n+'" class="mgl-inner-section mgl-inner-pattern--'+(cards.length?'cards':'story')+'"><div class="mgl-inner-container"><div class="mgl-inner-section-heading"><p class="mgl-inner-eyebrow">'+String(n).padStart(2,'0')+' / Explore the detail</p><h2>'+escape(s.heading)+'</h2></div><div class="mgl-inner-section-body">'+(lead.length?'<div class="mgl-inner-lead">'+contentMarkup(lead,p,sourcePages)+'</div>':'')+(cards.length?'<div class="mgl-inner-items">'+cardHtml+'</div>':'')+'</div></div></section>';
 }).join('');
}
function sourceLinks(p,pages){
 const children=pages.filter(x=>x.slug!==p.slug&&p.sourcePath!=='/'&&x.sourcePath.startsWith(p.sourcePath)&&x.sourcePath.slice(p.sourcePath.length).split('/').filter(Boolean).length===1);
 if(!children.length)return '';
 return '<section class="mgl-inner-section mgl-inner-selector"><div class="mgl-inner-container"><p class="mgl-inner-eyebrow">Choose your next step</p><h2>Explore '+escape(p.label)+'</h2><div class="mgl-inner-link-grid">'+children.map(x=>'<div class="mgl-inner-link-card"><h3>'+escape(x.label)+'</h3><p>'+escape(sourceMeta(x))+'</p><p><a href="'+escape(x.slug)+'.html">Explore '+escape(x.label)+' ↗</a></p></div>').join('')+'</div></div></section>';
}
function sourcePage(p,legacy,base,sourcePages){
 const old=getMain(legacy?.html||base), body=contentSections(p,sourcePages,true);
 const intro=escape(sourceIntro(p)), heading=escape(sourceTitle(p));
 if(p.slug==='contact'||p.slug==='get-quote'){
  let m=getMain(base);
  m=m.replace(/(<h1\b[^>]*>)[\s\S]*?<\/h1>/i,(_,a)=>a+heading+'</h1>').replace(/(<h1\b[^>]*>[\s\S]*?<\/h1>\s*<p>)[\s\S]*?<\/p>/i,(_,a)=>a+intro+'</p>');
  return metadata(base.replace(getMain(base),()=>m.replace(/<\/main>$/i,()=>'<div class="mgl-inner-page"><div class="mgl-inner-body">'+body+'</div></div></main>')),p);
 }
 if(p.slug==='insights'&&legacy){
  let m=old.replace(/(<h1\b[^>]*>)[\s\S]*?<\/h1>/i,(_,a)=>a+heading+'</h1>').replace(/(<p class="mgl-inner-summary">)[\s\S]*?<\/p>/i,(_,a)=>a+intro+'</p>');
  return metadata(base.replace(getMain(base),()=>m.replace(/<\/main>$/i,()=>'<div class="mgl-inner-body">'+body+'</div></main>')),p);
 }
 const design=old?.match(/class="mgl-design mgl-design--([a-z-]+)/)?.[1]||'company';
 const main='<main class="mgl-inner-page mgl-family-service mgl-category-'+escape(p.slug)+'" id="main-content"><div class="mgl-design mgl-design--'+escape(design)+'"><section class="mgl-inner-hero-v2"><div class="mgl-inner-container"><p class="mgl-inner-breadcrumb"><a href="index.html">Home</a> <span aria-hidden="true">/</span> <span>'+escape(p.label)+'</span></p><div class="mgl-inner-hero-layout"><div class="mgl-inner-hero-copy"><p class="mgl-inner-eyebrow">Meta Grey Label / '+escape(p.label)+'</p><h1>'+heading+'</h1><p class="mgl-inner-summary">'+intro+'</p><div class="mgl-inner-actions"><p class="mgl-inner-action"><a href="get-quote.html">Get a Quote ↗</a></p><p class="mgl-inner-action mgl-inner-action--secondary"><a href="contact.html">Contact us →</a></p></div></div></div></div></section><div class="mgl-inner-body">'+sourceLinks(p,sourcePages)+body+'</div></div></main>';
 return metadata(base.replace(getMain(base),()=>main),p);
}
function homepage(d,p){
 const b=p.blocks.map(x=>x.text),c={...d.homeCopy};
 const copy={t5:'Launch Your Forex Brokerage in 2 Days',t6:'With a Forex Grey Label Built for Growth',t7:b[1],t53:'One Forex Technology Provider',t54:'for Everything You Need',t55:b[4]+' '+b[5],t97:'Everything Included in',t98:'Your Brokerage Stack',t101:b[22],t102:b[23],t105:b[24],t106:b[25],t108:b[26],t109:b[27],t111:b[12],t112:b[13],t119:b[9],t127:b[7],t134:b[13],t142:'Why Brokers',t143:'Pick Us',t144:b[35],t154:'How We Get You',t155:'Live in 2 Days',t156:b[15],t157:b[16],t158:b[17],t159:b[18],t160:b[19],t161:'Launch readiness',t162:b[20],t191:'How quickly can a brokerage go live?',t192:b[20],t196:b[23],t231:'Ready to Start',t232:'Your Brokerage?',t233:b[37]};
 for(const [k,v] of Object.entries(copy))c[k]=escape(v);
 let h=d.homeLayouts['theme-1'].replace(/\{\{COPY:([a-z0-9]+)\}\}/g,(_,id)=>{if(!(id in c))throw Error('Missing homepage copy '+id);return c[id]});
 h=h.replace(/(<h1 id="fxh-hero-title">[\s\S]*?<\/h1>\s*<p>[\s\S]*?<\/p>)/i,(_,x)=>x+'<p>'+escape(b[2])+'</p>');
 const cards=[[b[10],b[11],'mt-admin-license'],[b[28],b[29],'payment-gateways'],[b[30],b[31],'forex-company-license'],[b[32],b[33],'branding-marketing']];
 const add='<section class="fxh-section" aria-label="Additional brokerage services"><div class="fxh-wrap"><div class="mgl-inner-section-heading"><h2>More of your brokerage stack</h2></div><div class="mgl-inner-link-grid">'+cards.map(([title,description,slug])=>'<div class="mgl-inner-link-card"><h3>'+escape(title)+'</h3><p>'+escape(description)+'</p><p><a href="'+slug+'.html">Explore '+escape(title)+' ↗</a></p></div>').join('')+'</div></div></section>';
 return metadata(h.replace(/<\/main>/i,()=>add+'</main>'),p);
}
function themeNavigation(header,footer,sourcePages){
 const link=(slug,label)=>'<a class="mgl-dropdown-link" href="'+slug+'.html">'+escape(label)+'</a>';
 const after=(html,href,links)=>html.replace(new RegExp('(<a\\b[^>]*href="'+href+'\\.html"[^>]*>[\\s\\S]*?<\\/a>)','i'),(_,a)=>a+links.map(([s,l])=>link(s,l)).join(''));
 header=after(header,'white-label-pricing',[['white-label-vs-grey-label','White Label vs Grey Label']]);
 header=after(header,'grey-label-pricing',[['upgrade-to-admin','Upgrade to Admin License']]);
 header=after(header,'mt-admin-license',[['mt4-admin-license','MT4 Admin License'],['mt5-admin-license','MT5 Admin License']]);
 header=after(header,'forex-broker-turnkey',[['turnkey-packages','Turnkey Packages']]);
 header=after(header,'forex-crm',[['traders-room',"Trader's Room"],['ib-portal','IB / Affiliate Portal']]);
 header=after(header,'why-choose-us',[['testimonials','Client Testimonials']]);
 header=after(header,'offshore-company-formation',[['license-options','Forex License Options'],['bank-merchant-account','Bank & Merchant Account Support']]);
 const change=(label,slug)=>{header=header.replace(/<a\b[^>]*href="[^"]+"[^>]*>[^<]*<\/a>/gi,m=>m.includes('>'+label+'<')?m.replace(/href="[^"]+"/,'href="'+slug+'.html"'):m)};
 for(const [l,s] of [['Pricing / Packages','pricing'],['Branding & Marketing','branding-marketing'],['Forex Website Design','website-design'],['Logo & Brand Identity','brand-identity'],['Forex SEO & Marketing','forex-marketing'],['IB & Affiliate Marketing','ib-marketing'],['MT4 / MT5 Plugins','mt-plugins'],['Copy Trading / PAMM / MAM','copy-trading'],['Risk Management Tools','risk-management'],['Payment Gateways (PSPs)','payment-gateways'],['Reports & Analytics','reports-analytics'],['FAQ','faq']])change(l,s);
 header=after(header,'mt-plugins',[['tools-for-brokers','All Broker Tools']]);
 header=header.replace(/(<a\b[^>]*href=")contact\.html("(?=[^>]*>)[^>]*>\s*Get a Quote)/gi,'$1get-quote.html$2');
 footer=footer.replace(/(<li class="footer__linklist-item"><a href="index\.html#faq">FAQs<\/a><\/li>)/,()=>'<li class="footer__linklist-item"><a href="faq.html">FAQs</a></li>'+[['pricing','Pricing'],['get-quote','Get a Quote'],['sitemap','Sitemap'],['privacy-policy','Privacy Policy'],['terms-and-conditions','Terms & Conditions'],['risk-disclosure','Risk Disclosure']].map(([s,l])=>'<li class="footer__linklist-item"><a href="'+s+'.html">'+escape(l)+'</a></li>').join(''));
 return [header,footer];
}

try{
let [raw,header,footer]=await Promise.all([read('../site-content.json'),read('header.html'),read('footer.html')]);
const d=JSON.parse(raw),slug=new URLSearchParams(location.search).get('page')||'home';
const source=theme==='theme-1'?JSON.parse(await read('content.json')):null;
const sourcePages=source?.pages||[];
if(source&&sourcePages.length!==58)throw Error('Incomplete Theme 1 content');
if(source)[header,footer]=themeNavigation(header,footer,sourcePages);
const sourceRecord=sourcePages.find(p=>p.slug===slug);
const known=new Set([...d.pages.map(p=>p.slug),...sourcePages.map(p=>p.slug)]);
let p=d.pages.find(x=>x.slug===slug),html;
if(errorMode||(!p&&!sourceRecord)){
 p={title:'Page not found | Meta Grey Label',description:'Page not found.'};
 const m='<main id="main-content" class="mgl-inner-page"><section class="mgl-inner-hero-v2"><div class="mgl-inner-container"><h1>Page not found</h1><p>The requested page is unavailable.</p><a href="index.html">Return home</a></div></section></main>';
 if(theme==='theme-1'){const example=d.pages.find(x=>x.slug==='about-us').html;html=example.replace(getMain(example),()=>m).replace(/<title>[\s\S]*?<\/title>/i,'<title>'+p.title+'</title>');}
 else html=d.alternatePageTemplate.replace('{{PAGE_MAIN}}',()=>m).replace('{{PAGE_TITLE}}',()=>p.title).replace('{{PAGE_DESCRIPTION}}',()=>p.description);
 html=html.replace(/<meta\b[^>]*name=["']robots["'][^>]*>/gi,'').replace(/<\/head>/i,'<meta name="robots" content="noindex"></head>');
}
else if(sourceRecord){
 const old=p,base=(['contact','get-quote'].includes(slug)?d.pages.find(x=>x.slug==='contact'):p||d.pages.find(x=>x.slug==='about-us')).html;
 html=slug==='home'?homepage(d,sourceRecord):sourcePage(sourceRecord,old,base,sourcePages);
 p={slug:sourceRecord.slug,title:sourceTitle(sourceRecord)+' | Meta Grey Label',description:sourceMeta(sourceRecord)};
}
else if(slug==='home')html=d.homeLayouts[theme].replace(/\{\{COPY:([a-z0-9]+)\}\}/g,(_,id)=>{if(!(id in d.homeCopy))throw Error('Missing homepage copy '+id);return d.homeCopy[id]});
else if(theme==='theme-1')html=p.html;
else{let m=getMain(p.html);if(!m)throw Error('Missing page content');m=m.replace(/<main\b/i,'<main data-layout="design2"');html=d.alternatePageTemplate.replace('{{PAGE_MAIN}}',()=>m).replace('{{PAGE_TITLE}}',()=>p.title).replace('{{PAGE_DESCRIPTION}}',()=>escape(p.description));}
html=html.replace(/<template\s+data-shared-part="header"\s*><\/template>/gi,()=>header).replace(/<template\s+data-shared-part="footer"\s*><\/template>/gi,()=>footer);
html=html.replace(/\bhref=(["'])([a-z0-9-]+)\.html([^"']*)\1/gi,(m,q,id,tail)=>known.has(id)&&id!=='home'?'href='+q+'./?page='+encodeURIComponent(id)+tail.replace(/^\?/,'&amp;')+q:id==='index'?'href='+q+'./'+tail+q:m);
html=html.replace(/<html\b/i,'<html data-mgl-theme="'+theme+'"');
const canonical=new URL('../theme-1/',root);
if(p.slug&&p.slug!=='home')canonical.searchParams.set('page',p.slug);
html=html.replace(/<\/head>/i,'<link rel="canonical" href="'+escape(canonical.href)+'"></head>');
document.open();document.write(html);document.close();
}catch(e){console.error(e);const status=document.getElementById('mgl-loading');if(status)status.textContent='Unable to load this page. Refresh to try again.';}
})();