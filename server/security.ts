export type LimitEntry={count:number;resetTime:number};
export function takeRateLimit(map:Map<string,LimitEntry>,key:string,max:number,windowMs:number,now=Date.now()){
  const old=map.get(key);
  if(!old||old.resetTime<=now){if(!old&&map.size>=10000)return false;map.set(key,{count:1,resetTime:now+windowMs});return true;}
  if(old.count>=max)return false;old.count++;return true;
}
export function validQuizLanguage(lang:unknown):lang is "en"|"te"{return lang==="en"||lang==="te";}
export function validAudio(data:unknown,mime:unknown){
 if(typeof mime!=="string"||typeof data!=="string"||data.length<16||data.length>1500000||data.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(data))return false;
 const type=mime.split(";")[0].toLowerCase();
 if(!["audio/webm","audio/ogg","audio/mp4","audio/wav","audio/x-wav","audio/mpeg","audio/aac"].includes(type))return false;
 const b=Buffer.from(data,"base64");if(b.length<12)return false;
 if(type==="audio/webm")return b.subarray(0,4).equals(Buffer.from([0x1a,0x45,0xdf,0xa3]));
 if(type==="audio/ogg")return b.toString("ascii",0,4)==="OggS";
 if(type==="audio/mp4")return b.toString("ascii",4,8)==="ftyp";
 if(type==="audio/wav"||type==="audio/x-wav")return b.toString("ascii",0,4)==="RIFF"&&b.toString("ascii",8,12)==="WAVE";
 return b[0]===0xff&&(b[1]&0xe0)===0xe0||b.toString("ascii",0,3)==="ID3";
}
