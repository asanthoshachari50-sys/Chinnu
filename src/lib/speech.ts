import { authFetch } from "./firebase";
let currentAudio:HTMLAudioElement|null=null, currentUrl:string|null=null, generation=0, controller:AbortController|null=null;
let finishAudio:(()=>void)|null=null, finishNative:(()=>void)|null=null;
function notify(){window.dispatchEvent(new CustomEvent("chinnu-voice-error"));}
export function preloadVoices(){if("speechSynthesis" in window)window.speechSynthesis.getVoices();}
export function stopAllSpeech(){
 generation++;controller?.abort();controller=null;
 if("speechSynthesis" in window)window.speechSynthesis.cancel();
 finishNative?.();finishNative=null;
 if(currentAudio){currentAudio.pause();currentAudio.removeAttribute("src");currentAudio.load();currentAudio=null;}
 if(currentUrl){URL.revokeObjectURL(currentUrl);currentUrl=null;}
 finishAudio?.();finishAudio=null;
}
async function native(text:string,lang:"en"|"te",rate:number,id:number){
 if(!("speechSynthesis" in window))return false;
 const synth=window.speechSynthesis, voices=synth.getVoices();
 const exact=voices.filter(v=>v.lang.toLowerCase().split(/[-_]/)[0]===lang);
 const voice=exact.find(v=>v.lang.toLowerCase().replace("_","-")===lang+"-in")||exact[0];
 if(!voice&&lang==="te")return false;
 if(id!==generation)return true;
 return new Promise<boolean>(resolve=>{
   const u=new SpeechSynthesisUtterance(text);u.lang=voice?.lang||"en-IN";if(voice)u.voice=voice;u.rate=rate;
   let settled=false;const end=(ok:boolean)=>{if(settled)return;settled=true;clearTimeout(timer);if(finishNative===cancel)finishNative=null;resolve(ok);};
   const cancel=()=>end(true);
   const timer=setTimeout(()=>{end(false);synth.cancel();},Math.max(8000,text.length*200));
   finishNative=cancel;u.onend=()=>end(true);u.onerror=()=>end(false);
   try{synth.speak(u);}catch{end(false);}
 });
}
async function cloud(text:string,lang:"en"|"te",rate:number,id:number){
 if(!navigator.onLine)return false;
 const abort=new AbortController();controller=abort;
 try{
  const chunks=text.match(/.{1,180}(?:\s|$)|.{1,180}/gu)||[text];
  for(const part of chunks){
   if(id!==generation)return true;
   const response=await authFetch("/api/tts",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text:part.trim(),lang}),signal:abort.signal});
   if(!response.ok)return false;
   const blob=await response.blob();if(id!==generation)return true;
   if(!blob.type.startsWith("audio/"))return false;
   const url=URL.createObjectURL(blob),audio=new Audio(url);currentUrl=url;currentAudio=audio;audio.playbackRate=rate;
   const ok=await new Promise<boolean>(resolve=>{
    let settled=false;
    const end=(ok:boolean)=>{if(settled)return;settled=true;clearTimeout(timer);if(finishAudio===cancel)finishAudio=null;resolve(ok);};
    const cancel=()=>end(true);const timer=setTimeout(()=>{audio.pause();end(false);},Math.max(12000,part.length*250));
    finishAudio=cancel;audio.onended=()=>end(true);audio.onerror=()=>end(false);audio.play().catch(()=>end(false));
   });
   audio.pause();URL.revokeObjectURL(url);if(currentAudio===audio)currentAudio=null;if(currentUrl===url)currentUrl=null;
   if(!ok)return false;
  }
  return true;
 }catch{return id!==generation;}finally{if(controller===abort)controller=null;}
}
export async function speakText(text:string,lang:"en"|"te",rate=0.85):Promise<void>{
 if(!text.trim())return;
 stopAllSpeech();const id=generation;const speed=Math.max(0.5,Math.min(rate,1.5));
 // Use matching local voices first. Never substitute Hindi for Telugu.
 const ok=await native(text,lang,speed,id);
 if(ok||id!==generation)return;
 const remote=await cloud(text,lang,speed,id);
 if(!remote&&id===generation)notify();
}
