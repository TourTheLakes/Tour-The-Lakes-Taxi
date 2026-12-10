// Separate terms gate. The reservation owner remains booking-page.js.
export const TERMS_VERSION='1.0';
export function createTermsGate({onAccept,onDecline,canAccept,onError}){
 const $=id=>document.getElementById(id);
 const dialog=$('termsDialog'), scroll=$('termsScroll'), body=$('termsBody'), confirm=$('termsConfirm'), reading=$('termsReading');
 let loaded=false,reached=false,accepted=false,declining=false,loading=false,aborting=false;
 function setText(id,text){const el=$(id);if(el.textContent!==text)el.textContent=text;}
 function update(){
  if(!dialog.open)return;
  const ready=loaded&&reached&&canAccept()&&!aborting;
  $('termsAccept').disabled=!ready;
  $('termsDecline').disabled=aborting;
  $('termsConfirmAccept').disabled=aborting;
  $('termsConfirmDecline').disabled=aborting;
  $('termsRetry').disabled=loading||aborting;
  setText('termsConfirmAccept',loaded&&reached?'Accept Terms & Conditions':'Return to terms');
  setText('termsCountdown',$('countdown').textContent);
  if(loaded&&!declining&&!aborting)setText('termsInstruction',reached?(canAccept()?'You have reached the end. You may now accept.':'Waiting for your reservation to be verified.'):'Scroll to the end of the document to enable acceptance.');
 }
 function checkEnd(){if(loaded&&dialog.open&&!declining&&scroll.clientHeight>0&&scroll.scrollTop+scroll.clientHeight>=scroll.scrollHeight-2){reached=true;update();}}
 function close(){if(dialog.open)dialog.close();}
 async function load(){
  if(loading||loaded||!dialog.open)return;
  loading=true;reached=false;$('termsRetry').hidden=true;$('termsInstruction').textContent='Loading Terms & Conditions…';$('termsError').textContent='';update();
  try{
   const response=await fetch(new URL('./terms-and-conditions.html?v='+TERMS_VERSION,import.meta.url),{cache:'no-store',credentials:'same-origin'});
   if(!response.ok)throw new Error('Terms unavailable');
   const doc=new DOMParser().parseFromString(await response.text(),'text/html');
   const article=doc.getElementById('bookingTermsDocument');
   if(!article||article.dataset.version!==TERMS_VERSION||!article.querySelector('h2')||!article.querySelector('[data-terms-end]')||!article.textContent.trim())throw new Error('Terms version or document invalid');
   // This template is text only. Copy permitted text elements, never executable markup.
   const nodes=Array.from(article.children).map(el=>{if(!['H2','P','SMALL'].includes(el.tagName))throw new Error('Unexpected terms markup');const copy=document.createElement(el.tagName.toLowerCase());copy.textContent=el.textContent;return copy;});
   if(!dialog.open)return;
   body.replaceChildren(...nodes);loaded=true;scroll.scrollTop=0;requestAnimationFrame(checkEnd);
  }catch(e){if(dialog.open){$('termsInstruction').textContent='The Terms & Conditions could not be loaded. Retry or decline to release your reservation.';$('termsRetry').hidden=false;}}
  finally{loading=false;update();}
 }
 function open(){if(accepted||dialog.open)return;declining=false;reading.hidden=false;confirm.hidden=true;$('termsError').textContent='';dialog.showModal();scroll.focus();update();if(!loaded)void load();else requestAnimationFrame(checkEnd);}
 function askDecline(){if(aborting||!dialog.open)return;declining=true;reading.hidden=true;confirm.hidden=false;$('termsError').textContent='';update();$('termsConfirmAccept').focus();}
 function returnToReading(){declining=false;confirm.hidden=true;reading.hidden=false;$('termsError').textContent='';update();scroll.focus();requestAnimationFrame(checkEnd);}
 function accept(){if(!dialog.open||!loaded||!reached||!canAccept()||aborting)return;accepted=true;close();onAccept(TERMS_VERSION);}
 async function decline(){if(!dialog.open||aborting)return;aborting=true;$('termsError').textContent='';update();try{await onDecline();}catch(e){if(dialog.open){$('termsError').textContent=e.message||'Unable to release your reservation. Please try again.';onError?.(e);}}finally{aborting=false;update();}}
 scroll.addEventListener('scroll',checkEnd,{passive:true});
 window.addEventListener('resize',checkEnd);
 dialog.addEventListener('cancel',e=>{e.preventDefault();askDecline();});
 $('termsAccept').addEventListener('click',accept);
 $('termsDecline').addEventListener('click',askDecline);
 $('termsConfirmAccept').addEventListener('click',()=>{if(loaded&&reached&&canAccept())accept();else returnToReading();});
 $('termsConfirmDecline').addEventListener('click',()=>void decline());
 $('termsRetry').addEventListener('click',()=>void load());
 return {open,close,update,accepted:()=>accepted};
}
