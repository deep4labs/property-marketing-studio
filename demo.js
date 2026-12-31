'use strict';
const tabs=[...document.querySelectorAll('[role="tab"]')];
const status=document.getElementById('copy-status');
function activate(tab,focus=false){
 for(const item of tabs){const selected=item===tab;item.setAttribute('aria-selected',String(selected));item.tabIndex=selected?0:-1;document.getElementById(item.getAttribute('aria-controls')).hidden=!selected}
 status.textContent='Viewing '+tab.textContent.trim().replace(/^\d+\s*/,'')+'.';
 if(focus)tab.focus();
}
for(const tab of tabs){tab.addEventListener('click',()=>activate(tab));tab.addEventListener('keydown',e=>{const i=tabs.indexOf(tab);let n;switch(e.key){case 'ArrowRight':case 'ArrowDown':n=(i+1)%tabs.length;break;case 'ArrowLeft':case 'ArrowUp':n=(i+tabs.length-1)%tabs.length;break;case 'Home':n=0;break;case 'End':n=tabs.length-1;break;default:return}e.preventDefault();activate(tabs[n],true);})}
document.getElementById('copy-button').addEventListener('click',async()=>{
 const panel=document.querySelector('[role="tabpanel"]:not([hidden]) .copy-text');
 try{await navigator.clipboard.writeText(panel.innerText);status.textContent='Sample text copied.';}
 catch{const selection=window.getSelection(),range=document.createRange();range.selectNodeContents(panel);selection.removeAllRanges();selection.addRange(range);status.textContent='Text selected. Use your device’s Copy command.';}
});
