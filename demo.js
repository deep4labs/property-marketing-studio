'use strict';
const tabs=[...document.querySelectorAll('[role="tab"]')];
const status=document.getElementById('copy-status');
const trans=window.DEMO_HI||{};
let lang='en';
const textItems=[],attrItems=[];
const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
while(walker.nextNode()){const n=walker.currentNode,original=n.nodeValue,key=original.trim();if(Object.prototype.hasOwnProperty.call(trans,key))textItems.push({n,original,key});}
for(const el of document.querySelectorAll('[aria-label],[alt]'))for(const attr of ['aria-label','alt']){const value=el.getAttribute(attr);if(value&&Object.prototype.hasOwnProperty.call(trans,value))attrItems.push({el,attr,value});}
const tr=(value)=>lang==='hi'?(trans[value]||value):value;
function selectedTab(){return tabs.find(t=>t.getAttribute('aria-selected')==='true')||tabs[0]}
function viewing(){const name=selectedTab().textContent.trim().replace(/^\d+\s*/,'');status.textContent=lang==='hi'?'आप देख रहे हैं: '+name:'Viewing '+name+'.'}
function activate(tab,focus=false){for(const item of tabs){const selected=item===tab;item.setAttribute('aria-selected',String(selected));item.tabIndex=selected?0:-1;document.getElementById(item.getAttribute('aria-controls')).hidden=!selected}viewing();if(focus)tab.focus();}
for(const tab of tabs){tab.addEventListener('click',()=>activate(tab));tab.addEventListener('keydown',e=>{const i=tabs.indexOf(tab);let n;switch(e.key){case 'ArrowRight':case 'ArrowDown':n=(i+1)%tabs.length;break;case 'ArrowLeft':case 'ArrowUp':n=(i+tabs.length-1)%tabs.length;break;case 'Home':n=0;break;case 'End':n=tabs.length-1;break;default:return}e.preventDefault();activate(tabs[n],true);})}
document.getElementById('copy-button').addEventListener('click',async()=>{const panel=document.querySelector('[role="tabpanel"]:not([hidden]) .copy-text');try{await navigator.clipboard.writeText(panel.innerText);status.textContent=tr('Sample text copied.');}catch{const selection=window.getSelection(),range=document.createRange();range.selectNodeContents(panel);selection.removeAllRanges();selection.addRange(range);status.textContent=tr('Text selected. Use your device’s Copy command.');}});
const mediaItems=[...document.querySelectorAll('a[download][href$=".png"],a[download][href$=".txt"],a[download][href$=".mp4"],.poster img,video source')].map(el=>({el,attribute:el.tagName==='A'?'href':'src',original:el.getAttribute(el.tagName==='A'?'href':'src')}));
function localPath(path){return lang==='hi'?path.replace(/\.(png|txt|mp4)$/,'-hi.$1'):path}
function setLang(next){
 if(next===lang||!['hi','en'].includes(next))return;
 lang=next;document.documentElement.lang=lang==='hi'?'hi-IN':'en-IN';
 document.title=lang==='hi'?'प्रॉपर्टी मार्केटिंग स्टूडियो | अGyan360 • पब्लिक डेमो':'Property Marketing Studio | अGyan360 • Public demo';
 for(const {n,original,key} of textItems)n.nodeValue=lang==='hi'?original.replace(key,trans[key]):original;
 for(const {el,attr,value} of attrItems)el.setAttribute(attr,tr(value));
 for(const btn of document.querySelectorAll('[data-lang]'))btn.setAttribute('aria-pressed',String(btn.dataset.lang===lang));
 const video=document.querySelector('video');video.pause();
 document.querySelector('audio').pause();
 for(const {el,attribute,original} of mediaItems)el.setAttribute(attribute,localPath(original));
 video.poster=localPath('assets/story.png');video.load();
 viewing();
}
for(const button of document.querySelectorAll('[data-lang]'))button.addEventListener('click',()=>setLang(button.dataset.lang));
