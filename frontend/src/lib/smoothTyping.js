const EDITORS='textarea,input';
const SUPPORTED=new Set(['text','search','tel','url','password']);
export function installSmoothTyping(doc=document,win=window){
 const caret=doc.createElement('span'),mirror=doc.createElement('div');
 caret.className='site-smooth-caret';caret.hidden=true;mirror.className='site-caret-mirror';caret.setAttribute('aria-hidden','true');mirror.setAttribute('aria-hidden','true');
 doc.body.append(caret,mirror);doc.documentElement.setAttribute('spellcheck','false');
 let active=null,observer=null,frame=0,valueTimer=null,lastValue='',composing=false,originalCaret='';
 const reduced=win.matchMedia?.('(prefers-reduced-motion: reduce)');
 const configure=el=>{el.setAttribute('spellcheck','false');el.setAttribute('writingsuggestions','false');el.setAttribute('autocorrect','off');el.setAttribute('autocapitalize','off');el.setAttribute('data-gramm','false');el.setAttribute('data-gramm_editor','false');el.setAttribute('data-enable-grammarly','false');el.setAttribute('data-ms-editor','false');};
 doc.querySelectorAll(EDITORS).forEach(configure);
 const mutations=new win.MutationObserver(records=>{for(const record of records)for(const node of record.addedNodes){if(node.nodeType!==1)continue;if(node.matches(EDITORS))configure(node);node.querySelectorAll(EDITORS).forEach(configure);}if(active&&!active.isConnected)blur();});
 mutations.observe(doc.body,{childList:true,subtree:true});
 const native=()=>{caret.hidden=true;if(active)active.style.caretColor=originalCaret;};
 const update=()=>{frame=0;if(!active)return;
  if(reduced?.matches||composing||active.selectionStart!==active.selectionEnd){native();return;}
  const rect=active.getBoundingClientRect();if(!rect.width||!rect.height){native();return;}
  const style=win.getComputedStyle(active);
  for(const key of ['font','fontFamily','fontSize','fontWeight','fontStyle','fontVariant','fontFeatureSettings','fontVariationSettings','letterSpacing','lineHeight','padding','borderWidth','borderStyle','boxSizing','wordSpacing','tabSize','textAlign','direction','textIndent','textTransform','overflowWrap','wordBreak'])mirror.style[key]=style[key];
  mirror.style.boxSizing='border-box';mirror.style.width=(active.clientWidth+(parseFloat(style.borderLeftWidth)||0)+(parseFloat(style.borderRightWidth)||0))+'px';lastValue=active.value;mirror.style.whiteSpace=active.tagName==='TEXTAREA'?'pre-wrap':'pre';mirror.style.overflowWrap=active.tagName==='TEXTAREA'?'break-word':'normal';
  mirror.textContent=active.type==='password'?'•'.repeat(active.selectionStart):active.value.slice(0,active.selectionStart);
  const marker=doc.createElement('span');marker.textContent='\u200b';mirror.append(marker);
  const sx=rect.width/(active.offsetWidth||rect.width),sy=rect.height/(active.offsetHeight||rect.height);
  const x=(marker.offsetLeft-active.scrollLeft)*sx,y=(marker.offsetTop-active.scrollTop)*sy,height=(parseFloat(style.lineHeight)||(parseFloat(style.fontSize)||16)*1.25)*sy;
  if(x<0||y<0||x>rect.width||y+height>rect.height+2){native();return;}
  active.style.caretColor='transparent';caret.hidden=false;caret.style.left=(rect.left+x)+'px';caret.style.top=(rect.top+y)+'px';caret.style.height=height+'px';
 };
 const schedule=()=>{if(active&&!frame)frame=win.requestAnimationFrame(update);};
 const blur=()=>{win.clearInterval(valueTimer);valueTimer=null;native();observer?.disconnect();observer=null;active=null;};
 const focus=event=>{blur();const el=event.target;if(!el.matches?.(EDITORS))return;configure(el);
  if(el.tagName!=='TEXTAREA'&&!SUPPORTED.has(el.type))return;
  if(typeof el.selectionStart!=='number')return;
  active=el;lastValue=el.value;valueTimer=win.setInterval(()=>{if(active&&active.value!==lastValue)schedule();},100);originalCaret=el.style.caretColor;composing=false;
  observer=typeof win.ResizeObserver==='function'?new win.ResizeObserver(schedule):null;observer?.observe(el);schedule();
 };
 const compositionStart=()=>{composing=true;native();},compositionEnd=()=>{composing=false;schedule();};
 const events=['input','keyup','click','selectionchange','scroll','wheel','pointermove'];
 doc.addEventListener('focusin',focus);doc.addEventListener('focusout',blur);events.forEach(event=>doc.addEventListener(event,schedule,true));
 doc.addEventListener('compositionstart',compositionStart);doc.addEventListener('compositionend',compositionEnd);win.addEventListener('resize',schedule);reduced?.addEventListener('change',schedule);doc.fonts?.addEventListener('loadingdone',schedule);
 if(doc.activeElement?.matches?.(EDITORS))focus({target:doc.activeElement});
 return ()=>{blur();win.cancelAnimationFrame(frame);mutations.disconnect();caret.remove();mirror.remove();doc.removeEventListener('focusin',focus);doc.removeEventListener('focusout',blur);events.forEach(event=>doc.removeEventListener(event,schedule,true));doc.removeEventListener('compositionstart',compositionStart);doc.removeEventListener('compositionend',compositionEnd);win.removeEventListener('resize',schedule);reduced?.removeEventListener('change',schedule);doc.fonts?.removeEventListener('loadingdone',schedule);};
}
