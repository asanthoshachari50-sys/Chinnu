import React, {useState} from "react";
import { Languages, ShieldCheck } from "lucide-react";
import { LEARNER_ICONS } from "../data/icons";
import { LearnerIconSvg } from "./LearnerIconSvg";
import { authenticateLearner, resetLearnerPassword } from "../lib/firebase";
import { LearnerIdentity } from "../types";
interface Props {onLogin:(identity:LearnerIdentity)=>void; language:"en"|"te";onToggleLanguage:()=>void}
export const IconCodePicker:React.FC<Props> = ({onLogin,language,onToggleLanguage})=>{
  const [create,setCreate]=useState(false), [email,setEmail]=useState(""), [name,setName]=useState(""), [password,setPassword]=useState(""), [confirm,setConfirm]=useState(""), [icon,setIcon]=useState(LEARNER_ICONS[0].id), [busy,setBusy]=useState(false), [message,setMessage]=useState(""),[show,setShow]=useState(false);
  const t=(en:string,te:string)=>language==="en"?en:te;
  const submit=async(e:React.FormEvent)=>{e.preventDefault();if(busy)return;setMessage("");
    if(create&&(password.length<12||password!==confirm||!name.trim())){setMessage(t("Enter a name and matching passwords of at least 12 characters.","పేరు మరియు కనీసం 12 అక్షరాల ఒకే పాస్‌వర్డ్‌లను నమోదు చేయండి."));return;}
    setBusy(true);try{const id=await authenticateLearner(email.trim(),password,create,name.trim(),icon);setPassword("");setConfirm("");onLogin(id);}catch{setMessage(t("Could not open your account. Check your details or connection and try again.","ఖాతా తెరవలేకపోయాము. వివరాలు లేదా ఇంటర్నెట్ తనిఖీ చేయండి."));}finally{setBusy(false);}
  };
  const reset=async()=>{if(!email.trim()){setMessage(t("Enter your email first.","ముందుగా మీ ఇమెయిల్ నమోదు చేయండి."));return;}setBusy(true);try{await resetLearnerPassword(email.trim());}catch{}finally{setMessage(t("If an account exists, check your email for reset instructions.","ఖాతా ఉంటే పాస్‌వర్డ్ మార్చడానికి మీ ఇమెయిల్ చూడండి."));setBusy(false);}};
  const inputClass="w-full rounded-xl border-2 border-[#233046] bg-white px-4 py-3 text-base";
  return <div className="min-h-screen notebook-page notebook-margin flex flex-col items-center justify-center p-4 text-[#233046]">
    <div className="w-full max-w-xl flex justify-end mb-4"><button type="button" onClick={onToggleLanguage} className="flex gap-2 items-center rounded-full border-2 border-[#233046] px-4 py-2 bg-white"><Languages size={18}/>{t("తెలుగు","English")}</button></div>
    <div className="w-full max-w-xl bg-[#FAF6EE] border-4 border-[#233046] rounded-2xl shadow-[8px_8px_0px_0px_#233046] p-6 sm:p-8">
    <h1 className="text-5xl text-center font-bold font-kalam">Chinnu</h1><p className="text-center text-[#C97B72] font-bold my-3">చిన్ను - ఆంగ్ల సంభాషణ సాధన</p>
    <p className="text-center mb-5">{t("Your own private English notebook","మీ సొంత ఆంగ్ల సాధన పుస్తకం")}</p>
    <div className="flex gap-2 mb-5">{[false,true].map(mode=><button key={String(mode)} type="button" disabled={busy} aria-pressed={create===mode} onClick={()=>{setCreate(mode);setMessage("");setPassword("");setConfirm("");}} className={`flex-1 rounded-xl border-2 border-[#233046] py-3 font-bold ${create===mode?"bg-[#233046] text-white":"bg-white"}`}>{mode?t("Create account","కొత్త ఖాతా"):t("Log in","లాగిన్")}</button>)}</div>
    <form onSubmit={submit} className="space-y-4">
      {create&&<><label className="block font-bold">{t("Your name","మీ పేరు")}<input className={inputClass} value={name} onChange={e=>setName(e.target.value)} maxLength={60} required autoComplete="name"/></label><p className="font-bold">{t("Choose your symbol","మీ గుర్తును ఎంచుకోండి")}</p><div className="grid grid-cols-5 gap-2">{LEARNER_ICONS.map(i=><button type="button" key={i.id} aria-label={t(i.nameEn,i.nameTe)} aria-pressed={icon===i.id} onClick={()=>setIcon(i.id)} className={`rounded-xl p-2 border-2 ${icon===i.id?"border-[#C97B72] bg-[#C97B72]/15":"border-[#233046]/30 bg-white"}`}><LearnerIconSvg iconId={i.id} className="w-8 h-8 mx-auto"/><span className="text-xs">{t(i.nameEn,i.nameTe)}</span></button>)}</div></>}
      <label className="block font-bold">{t("Email address","ఇమెయిల్ చిరునామా")}<input type="email" autoComplete="email" required maxLength={254} className={inputClass} value={email} onChange={e=>setEmail(e.target.value)}/></label>
      <label className="block font-bold">{t("Password","పాస్‌వర్డ్")}<input type={show?"text":"password"} autoComplete={create?"new-password":"current-password"} required minLength={create?12:1} maxLength={128} className={inputClass} value={password} onChange={e=>setPassword(e.target.value)}/></label>
      {create&&<label className="block font-bold">{t("Confirm password","పాస్‌వర్డ్ మళ్ళీ నమోదు చేయండి")}<input type={show?"text":"password"} autoComplete="new-password" minLength={12} maxLength={128} required className={inputClass} value={confirm} onChange={e=>setConfirm(e.target.value)}/></label>}
      <label className="flex gap-2 items-center"><input type="checkbox" checked={show} onChange={e=>setShow(e.target.checked)}/>{t("Show password","పాస్‌వర్డ్ చూపించు")}</label>
      {message&&<p role="status" className="text-sm font-semibold">{message}</p>}
      <button disabled={busy} className="w-full rounded-xl border-2 border-[#233046] bg-[#6E8B63] text-white py-4 font-bold disabled:opacity-50">{busy?t("Opening…","తెరుస్తున్నాము…"):create?t("Start learning","నేర్చుకోవడం ప్రారంభించండి"):t("Open my notebook","నా పుస్తకం తెరవండి")}</button>
      {!create&&<button type="button" disabled={busy} onClick={reset} className="underline">{t("Forgot password?","పాస్‌వర్డ్ మర్చిపోయారా?")}</button>}
    </form><p className="mt-5 text-sm flex gap-2"><ShieldCheck className="shrink-0"/>{t("On shared phones, sign out when finished. Accounts lock after three idle minutes.","కుటుంబ ఫోన్‌లో సాధన తర్వాత లాగౌట్ చేయండి. మూడు నిమిషాల తర్వాత ఖాతా లాక్ అవుతుంది.")}</p><p className="text-center mt-6 font-bold text-xs">POWERED BY MAARA STUDIOS</p>
    </div></div>;
};