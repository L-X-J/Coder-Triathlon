import {icon} from './icons.js'
export const btn=(act,text,cls='',symbol='',disabled=false)=>`<button type="button" class="btn ${cls}" data-act="${act}" ${disabled?'disabled':''}>${symbol?icon(symbol):''}${text}</button>`
export const sq=(action,name,title)=>`<button type="button" class="square" data-act="${action}" title="${title}" aria-label="${title}">${icon(name)}</button>`
export const title=(text,name,close='close')=>`<h2>${icon(name)}${text}${close?`<button data-act="${close}" aria-label="${close==='close'?'关闭':'返回'}">${icon(close==='close'?'close':'back')}</button>`:''}</h2>`
export const row=(name,val,cls='')=>`<div class="row"><span>${name}</span><strong class="${cls}">${val}</strong></div>`
export const actions=(content,two=false)=>`<div class="actions ${two?'split':''}">${content}</div>`
export const option=(act,name,detail,disabled=false)=>`<button class="option" data-act="${act}" ${disabled?'disabled':''}><span>${name}</span>${detail?`<small>${detail}</small>`:''}</button>`
export const escapeText=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
