(function(){
'use strict';
const root=document.documentElement;
root.setAttribute('data-bs-theme','dark');
function ready(){
 const header=document.querySelector('.mgl-site-header'),nav=document.querySelector('.mgl-primary-nav'),toggle=document.querySelector('.mgl-menu-toggle');
 function closeNav(){if(nav)nav.classList.remove('is-open');if(toggle)toggle.setAttribute('aria-expanded','false');root.classList.remove('mgl-nav-open');}
 if(toggle&&nav)toggle.addEventListener('click',()=>{let open=nav.classList.toggle('is-open');toggle.setAttribute('aria-expanded',String(open));root.classList.toggle('mgl-nav-open',open);});
 document.querySelectorAll('[data-nav-disclosure]').forEach(btn=>btn.addEventListener('click',()=>{let li=btn.closest('.mgl-nav-item');if(!li)return;let open=li.classList.toggle('is-open');btn.setAttribute('aria-expanded',String(open));}));
 document.addEventListener('keydown',e=>{if(e.key==='Escape')closeNav();});
 if(nav)nav.addEventListener('click',e=>{if(e.target.closest('a'))closeNav();});
 if(header){const update=()=>header.classList.toggle('is-scrolled',window.scrollY>16);window.addEventListener('scroll',update,{passive:true});update();}
 const btn=document.getElementById('btnSwitch');if(btn){let theme='dark';try{theme=localStorage.getItem('mgl-wp-color')||'dark'}catch(e){} const apply=v=>{root.setAttribute('data-bs-theme',v);btn.setAttribute('aria-pressed',String(v==='dark'));btn.setAttribute('aria-label','Switch to '+(v==='dark'?'light':'dark')+' theme');};apply(theme);btn.addEventListener('click',()=>{theme=root.dataset.bsTheme==='dark'?'light':'dark';try{localStorage.setItem('mgl-wp-color',theme)}catch(e){}apply(theme);});}
 const form=document.getElementById('mgl-enquiry-form');if(form){form.addEventListener('submit',e=>{e.preventDefault();if(!form.reportValidity())return;const output=document.getElementById('mgl-enquiry-output'),summary=document.getElementById('mgl-enquiry-summary');if(summary)summary.textContent=Array.from(new FormData(form)).filter(x=>x[1]).map(x=>x[0]+': '+x[1]).join('\n');if(output)output.hidden=false;});const copy=document.getElementById('mgl-copy-enquiry');if(copy)copy.addEventListener('click',async()=>{const status=document.getElementById('mgl-enquiry-status');try{await navigator.clipboard.writeText(document.getElementById('mgl-enquiry-summary').textContent);if(status)status.textContent='Enquiry copied.';}catch(e){if(status)status.textContent='Select and copy the enquiry text manually.';}});}
 document.querySelectorAll('.preloader').forEach(x=>x.remove());
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);else ready();
})();