// Separate terms gate. The reservation owner remains booking-page.js.
export const TERMS_VERSION='1.0';
export function createTermsGate({onAccept,onAccepted,onDecline,canAccept,onError}){
 const $=id=>document.getElementById(id);
 const panel=$('termsPanel'), scroll=$('termsScroll'), body=$('termsBody'), confirm=$('termsConfirm'), reading=$('termsReading');
 let termsHash=null,loaded=false,reached=false,accepted=false,declining=false,loading=false,aborting=false;
 function setText(id,text){const el=$(id);if(el.textContent!==text)el.textContent=text;}
 function update(){
  if(panel.hidden)return;
  const ready=loaded&&reached&&canAccept()&&!aborting;
  $('termsAccept').disabled=!ready;
  $('termsDecline').disabled=aborting;
  $('termsConfirmAccept').disabled=aborting;
  $('termsConfirmDecline').disabled=aborting;
  $('termsRetry').disabled=loading||aborting;
  setText('termsConfirmAccept',loaded&&reached?'Accept Terms & Conditions':'Return to terms');
  if(loaded&&!declining&&!aborting)setText('termsInstruction',reached?(canAccept()?'If you understand and agree to these Terms & Conditions, please accept to continue.':'Waiting for your reservation to be verified.'):'Please read these Terms & Conditions in full before accepting and continuing.');
 }
 function checkEnd(){if(loaded&&!panel.hidden&&!declining&&scroll.clientHeight>0&&scroll.scrollTop+scroll.clientHeight>=scroll.scrollHeight-2){reached=true;update();}}
 function close(){panel.hidden=true;}
 async function load(){
  if(loading||loaded||panel.hidden)return;
  loading=true;reached=false;$('termsRetry').hidden=true;$('termsInstruction').textContent='Loading Terms & Conditions…';$('termsError').textContent='';update();
  try{
   const response=await fetch(new URL('./terms-and-conditions.html?v='+TERMS_VERSION,import.meta.url),{cache:'no-store',credentials:'same-origin'});
   if(!response.ok)throw new Error('Terms unavailable');
   const bytes=await response.arrayBuffer();
   termsHash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
   const doc=new DOMParser().parseFromString(new TextDecoder().decode(bytes),'text/html');
   const article=doc.getElementById('bookingTermsDocument');
   if(!article||article.dataset.version!==TERMS_VERSION||!article.querySelector('h2')||!article.querySelector('[data-terms-end]')||!article.textContent.trim())throw new Error('Terms version or document invalid');
   // This template is text only. Copy permitted text elements, never executable markup.
   const nodes=Array.from(article.children).map(el=>{if(!['H2','P','SMALL'].includes(el.tagName))throw new Error('Unexpected terms markup');const copy=document.createElement(el.tagName.toLowerCase());copy.textContent=el.textContent;return copy;});
   if(panel.hidden)return;
   body.replaceChildren(...nodes);loaded=true;scroll.scrollTop=0;requestAnimationFrame(checkEnd);
  }catch(e){if(!panel.hidden){$('termsInstruction').textContent='The Terms & Conditions could not be loaded. Retry or decline to release your reservation.';$('termsRetry').hidden=false;}}
  finally{loading=false;update();}
 }
 function open(){if(accepted||!panel.hidden)return;declining=false;reading.hidden=false;confirm.hidden=true;$('termsError').textContent='';panel.hidden=false;scroll.focus({preventScroll:true});update();if(!loaded)void load();else requestAnimationFrame(checkEnd);}
 function askDecline(){if(aborting||panel.hidden)return;declining=true;reading.hidden=true;confirm.hidden=false;$('termsError').textContent='';update();$('termsConfirmAccept').focus();}
 function returnToReading(){declining=false;confirm.hidden=true;reading.hidden=false;$('termsError').textContent='';update();scroll.focus();requestAnimationFrame(checkEnd);}
 async function accept(){
  if(panel.hidden||!loaded||!reached||!canAccept()||aborting)return;
  aborting=true;$('termsError').textContent='';update();
  try{await onAccept(TERMS_VERSION,termsHash);accepted=true;close();onAccepted?.();}
  catch(e){if(!panel.hidden){$('termsError').textContent=e.message||'Unable to confirm acceptance. Please try again.';onError?.(e);}}
  finally{aborting=false;update();}
 }
 function restoreAccepted(){accepted=true;close();onAccepted?.();}
 async function decline(){if(panel.hidden||aborting)return;aborting=true;$('termsError').textContent='';update();try{await onDecline();}catch(e){if(!panel.hidden){$('termsError').textContent=e.message||'Unable to release your reservation. Please try again.';onError?.(e);}}finally{aborting=false;update();}}
 scroll.addEventListener('scroll',checkEnd,{passive:true});
 window.addEventListener('resize',checkEnd);
 $('termsAccept').addEventListener('click',accept);
 $('termsDecline').addEventListener('click',askDecline);
 $('termsConfirmAccept').addEventListener('click',()=>{if(loaded&&reached&&canAccept())accept();else returnToReading();});
 $('termsConfirmDecline').addEventListener('click',()=>void decline());
 $('termsRetry').addEventListener('click',()=>void load());
 return {open,close,update,restoreAccepted,accepted:()=>accepted};
}
