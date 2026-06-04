import { useState, useEffect, useRef } from "react";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell, Legend } from "recharts";

// ── Config ────────────────────────────────────────────────────
const VAPI_PUBLIC_KEY  = import.meta.env.VITE_VAPI_PUBLIC_KEY  || "96c017e6-6700-4991-9967-e1f11c940c42";
const SUPPORT_EMAIL    = import.meta.env.VITE_SUPPORT_EMAIL    || "yappcall@gmail.com";
const FACEBOOK_URL     = import.meta.env.VITE_FACEBOOK_URL     || "https://facebook.com/yappcall";
const INSTAGRAM_URL    = import.meta.env.VITE_INSTAGRAM_URL    || "https://instagram.com/yappcall";

// ── Tokens ────────────────────────────────────────────────────
const C = {
  bg:"#05050F", card:"#0A0A1C", cardHi:"#0F0F26", border:"#181830",
  purple:"#8B5CF6", purpleL:"#A78BFA",
  cyan:"#22D3EE", green:"#10B981", amber:"#F59E0B",
  red:"#F43F5E", pink:"#EC4899",
  fbBlue:"#1877F2", igPink:"#E1306C",
  text:"#F1F5FF", soft:"#8892B0", muted:"#252545",
};

// ── Mock fallback data ────────────────────────────────────────
const MOCK_CALLS = [
  {id:"c001",account:"Sarah's Dental",  duration:3.2,from:"+1(555)201-4411",time:"Today 9:42 AM",   sentiment:"positive",summary:"Appointment confirmed Tuesday 2PM.",transcript:"Caller: Need a cleaning...\nAgent: Tuesday 2PM works!"},
  {id:"c002",account:"TechStart Inc",   duration:5.8,from:"+1(555)874-0023",time:"Today 8:15 AM",   sentiment:"positive",summary:"Enterprise pricing inquiry. Collected contact info.",transcript:"Caller: Need agents for team...\nAgent: Let me get your details..."},
  {id:"c003",account:"Mike's Plumbing", duration:1.4,from:"+1(555)334-9901",time:"Yesterday 4:30 PM",sentiment:"neutral", summary:"Emergency pipe burst. Dispatched on-call.",transcript:"Caller: Pipe burst!\nAgent: Dispatching now..."},
  {id:"c004",account:"Sunset Realty",   duration:7.3,from:"+1(555)998-3344",time:"Yesterday 10 AM",  sentiment:"negative",summary:"Complaint about missed callback. Escalated.",transcript:"Caller: Been waiting 3 days...\nAgent: I sincerely apologize..."},
];
const MOCK_ACCOUNTS = [
  {id:"a1",name:"Sarah's Dental",  plan:"Pro",      minutesAlloc:300,  minutesUsed:187,mrr:49, joined:"2026-05-01",status:"active", calls:42},
  {id:"a2",name:"Mike's Plumbing", plan:"Starter",  minutesAlloc:100,  minutesUsed:98, mrr:19, joined:"2026-05-10",status:"warning",calls:21},
  {id:"a3",name:"TechStart Inc",   plan:"Business", minutesAlloc:1000, minutesUsed:312,mrr:99, joined:"2026-05-20",status:"active", calls:88},
  {id:"a4",name:"Bella's Salon",   plan:"Starter",  minutesAlloc:100,  minutesUsed:100,mrr:19, joined:"2026-05-18",status:"limit",  calls:19},
  {id:"a5",name:"Sunset Realty",   plan:"Business", minutesAlloc:1000, minutesUsed:567,mrr:99, joined:"2026-04-15",status:"active", calls:130},
];
const REVENUE_TREND = [
  {month:"Jan",revenue:420, cost:180,profit:240},
  {month:"Feb",revenue:680, cost:210,profit:470},
  {month:"Mar",revenue:920, cost:290,profit:630},
  {month:"Apr",revenue:1240,cost:380,profit:860},
  {month:"May",revenue:1680,cost:490,profit:1190},
  {month:"Jun",revenue:2100,cost:580,profit:1520},
];
const CONTENT_PLAN = [
  {day:"Monday",   dayNum:1,label:"FAQ",    emoji:"❓",color:C.cyan},
  {day:"Tuesday",  dayNum:2,label:"How-To", emoji:"📖",color:C.purple},
  {day:"Wednesday",dayNum:3,label:"Promo",  emoji:"🎁",color:C.amber},
  {day:"Thursday", dayNum:4,label:"Update", emoji:"🚀",color:C.green},
  {day:"Friday",   dayNum:5,label:"AI Tips",emoji:"🧠",color:C.pink},
];

// ── Helpers ───────────────────────────────────────────────────
const fmt    = n => n?.toLocaleString() ?? "0";
const fmtUSD = n => `$${(n||0).toLocaleString()}`;
const si     = s => s==="positive"?"😊":s==="negative"?"😟":"😐";
const uc     = p => p>=100?C.red:p>=80?C.amber:C.green;
function nextPost(){
  const now=new Date(),t=new Date();t.setHours(10,30,0,0);
  if(now>=t||[0,6].includes(now.getDay())){do{t.setDate(t.getDate()+1);}while([0,6].includes(t.getDay()));t.setHours(10,30,0,0);}
  return t;
}
function useCountdown(target){
  const [left,setLeft]=useState("");
  useEffect(()=>{
    const tick=()=>{const d=target-Date.now();if(d<=0){setLeft("Posting now…");return;}setLeft(`${Math.floor(d/3600000)}h ${Math.floor((d%3600000)/60000)}m ${Math.floor((d%60000)/1000)}s`);};
    tick();const id=setInterval(tick,1000);return()=>clearInterval(id);
  },[target]);
  return left;
}

// ── Atoms ─────────────────────────────────────────────────────
function Badge({label,color}){return <span style={{fontSize:10,fontWeight:700,padding:"2px 8px",borderRadius:99,background:color+"22",color,border:`1px solid ${color}44`,letterSpacing:"0.06em",textTransform:"uppercase",whiteSpace:"nowrap"}}>{label}</span>;}
function Stat({icon,label,value,sub,color,delay=0}){
  return(<div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:"16px 18px",animation:`up 0.4s ease ${delay}s both`,position:"relative",overflow:"hidden"}}>
    <div style={{position:"absolute",top:0,right:0,width:70,height:70,background:`radial-gradient(circle at 100% 0%,${color}18,transparent 70%)`,pointerEvents:"none"}}/>
    <div style={{fontSize:20,marginBottom:5}}>{icon}</div>
    <div style={{fontSize:22,fontWeight:800,color,letterSpacing:"-0.03em"}}>{value}</div>
    <div style={{fontSize:12,fontWeight:600,color:C.text,marginTop:2}}>{label}</div>
    {sub&&<div style={{fontSize:11,color:C.soft,marginTop:2}}>{sub}</div>}
  </div>);
}
function UBar({used,total,color}){
  const p=Math.min(100,(used/total)*100);
  return(<div><div style={{display:"flex",justifyContent:"space-between",fontSize:10,color:C.soft,marginBottom:3}}><span>{used}/{total} min</span><span>{Math.round(p)}%</span></div><div style={{height:4,background:C.muted+"44",borderRadius:99,overflow:"hidden"}}><div style={{height:"100%",width:`${p}%`,background:color,borderRadius:99,transition:"width 0.6s"}}/></div></div>);
}
const CT=({active,payload,label})=>{
  if(!active||!payload?.length)return null;
  return(<div style={{background:C.cardHi,border:`1px solid ${C.border}`,borderRadius:9,padding:"9px 13px",fontSize:12}}><div style={{fontWeight:700,color:C.text,marginBottom:4}}>{label}</div>{payload.map((p,i)=><div key={i} style={{color:p.color}}>{p.name}: <strong>{p.value}</strong></div>)}</div>);
};

// ── IG SVG Preview ────────────────────────────────────────────
function IGPrev({data,size=200}){
  if(!data)return null;
  const sc={"dark-purple":{bg1:"#0D0520",bg2:"#2D1060",acc:C.purple,txt:"#F1F5FF",sub:"#C4B5FD"},"dark-cyan":{bg1:"#020F18",bg2:"#0A3040",acc:C.cyan,txt:"#F1F5FF",sub:"#A5F3FC"},"dark-gradient":{bg1:"#0D0520",bg2:"#0A1628",acc:C.pink,txt:"#F1F5FF",sub:"#FBCFE8"}}[data.colorScheme]||{bg1:"#0D0520",bg2:"#2D1060",acc:C.purple,txt:"#F1F5FF",sub:"#C4B5FD"};
  const u=`s${size}`;
  return(<svg width={size} height={size} viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg" style={{borderRadius:10,display:"block",flexShrink:0}}>
    <defs><linearGradient id={`bg${u}`} x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor={sc.bg1}/><stop offset="100%" stopColor={sc.bg2}/></linearGradient><linearGradient id={`al${u}`} x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stopColor={sc.acc} stopOpacity="0"/><stop offset="50%" stopColor={sc.acc}/><stop offset="100%" stopColor={sc.acc} stopOpacity="0"/></linearGradient></defs>
    <rect width="400" height="400" fill={`url(#bg${u})`}/><circle cx="350" cy="60" r="90" fill={sc.acc} fillOpacity="0.08"/><circle cx="50" cy="350" r="65" fill={sc.acc} fillOpacity="0.06"/>
    <rect x="30" y="26" width="34" height="34" rx="8" fill={sc.acc} fillOpacity="0.9"/><text x="47" y="49" textAnchor="middle" fontSize="17" fill="white">✨</text><text x="74" y="40" fontSize="12" fontWeight="700" fill={sc.txt} fontFamily="system-ui">yapp</text><text x="74" y="54" fontSize="12" fontWeight="700" fill={sc.acc} fontFamily="system-ui">call</text>
    <rect x="30" y="76" width="340" height="1" fill={`url(#al${u})`}/>
    <text x="200" y="158" textAnchor="middle" fontSize="30" fontWeight="800" fill={sc.txt} fontFamily="system-ui">{(data.headline||"").slice(0,22)}</text>
    <text x="200" y="192" textAnchor="middle" fontSize="14" fill={sc.sub} fontFamily="system-ui">{(data.subtext||"").slice(0,44)}</text>
    <rect x="115" y="212" width="170" height="32" rx="16" fill={sc.acc} fillOpacity="0.15" stroke={sc.acc} strokeWidth="1" strokeOpacity="0.5"/><text x="200" y="233" textAnchor="middle" fontSize="13" fontWeight="700" fill={sc.acc} fontFamily="system-ui">{(data.stat||"").slice(0,30)}</text>
    <rect x="30" y="298" width="340" height="1" fill={`url(#al${u})`}/>
    <rect x="128" y="312" width="144" height="32" rx="7" fill={sc.acc}/><text x="200" y="333" textAnchor="middle" fontSize="12" fontWeight="700" fill="white" fontFamily="system-ui">{(data.cta||"").slice(0,24)}</text>
    <text x="200" y="376" textAnchor="middle" fontSize="10" fill={sc.sub} fillOpacity="0.6" fontFamily="system-ui">yappcall.com</text>
  </svg>);
}

// ── Vapi Call Widget ──────────────────────────────────────────
function VapiWidget(){
  const [st,setSt]=useState("idle");
  const [sec,setSec]=useState(0);
  const [muted,setMuted]=useState(false);
  const [err,setErr]=useState(null);
  const [ready,setReady]=useState(!!window.Vapi);
  const vr=useRef(null),tr=useRef(null);
  const bars=useRef(Array.from({length:16},()=>Math.random()*22+6));
  useEffect(()=>{if(window.Vapi){setReady(true);return;}const s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/@vapi-ai/web@latest/dist/vapi.js";s.async=true;s.onload=()=>setReady(true);s.onerror=()=>setErr("SDK failed");document.head.appendChild(s);},[]);
  useEffect(()=>{if(st==="live")tr.current=setInterval(()=>setSec(s=>s+1),1000);else{clearInterval(tr.current);if(st==="idle")setSec(0);}return()=>clearInterval(tr.current);},[st]);
  async function start(){if(!ready)return;setErr(null);setSt("connecting");try{const v=new window.Vapi(VAPI_PUBLIC_KEY);vr.current=v;v.on("call-start",()=>setSt("live"));v.on("call-end",()=>{setSt("ended");vr.current=null;});v.on("error",e=>{setErr(e?.message||"Error");setSt("idle");});await v.start({transcriber:{provider:"deepgram",model:"nova-2",language:"en-US"},voice:{provider:"playht",voiceId:"jennifer"},model:{provider:"openai",model:"gpt-4o",messages:[{role:"system",content:`You are YappCall's AI customer support agent. Help businesses with questions about YappCall. Support email: ${SUPPORT_EMAIL}. Visit yappcall.com. Be friendly and concise.`}]}});}catch(e){setErr(e?.message||"Failed");setSt("idle");}}
  const mm=String(Math.floor(sec/60)).padStart(2,"0"),ss=String(sec%60).padStart(2,"0");
  return(<div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:20,display:"flex",flexDirection:"column",alignItems:"center",gap:12}}>
    <div style={{fontSize:11,fontWeight:700,color:C.soft,textTransform:"uppercase",letterSpacing:"0.1em",alignSelf:"flex-start"}}>🎙️ Live Agent Test</div>
    {err&&<div style={{background:`${C.red}11`,border:`1px solid ${C.red}44`,borderRadius:8,padding:"7px 12px",fontSize:11,color:C.red,width:"100%",textAlign:"center"}}>⚠️ {err}</div>}
    <div style={{position:"relative",width:68,height:68}}>
      <div style={{position:"absolute",inset:0,borderRadius:"50%",background:`linear-gradient(135deg,${C.purple},${C.cyan})`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:28,animation:st==="connecting"?"pulse 1s infinite":undefined}}>🤖</div>
      {st==="live"&&<><div style={{position:"absolute",inset:-5,borderRadius:"50%",border:`2px solid ${C.cyan}`,animation:"ripple 1.5s ease-out infinite"}}/><div style={{position:"absolute",inset:-12,borderRadius:"50%",border:`1px solid ${C.purple}44`,animation:"ripple 1.5s ease-out 0.6s infinite"}}/></>}
    </div>
    {st==="idle"&&<><div style={{fontSize:12,color:C.soft,textAlign:"center"}}>Talk to your YappCall<br/>AI consultant live</div><button onClick={start} disabled={!ready} style={{background:ready?`linear-gradient(135deg,${C.purple},${C.cyan})`:C.muted,border:"none",borderRadius:9,padding:"9px 24px",color:"#fff",fontSize:12,fontWeight:700,cursor:ready?"pointer":"not-allowed"}}>{ready?"📞 Start Call":"⏳ Loading…"}</button><div style={{fontSize:10,color:C.muted}}>Support: {SUPPORT_EMAIL}</div></>}
    {st==="connecting"&&<div style={{color:C.amber,fontWeight:700,animation:"pulse 1s infinite"}}>Connecting…</div>}
    {st==="live"&&<><div style={{color:C.green,fontWeight:700}}>🟢 Live · {mm}:{ss}</div><div style={{display:"flex",gap:3,alignItems:"center",height:30}}>{bars.current.map((h,i)=><div key={i} style={{width:3,background:C.cyan,borderRadius:99,animation:`wave 0.8s ease ${(i*0.07)%0.55}s infinite alternate`,height:h}}/>)}</div><div style={{display:"flex",gap:8}}><button onClick={()=>{if(!vr.current)return;vr.current.setMuted(!muted);setMuted(m=>!m);}} style={{background:muted?`${C.amber}22`:`${C.purple}22`,border:`1px solid ${muted?C.amber:C.purple}66`,borderRadius:9,padding:"7px 14px",color:muted?C.amber:C.purpleL,fontSize:12,fontWeight:700,cursor:"pointer"}}>{muted?"🔇 Unmute":"🎙️ Mute"}</button><button onClick={()=>{vr.current?.stop();setSt("ended");}} style={{background:`${C.red}22`,border:`1px solid ${C.red}55`,borderRadius:9,padding:"7px 14px",color:C.red,fontSize:12,fontWeight:700,cursor:"pointer"}}>⬛ End</button></div></>}
    {st==="ended"&&<><div style={{color:C.green,fontWeight:700}}>✅ {mm}:{ss}</div><button onClick={()=>{setSt("idle");setSec(0);setMuted(false);}} style={{background:`${C.purple}22`,border:`1px solid ${C.purple}55`,borderRadius:9,padding:"7px 18px",color:C.purpleL,fontSize:12,fontWeight:700,cursor:"pointer"}}>↩ New Call</button></>}
  </div>);
}

// ── Contact Info Bar ──────────────────────────────────────────
function ContactBar({phoneNumber}){
  return(
    <div style={{background:`linear-gradient(135deg,${C.purple}22,${C.cyan}11)`,border:`1px solid ${C.purple}44`,borderRadius:12,padding:"12px 20px",display:"flex",gap:24,alignItems:"center",flexWrap:"wrap",marginBottom:20}}>
      <div style={{fontSize:11,fontWeight:700,color:C.purpleL,textTransform:"uppercase",letterSpacing:"0.1em"}}>📋 YappCall Contact Info</div>
      {[
        {icon:"📞",label:"Support Line",value:phoneNumber||"Loading…",color:C.green,  href:phoneNumber?`tel:${phoneNumber}`:null},
        {icon:"📧",label:"Email",        value:SUPPORT_EMAIL,           color:C.cyan,   href:`mailto:${SUPPORT_EMAIL}`},
        {icon:"📘",label:"Facebook",     value:"yappcall",              color:C.fbBlue, href:FACEBOOK_URL},
        {icon:"📸",label:"Instagram",    value:"@yappcall",             color:C.igPink, href:INSTAGRAM_URL},
        {icon:"🌐",label:"Website",      value:"yappcall.com",          color:C.purple, href:"https://yappcall.com"},
      ].map(item=>(
        <div key={item.label} style={{display:"flex",alignItems:"center",gap:7}}>
          <span style={{fontSize:14}}>{item.icon}</span>
          <div>
            <div style={{fontSize:9,color:C.muted,textTransform:"uppercase",letterSpacing:"0.08em"}}>{item.label}</div>
            {item.href
              ? <a href={item.href} target="_blank" rel="noreferrer" style={{fontSize:12,fontWeight:700,color:item.color,textDecoration:"none"}}>{item.value}</a>
              : <div style={{fontSize:12,fontWeight:700,color:item.color}}>{item.value}</div>
            }
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────
export default function App(){
  const [page,setPage]         = useState("overview");
  const [costPerMin,setCost]   = useState(0.05);
  const [pricePerMin,setPrice] = useState(0.18);
  const [calls,setCalls]       = useState(MOCK_CALLS);
  const [phoneNumbers,setPhoneNumbers] = useState([]);
  const [assistants,setAssistants]     = useState([]);
  const [usingLive,setUsingLive]       = useState(false);
  const [syncing,setSyncing]           = useState(false);
  const [lastSync,setLastSync]         = useState(null);
  const [backendOk,setBackendOk]       = useState(null);
  const [selectedCall,setSelectedCall] = useState(null);
  const [schedule,setSchedule]         = useState([]);
  const [generating,setGenerating]     = useState(null);
  const [posting,setPosting]           = useState(null);
  const [postStatus,setPostStatus]     = useState({});
  const [socialTab,setSocialTab]       = useState("calendar");
  const [composioKey,setComposioKey]   = useState("");
  const postTarget = useRef(nextPost()).current;
  const countdown  = useCountdown(postTarget);

  // Derived
  const primaryPhone = phoneNumbers?.[0]?.number || null;
  const totalMRR  = MOCK_ACCOUNTS.reduce((s,a)=>s+a.mrr,0);
  const totalMin  = MOCK_ACCOUNTS.reduce((s,a)=>s+a.minutesUsed,0);
  const totalCost = +(totalMin*costPerMin).toFixed(2);
  const netMargin = Math.round(((totalMRR-totalCost)/totalMRR)*100);
  const approved  = schedule.filter(p=>p.approved).length;

  // Backend health
  useEffect(()=>{
    fetch("/api/health").then(r=>r.json()).then(d=>setBackendOk(d)).catch(()=>setBackendOk(null));
  },[]);

  // Sync Vapi
  async function sync(){
    setSyncing(true);
    try{
      const [cr,pr,ar]=await Promise.all([
        fetch("/api/vapi/calls").then(r=>r.json()),
        fetch("/api/vapi/phone-numbers").then(r=>r.json()),
        fetch("/api/vapi/assistants").then(r=>r.json()),
      ]);
      if(Array.isArray(pr)&&pr.length) setPhoneNumbers(pr);
      if(Array.isArray(ar)) setAssistants(ar);
      if(Array.isArray(cr)&&cr.length){
        setCalls(cr.map(c=>({
          id:c.id, account:c.assistantId||"YappCall Agent",
          duration:c.endedAt&&c.startedAt?Math.round((new Date(c.endedAt)-new Date(c.startedAt))/60000*10)/10:0,
          from:c.customer?.number||"Unknown", time:c.startedAt?new Date(c.startedAt).toLocaleString():"—",
          sentiment:c.analysis?.successEvaluation==="true"?"positive":c.analysis?.successEvaluation==="false"?"negative":"neutral",
          summary:c.analysis?.summary||"Call completed.", transcript:c.transcript||"—", cost:c.cost,
        })));
        setUsingLive(true); setLastSync(new Date());
      }
    }catch(e){console.warn("Sync failed",e);}
    setSyncing(false);
  }
  useEffect(()=>{ sync(); },[]);

  // Generate posts
  async function generateDay(day){
    const plan=CONTENT_PLAN.find(p=>p.day===day);
    setGenerating(day); setSchedule(s=>s.filter(p=>p.day!==day));
    try{
      const r=await fetch("/api/social/generate",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({day:plan.dayNum})});
      const data=await r.json();
      setSchedule(s=>[...s,
        {id:`${day}-fb-${Date.now()}`,day,platform:"facebook", contentType:plan.label,fbText:data.fbText,    approved:false},
        {id:`${day}-ig-${Date.now()}`,day,platform:"instagram",contentType:plan.label,igCaption:`${data.igData?.caption||""}\n\n${data.igData?.hashtags||""}`,igImageData:data.igData,approved:false},
      ]);
    }catch(e){console.error(e);}
    setGenerating(null);
  }
  async function generateWeek(){ for(const p of CONTENT_PLAN) await generateDay(p.day); }

  // Post via Composio (through backend)
  async function postNow(day,platform,post){
    const key=`${day}-${platform}`;
    setPosting(key);
    try{
      const r=await fetch("/api/social/post-now",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
        day: CONTENT_PLAN.find(p=>p.day===day)?.dayNum,
        platform,
        fbText:post?.fbText,
        igCaption:post?.igCaption,
        igImageData:post?.igImageData,
      })});
      const d=await r.json();
      setPostStatus(s=>({...s,[key]:d.success?"posted":"error"}));
      if(d.success) setSchedule(s=>s.map(p=>p.id===post.id?{...p,approved:true}:p));
    }catch{ setPostStatus(s=>({...s,[key]:"error"})); }
    setPosting(null);
  }

  const NAV=[
    {id:"overview",icon:"⚡",label:"Overview"},
    {id:"calls",   icon:"📞",label:"Calls"},
    {id:"accounts",icon:"👥",label:"Accounts"},
    {id:"revenue", icon:"💰",label:"Revenue"},
    {id:"social",  icon:"📱",label:"Auto-Poster"},
    {id:"agent",   icon:"🤖",label:"Vapi Agent"},
    {id:"settings",icon:"⚙️",label:"Settings"},
  ];

  return(
    <div style={{fontFamily:"'DM Sans','Segoe UI',sans-serif",background:C.bg,minHeight:"100vh",color:C.text,display:"flex",height:"100vh",overflow:"hidden"}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap');
        *{box-sizing:border-box;margin:0;padding:0}
        ::-webkit-scrollbar{width:3px}::-webkit-scrollbar-thumb{background:#181830;border-radius:4px}
        @keyframes up{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
        @keyframes fade{from{opacity:0}to{opacity:1}}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:0.3}}
        @keyframes ripple{0%{transform:scale(1);opacity:.8}100%{transform:scale(1.7);opacity:0}}
        @keyframes wave{from{transform:scaleY(0.3)}to{transform:scaleY(1)}}
        .nav:hover{background:#12122A !important;color:#F1F5FF !important}
        .row:hover{background:#0F0F26 !important}
        button,input,textarea{font-family:inherit}
        textarea:focus,input:focus{outline:none}
        a{text-decoration:none}
      `}</style>

      {/* Sidebar */}
      <aside style={{width:196,background:C.card,borderRight:`1px solid ${C.border}`,display:"flex",flexDirection:"column",padding:"18px 10px",flexShrink:0}}>
        <div style={{display:"flex",alignItems:"center",gap:9,marginBottom:24,paddingLeft:6}}>
          <div style={{width:30,height:30,borderRadius:8,background:`linear-gradient(135deg,${C.purple},${C.cyan})`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14}}>✨</div>
          <div><div style={{fontWeight:800,fontSize:14,letterSpacing:"-0.02em"}}>yapp<span style={{color:C.cyan}}>call</span></div><div style={{fontSize:9,color:C.muted,letterSpacing:"0.08em",textTransform:"uppercase"}}>HQ</div></div>
        </div>
        <nav style={{flex:1,display:"flex",flexDirection:"column",gap:2}}>
          {NAV.map(n=>(
            <button key={n.id} onClick={()=>setPage(n.id)} className="nav" style={{background:page===n.id?`${C.purple}22`:"transparent",border:`1px solid ${page===n.id?C.purple+"55":"transparent"}`,borderRadius:9,padding:"9px 12px",color:page===n.id?C.purpleL:C.soft,fontSize:13,fontWeight:page===n.id?700:500,textAlign:"left",display:"flex",alignItems:"center",gap:9,cursor:"pointer",transition:"all 0.15s"}}>
              <span style={{fontSize:15}}>{n.icon}</span>{n.label}
              {n.id==="social"&&approved>0&&<span style={{marginLeft:"auto",background:C.green,borderRadius:99,fontSize:9,fontWeight:800,color:"#000",padding:"1px 6px"}}>{approved}</span>}
            </button>
          ))}
        </nav>
        {/* Status */}
        <div style={{background:C.cardHi,border:`1px solid ${C.border}`,borderRadius:10,padding:"10px 12px"}}>
          {primaryPhone&&<div style={{fontSize:11,fontWeight:700,color:C.green,marginBottom:4}}>📞 {primaryPhone}</div>}
          <div style={{display:"flex",alignItems:"center",gap:5,marginBottom:3}}>
            <div style={{width:6,height:6,borderRadius:"50%",background:backendOk?C.green:C.red,animation:"pulse 2s infinite"}}/>
            <span style={{fontSize:10,fontWeight:700,color:backendOk?C.green:C.red}}>{backendOk?"Backend ✅":"Backend offline"}</span>
          </div>
          {backendOk&&<div style={{fontSize:9,color:C.soft}}>Composio: {backendOk.composio?"✅":"❌"} · AI: {backendOk.anthropic?"✅":"❌"}</div>}
          <div style={{display:"flex",alignItems:"center",gap:5,marginTop:4}}>
            <div style={{width:6,height:6,borderRadius:"50%",background:usingLive?C.green:C.amber,animation:"pulse 2s infinite"}}/>
            <span style={{fontSize:10,fontWeight:700,color:usingLive?C.green:C.amber}}>{usingLive?"Vapi Live":"Mock"}</span>
          </div>
          <button onClick={sync} disabled={syncing} style={{marginTop:6,width:"100%",background:"transparent",border:`1px solid ${C.border}`,borderRadius:6,padding:"4px 0",color:C.muted,fontSize:10,fontWeight:600,cursor:"pointer"}}>
            {syncing?"⏳ Syncing…":"↻ Sync Now"}
          </button>
        </div>
      </aside>

      {/* Main */}
      <main style={{flex:1,overflowY:"auto",padding:"22px 26px"}}>

        {/* ── OVERVIEW ── */}
        {page==="overview"&&(
          <div style={{animation:"fade 0.2s ease"}}>
            <ContactBar phoneNumber={primaryPhone}/>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:18}}>
              <div><h1 style={{fontWeight:800,fontSize:22,letterSpacing:"-0.02em"}}>Good morning ☀️</h1><p style={{fontSize:13,color:C.soft,marginTop:3}}>{usingLive?"🟢 Live Vapi data":"🟡 Mock — backend connecting"} · Composio: {backendOk?.composio?"✅":"❌ add key in Settings"}</p></div>
              <div style={{background:`${C.amber}12`,border:`1px solid ${C.amber}33`,borderRadius:10,padding:"8px 14px",textAlign:"center"}}><div style={{fontSize:9,color:C.amber,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.08em",marginBottom:1}}>Next Auto-Post</div><div style={{fontSize:14,fontWeight:800,color:C.amber}}>{countdown}</div></div>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12,marginBottom:18}}>
              <Stat icon="📞" label="Support Line" value={primaryPhone||"Loading…"} sub="Vapi auto-generated"   color={C.green}  delay={0}/>
              <Stat icon="💰" label="Monthly Revenue" value={fmtUSD(totalMRR)} sub={`${netMargin}% margin`} color={C.cyan}   delay={0.05}/>
              <Stat icon="📞" label="Total Calls"  value={fmt(calls.length)} sub={usingLive?"Live":"Mock"}   color={C.purple} delay={0.1}/>
              <Stat icon="📱" label="Posts Approved" value={approved} sub={`${schedule.length-approved} drafts`} color={C.pink} delay={0.15}/>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14,marginBottom:14}}>
              <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:16}}>
                <div style={{fontSize:11,fontWeight:700,color:C.soft,marginBottom:12,textTransform:"uppercase",letterSpacing:"0.08em"}}>Revenue vs Cost</div>
                <ResponsiveContainer width="100%" height={170}><LineChart data={REVENUE_TREND}><CartesianGrid stroke={C.border} strokeDasharray="3 3"/><XAxis dataKey="month" tick={{fill:C.soft,fontSize:10}} axisLine={false} tickLine={false}/><YAxis tick={{fill:C.soft,fontSize:10}} axisLine={false} tickLine={false}/><Tooltip content={<CT/>}/><Line type="monotone" dataKey="revenue" stroke={C.green} strokeWidth={2} dot={false} name="Revenue"/><Line type="monotone" dataKey="cost" stroke={C.red} strokeWidth={2} dot={false} name="Cost"/><Line type="monotone" dataKey="profit" stroke={C.purple} strokeWidth={2} dot={false} name="Profit"/></LineChart></ResponsiveContainer>
              </div>
              <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:16}}>
                <div style={{fontSize:11,fontWeight:700,color:C.soft,marginBottom:10,textTransform:"uppercase",letterSpacing:"0.08em"}}>Recent Calls</div>
                {calls.slice(0,5).map(c=>(
                  <div key={c.id} onClick={()=>{setSelectedCall(c);setPage("calls");}} className="row" style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"8px 10px",borderRadius:9,cursor:"pointer",transition:"all 0.12s",marginBottom:3}}>
                    <div style={{display:"flex",alignItems:"center",gap:8}}><span style={{fontSize:16}}>{si(c.sentiment)}</span><div><div style={{fontSize:12,fontWeight:600,color:C.text}}>{c.account}</div><div style={{fontSize:10,color:C.soft}}>{c.time}</div></div></div>
                    <div style={{textAlign:"right"}}><div style={{fontSize:12,fontWeight:700,color:C.cyan}}>{c.duration}m</div><Badge label={c.sentiment} color={c.sentiment==="positive"?C.green:c.sentiment==="negative"?C.red:C.amber}/></div>
                  </div>
                ))}
              </div>
            </div>
            {/* Social strip */}
            <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:16}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}><div style={{fontSize:11,fontWeight:700,color:C.soft,textTransform:"uppercase",letterSpacing:"0.08em"}}>📱 This Week's Content</div><button onClick={()=>setPage("social")} style={{background:`${C.purple}22`,border:`1px solid ${C.purple}44`,borderRadius:8,padding:"5px 12px",color:C.purpleL,fontSize:11,fontWeight:700,cursor:"pointer"}}>Open Auto-Poster →</button></div>
              <div style={{display:"flex",gap:8}}>
                {CONTENT_PLAN.map(p=>{const fb=schedule.find(s=>s.day===p.day&&s.platform==="facebook");const ig=schedule.find(s=>s.day===p.day&&s.platform==="instagram");return(<div key={p.day} onClick={()=>setPage("social")} style={{flex:1,background:C.cardHi,border:`1px solid ${fb&&ig?C.green+"44":C.border}`,borderRadius:10,padding:"10px 8px",cursor:"pointer",textAlign:"center",transition:"all 0.15s"}}><div style={{fontSize:18,marginBottom:4}}>{p.emoji}</div><div style={{fontSize:11,fontWeight:700,color:p.color}}>{p.day.slice(0,3)}</div><div style={{fontSize:9,color:C.soft,marginTop:2}}>{p.label}</div><div style={{display:"flex",justifyContent:"center",gap:4,marginTop:5}}><div style={{width:6,height:6,borderRadius:"50%",background:fb?(postStatus[`${p.day}-facebook`]==="posted"?C.green:fb.approved?C.green:C.amber):C.muted}}/><div style={{width:6,height:6,borderRadius:"50%",background:ig?(postStatus[`${p.day}-instagram`]==="posted"?C.green:ig.approved?C.green:C.amber):C.muted}}/></div></div>);})}
              </div>
            </div>
          </div>
        )}

        {/* ── CALLS ── */}
        {page==="calls"&&(
          <div style={{animation:"fade 0.2s ease",display:"grid",gridTemplateColumns:selectedCall?"1fr 340px":"1fr",gap:16}}>
            <div>
              <ContactBar phoneNumber={primaryPhone}/>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
                <div><h1 style={{fontWeight:800,fontSize:22,letterSpacing:"-0.02em"}}>Call Log</h1><p style={{fontSize:13,color:C.soft,marginTop:2}}>{calls.length} calls · {usingLive?"🟢 Live":"Mock"} · {lastSync?`Synced ${lastSync.toLocaleTimeString([]
                ,{hour:"2-digit",minute:"2-digit"})}`:"Not synced"}</p></div>
                <button onClick={sync} disabled={syncing} style={{background:`${C.cyan}22`,border:`1px solid ${C.cyan}44`,borderRadius:9,padding:"7px 16px",color:C.cyan,fontSize:12,fontWeight:700,cursor:"pointer"}}>{syncing?"⏳":"↻"} Refresh</button>
              </div>
              <div style={{display:"flex",flexDirection:"column",gap:8}}>
                {calls.map((c,i)=>(
                  <div key={c.id} onClick={()=>setSelectedCall(selectedCall?.id===c.id?null:c)} className="row" style={{background:selectedCall?.id===c.id?`${C.purple}18`:C.card,border:`1px solid ${selectedCall?.id===c.id?C.purple+"66":C.border}`,borderRadius:12,padding:"13px 16px",cursor:"pointer",transition:"all 0.15s",display:"flex",justifyContent:"space-between",alignItems:"center",animation:`up 0.3s ease ${i*0.03}s both`}}>
                    <div style={{display:"flex",alignItems:"center",gap:12}}><span style={{fontSize:24}}>{si(c.sentiment)}</span><div><div style={{display:"flex",alignItems:"center",gap:8,marginBottom:3}}><span style={{fontWeight:700,fontSize:14}}>{c.account}</span><Badge label={c.sentiment} color={c.sentiment==="positive"?C.green:c.sentiment==="negative"?C.red:C.amber}/></div><div style={{fontSize:11,color:C.soft}}>{c.from} · {c.time}</div><div style={{fontSize:12,color:C.soft,marginTop:2}}>{c.summary?.slice(0,80)}</div></div></div>
                    <div style={{textAlign:"right",flexShrink:0}}><div style={{fontSize:18,fontWeight:800,color:C.cyan}}>{c.duration}m</div><div style={{fontSize:10,color:C.muted}}>${(c.duration*costPerMin).toFixed(2)}</div></div>
                  </div>
                ))}
              </div>
            </div>
            {selectedCall&&(
              <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:18,position:"sticky",top:0,maxHeight:"calc(100vh - 44px)",overflowY:"auto",animation:"fade 0.2s ease"}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:12}}><div style={{fontWeight:800,fontSize:15}}>Transcript</div><button onClick={()=>setSelectedCall(null)} style={{background:"transparent",border:"none",color:C.soft,fontSize:18,cursor:"pointer"}}>✕</button></div>
                <div style={{fontWeight:700,marginBottom:2}}>{selectedCall.account}</div>
                <div style={{fontSize:11,color:C.soft,marginBottom:12}}>{selectedCall.from} · {selectedCall.time} · {selectedCall.duration}m</div>
                <div style={{background:C.cardHi,border:`1px solid ${C.border}`,borderRadius:9,padding:"10px 13px",marginBottom:10}}><div style={{fontSize:10,fontWeight:700,color:C.amber,marginBottom:5,textTransform:"uppercase",letterSpacing:"0.08em"}}>AI Summary</div><p style={{fontSize:12,color:C.soft,lineHeight:1.7}}>{selectedCall.summary}</p></div>
                <div style={{background:C.cardHi,border:`1px solid ${C.border}`,borderRadius:9,padding:"10px 13px",marginBottom:10}}><div style={{fontSize:10,fontWeight:700,color:C.cyan,marginBottom:6,textTransform:"uppercase",letterSpacing:"0.08em"}}>Transcript</div><pre style={{fontSize:11,color:C.soft,lineHeight:1.8,whiteSpace:"pre-wrap",fontFamily:"inherit"}}>{selectedCall.transcript}</pre></div>
                <a href={`mailto:${SUPPORT_EMAIL}?subject=Follow-up: Call from ${selectedCall.from}`} style={{display:"block",width:"100%",background:`${C.green}22`,border:`1px solid ${C.green}44`,borderRadius:9,padding:"9px",color:C.green,fontSize:12,fontWeight:700,textAlign:"center"}}>📧 Email Follow-Up</a>
              </div>
            )}
          </div>
        )}

        {/* ── ACCOUNTS ── */}
        {page==="accounts"&&(
          <div style={{animation:"fade 0.2s ease"}}>
            <ContactBar phoneNumber={primaryPhone}/>
            <h1 style={{fontWeight:800,fontSize:22,letterSpacing:"-0.02em",marginBottom:4}}>Accounts</h1>
            <p style={{fontSize:13,color:C.soft,marginBottom:18}}>{MOCK_ACCOUNTS.length} accounts · connect YappCall backend to load live data</p>
            <div style={{display:"flex",flexDirection:"column",gap:8}}>
              {MOCK_ACCOUNTS.map((acc,i)=>{const p=(acc.minutesUsed/acc.minutesAlloc)*100;const cost=+(acc.minutesUsed*costPerMin).toFixed(2);const margin=Math.round(((acc.mrr-cost)/acc.mrr)*100);return(<div key={acc.id} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:"13px 16px",display:"grid",gridTemplateColumns:"1fr 160px 150px 100px",gap:14,alignItems:"center",animation:`up 0.3s ease ${i*0.04}s both`}}><div><div style={{display:"flex",alignItems:"center",gap:7,marginBottom:3}}><span style={{fontWeight:700,fontSize:14}}>{acc.name}</span><Badge label={acc.plan} color={acc.plan==="Business"?C.green:acc.plan==="Pro"?C.purple:C.cyan}/>{acc.status==="limit"&&<Badge label="At Limit" color={C.red}/>}{acc.status==="warning"&&<Badge label="Near Limit" color={C.amber}/>}</div><div style={{fontSize:11,color:C.soft}}>Joined {acc.joined} · {acc.calls} calls</div></div><UBar used={acc.minutesUsed} total={acc.minutesAlloc} color={uc(p)}/><div><div style={{fontSize:11,color:C.soft,marginBottom:2}}>Cost vs MRR</div><div style={{fontSize:12}}><span style={{color:C.red}}>-${cost}</span><span style={{color:C.muted,margin:"0 4px"}}>vs</span><span style={{color:C.green}}>${acc.mrr}</span></div></div><div style={{textAlign:"center"}}><div style={{fontSize:10,color:C.soft,marginBottom:1}}>Margin</div><div style={{fontSize:16,fontWeight:800,color:margin>60?C.green:margin>30?C.amber:C.red}}>{margin}%</div></div></div>);})}
            </div>
          </div>
        )}

        {/* ── REVENUE ── */}
        {page==="revenue"&&(
          <div style={{animation:"fade 0.2s ease"}}>
            <h1 style={{fontWeight:800,fontSize:22,letterSpacing:"-0.02em",marginBottom:4}}>Revenue Intelligence</h1>
            <div style={{background:C.card,border:`1px solid ${C.amber}44`,borderRadius:14,padding:14,marginBottom:16,display:"flex",gap:20,alignItems:"center",flexWrap:"wrap"}}>
              <span style={{fontSize:12,fontWeight:700,color:C.amber}}>⚙️ Config</span>
              {[["Vapi cost/min",costPerMin,setCost],["Your price/min",pricePerMin,setPrice]].map(([l,v,s])=>(<div key={l} style={{display:"flex",alignItems:"center",gap:7}}><label style={{fontSize:12,color:C.soft}}>{l} ($)</label><input type="number" step="0.01" value={v} onChange={e=>s(+e.target.value)} style={{width:68,background:C.cardHi,border:`1px solid ${C.border}`,borderRadius:7,padding:"5px 8px",color:C.text,fontSize:12}}/></div>))}
              <div style={{fontSize:12,color:C.green}}>Spread: <strong>${(pricePerMin-costPerMin).toFixed(2)}/min</strong> · {Math.round(((pricePerMin-costPerMin)/pricePerMin)*100)}% margin</div>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12,marginBottom:16}}>
              <Stat icon="💵" label="MRR"         value={fmtUSD(totalMRR)}          sub="Subscriptions"    color={C.green}  delay={0}/>
              <Stat icon="📉" label="Vapi Cost"   value={fmtUSD(totalCost)}          sub={`${fmt(totalMin)} min`} color={C.red} delay={0.05}/>
              <Stat icon="📈" label="Gross Profit"value={fmtUSD(totalMRR-totalCost)} sub={`${netMargin}% margin`} color={C.purple} delay={0.1}/>
              <Stat icon="🎯" label="Rev/Min"     value={`$${pricePerMin}`}          sub={`vs $${costPerMin}`} color={C.cyan} delay={0.15}/>
            </div>
            <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:16}}>
              <div style={{fontSize:11,fontWeight:700,color:C.soft,marginBottom:12,textTransform:"uppercase",letterSpacing:"0.08em"}}>6-Month P&L</div>
              <ResponsiveContainer width="100%" height={200}><LineChart data={REVENUE_TREND}><CartesianGrid stroke={C.border} strokeDasharray="3 3"/><XAxis dataKey="month" tick={{fill:C.soft,fontSize:11}} axisLine={false} tickLine={false}/><YAxis tick={{fill:C.soft,fontSize:11}} axisLine={false} tickLine={false} tickFormatter={v=>`$${v}`}/><Tooltip content={<CT/>}/><Legend wrapperStyle={{fontSize:11}}/><Line type="monotone" dataKey="revenue" stroke={C.green} strokeWidth={2.5} dot={{r:3}} name="Revenue"/><Line type="monotone" dataKey="cost" stroke={C.red} strokeWidth={2.5} dot={{r:3}} name="Vapi Cost"/><Line type="monotone" dataKey="profit" stroke={C.purple} strokeWidth={2.5} dot={{r:3}} name="Profit"/></LineChart></ResponsiveContainer>
            </div>
          </div>
        )}

        {/* ── AUTO-POSTER ── */}
        {page==="social"&&(
          <div style={{animation:"fade 0.2s ease"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14,flexWrap:"wrap",gap:10}}>
              <div><h1 style={{fontWeight:800,fontSize:22,letterSpacing:"-0.02em"}}>Auto-Poster</h1><p style={{fontSize:13,color:C.soft,marginTop:3}}>Weekdays 10:30 AM · Next: <span style={{color:C.amber,fontWeight:700}}>{countdown}</span> · Composio: <span style={{color:backendOk?.composio?C.green:C.red,fontWeight:700}}>{backendOk?.composio?"✅ Connected":"❌ Add key in Settings"}</span></p></div>
              <div style={{display:"flex",gap:8}}>
                {[["calendar","📅"],["posts","📝"],["prompts","✏️"]].map(([id,lbl])=>(<button key={id} onClick={()=>setSocialTab(id)} style={{background:socialTab===id?`${C.purple}22`:"transparent",border:`1px solid ${socialTab===id?C.purple+"55":C.border}`,borderRadius:8,padding:"6px 12px",color:socialTab===id?C.purpleL:C.soft,fontSize:12,fontWeight:socialTab===id?700:500,cursor:"pointer",transition:"all 0.15s"}}>{lbl}</button>))}
                <button onClick={generateWeek} disabled={!!generating} style={{background:generating?C.muted:`linear-gradient(135deg,${C.purple},${C.cyan})`,border:"none",borderRadius:9,padding:"7px 16px",color:"#fff",fontSize:12,fontWeight:700,cursor:generating?"not-allowed":"pointer"}}>{generating?`⏳ ${generating}…`:"✨ Generate Week"}</button>
              </div>
            </div>

            {socialTab==="calendar"&&(
              <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:10}}>
                {CONTENT_PLAN.map(plan=>{
                  const fb=schedule.find(p=>p.day===plan.day&&p.platform==="facebook");
                  const ig=schedule.find(p=>p.day===plan.day&&p.platform==="instagram");
                  const busy=generating===plan.day;
                  return(
                    <div key={plan.day} style={{background:C.card,border:`1px solid ${fb&&ig?C.green+"44":C.border}`,borderRadius:12,padding:14,minHeight:200}}>
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}><div><div style={{fontSize:13,fontWeight:800}}>{plan.day.slice(0,3)}</div><div style={{fontSize:10,color:C.soft}}>{plan.label}</div></div><span style={{fontSize:20}}>{plan.emoji}</span></div>
                      <div style={{display:"flex",flexDirection:"column",gap:6,marginBottom:10}}>
                        {[[fb,"facebook",C.fbBlue,"f FB"],[ig,"instagram",C.igPink,"📸 IG"]].map(([post,plat,col,lbl])=>{
                          const pkey=`${plan.day}-${plat}`;
                          const posted=postStatus[pkey]==="posted";
                          const errored=postStatus[pkey]==="error";
                          return(
                            <div key={plat} style={{background:C.cardHi,borderRadius:8,padding:"6px 8px"}}>
                              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:post?4:0}}>
                                <div style={{display:"flex",alignItems:"center",gap:4,fontSize:10}}><span style={{width:6,height:6,borderRadius:"50%",background:posted?C.green:post?C.amber:C.muted,display:"inline-block",flexShrink:0}}/><span style={{color:posted?C.green:post?C.amber:C.muted,fontWeight:700}}>{lbl} {posted?"✅":errored?"❌":post?"Draft":"—"}</span></div>
                                {post&&!posted&&<button onClick={()=>postNow(plan.day,plat,post)} disabled={posting===pkey||!backendOk?.composio} style={{background:`${col}22`,border:`1px solid ${col}44`,borderRadius:6,padding:"2px 7px",color:col,fontSize:9,fontWeight:700,cursor:backendOk?.composio?"pointer":"not-allowed",opacity:backendOk?.composio?1:0.4,whiteSpace:"nowrap"}}>
                                  {posting===pkey?"…":"📤 Post"}
                                </button>}
                              </div>
                              {post&&!posted&&<p style={{fontSize:9,color:C.muted,lineHeight:1.5,display:"-webkit-box",WebkitLineClamp:2,WebkitBoxOrient:"vertical",overflow:"hidden"}}>{post.fbText||post.igCaption||""}</p>}
                            </div>
                          );
                        })}
                      </div>
                      <button onClick={()=>generateDay(plan.day)} disabled={busy} style={{width:"100%",background:busy?C.muted:`${plan.color}22`,border:`1px solid ${busy?C.muted:plan.color+"55"}`,borderRadius:7,padding:"6px 0",color:busy?C.soft:plan.color,fontSize:11,fontWeight:700,cursor:busy?"not-allowed":"pointer",transition:"all 0.15s"}}>{busy?"⏳ Generating…":fb||ig?"🔄 Redo":"✨ Generate"}</button>
                    </div>
                  );
                })}
              </div>
            )}

            {socialTab==="posts"&&(
              <div>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}><p style={{fontSize:13,color:C.soft}}>{schedule.length} posts · {approved} approved</p><button onClick={()=>setSocialSchedule?undefined:setSocialSchedule} style={{display:"none"}}></button></div>
                {schedule.length===0?(<div style={{textAlign:"center",padding:"50px 0",color:C.muted}}><div style={{fontSize:36,marginBottom:10}}>📭</div><div style={{fontSize:14,fontWeight:700,color:C.soft,marginBottom:4}}>No posts yet</div><div style={{fontSize:12}}>Go to Calendar and click ✨ Generate</div></div>):(
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                    {schedule.map(post=>{const isIG=post.platform==="instagram";const posted=postStatus[`${post.day}-${post.platform}`]==="posted";return(
                      <div key={post.id} style={{background:C.card,border:`1px solid ${posted?C.green+"55":post.approved?C.green+"33":C.border}`,borderRadius:14,overflow:"hidden"}}>
                        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"10px 14px",borderBottom:`1px solid ${C.border}`,background:C.cardHi}}>
                          <div style={{display:"flex",alignItems:"center",gap:8}}><div style={{width:28,height:28,borderRadius:7,background:isIG?"linear-gradient(45deg,#f09433,#dc2743,#bc1888)":C.fbBlue,display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,color:"white",fontWeight:900}}>{isIG?"📸":"f"}</div><div><div style={{fontSize:12,fontWeight:700,color:C.text}}>{post.day} · {isIG?"Instagram":"Facebook"}</div><div style={{fontSize:10,color:C.soft}}>{post.contentType} · 10:30 AM</div></div></div>
                          <Badge label={posted?"✅ Posted":post.approved?"✓ Approved":"Draft"} color={posted?C.green:post.approved?C.cyan:C.amber}/>
                        </div>
                        <div style={{padding:14}}>
                          {isIG&&post.igImageData&&<div style={{display:"flex",gap:12,marginBottom:10}}><IGPrev data={post.igImageData} size={140}/><p style={{fontSize:11,color:C.soft,lineHeight:1.7,flex:1,display:"-webkit-box",WebkitLineClamp:7,WebkitBoxOrient:"vertical",overflow:"hidden"}}>{post.igCaption}</p></div>}
                          {!isIG&&<p style={{fontSize:12,color:C.soft,lineHeight:1.8,display:"-webkit-box",WebkitLineClamp:5,WebkitBoxOrient:"vertical",overflow:"hidden"}}>{post.fbText}</p>}
                        </div>
                        <div style={{display:"flex",gap:6,padding:"8px 14px",borderTop:`1px solid ${C.border}`,background:C.cardHi}}>
                          {!posted&&<button onClick={()=>postNow(post.day,post.platform,post)} disabled={posting===`${post.day}-${post.platform}`||!backendOk?.composio} style={{background:`${C.green}22`,border:`1px solid ${C.green}44`,borderRadius:7,padding:"5px 12px",color:C.green,fontSize:11,fontWeight:700,cursor:"pointer",opacity:backendOk?.composio?1:0.4}}>📤 Post Now</button>}
                          <button onClick={()=>navigator.clipboard.writeText(post.fbText||post.igCaption||"")} style={{background:"transparent",border:`1px solid ${C.border}`,borderRadius:7,padding:"5px 10px",color:C.soft,fontSize:11,fontWeight:600,cursor:"pointer",marginLeft:"auto"}}>⎘ Copy</button>
                        </div>
                      </div>
                    );})}
                  </div>
                )}
              </div>
            )}

            {socialTab==="prompts"&&(
              <div style={{display:"flex",flexDirection:"column",gap:10}}>
                {CONTENT_PLAN.map(plan=>(<div key={plan.day} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:14}}><div style={{display:"flex",alignItems:"center",gap:8,marginBottom:8}}><span style={{fontSize:18}}>{plan.emoji}</span><div style={{fontSize:13,fontWeight:700,color:plan.color}}>{plan.day} — {plan.label}</div></div><textarea defaultValue={`Facebook + Instagram content for YappCall focused on ${plan.label}. Support: ${SUPPORT_EMAIL}. Phone: ${primaryPhone||"auto-generated"}. Visit yappcall.com`} style={{width:"100%",background:C.cardHi,border:`1px solid ${C.border}`,borderRadius:8,padding:"9px 12px",color:C.text,fontSize:12,lineHeight:1.7,resize:"vertical",minHeight:70,fontFamily:"inherit"}}/></div>))}
              </div>
            )}
          </div>
        )}

        {/* ── VAPI AGENT ── */}
        {page==="agent"&&(
          <div style={{animation:"fade 0.2s ease"}}>
            <ContactBar phoneNumber={primaryPhone}/>
            <h1 style={{fontWeight:800,fontSize:22,letterSpacing:"-0.02em",marginBottom:4}}>Vapi Agent</h1>
            <p style={{fontSize:13,color:C.soft,marginBottom:18}}>Your AI support line · {primaryPhone||"loading phone number…"}</p>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
              <VapiWidget/>
              <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:18}}>
                <div style={{fontSize:11,fontWeight:700,color:C.soft,textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:14}}>📞 Support Contact Details</div>
                {[
                  {icon:"📞",label:"Customer Support Line",value:primaryPhone||"Check app.vapi.ai → Phone Numbers",color:C.green},
                  {icon:"📧",label:"Support Email",         value:SUPPORT_EMAIL,  color:C.cyan,  href:`mailto:${SUPPORT_EMAIL}`},
                  {icon:"📘",label:"Facebook Page",         value:"facebook.com/yappcall",color:C.fbBlue,href:FACEBOOK_URL},
                  {icon:"📸",label:"Instagram",             value:"@yappcall",    color:C.igPink,href:INSTAGRAM_URL},
                  {icon:"🌐",label:"Website",               value:"yappcall.com", color:C.purple,href:"https://yappcall.com"},
                ].map(item=>(<div key={item.label} style={{display:"flex",alignItems:"center",gap:10,padding:"9px 0",borderBottom:`1px solid ${C.border}20`}}><span style={{fontSize:16}}>{item.icon}</span><div style={{flex:1}}><div style={{fontSize:10,color:C.muted,textTransform:"uppercase",letterSpacing:"0.06em"}}>{item.label}</div>{item.href?<a href={item.href} target="_blank" rel="noreferrer" style={{fontSize:13,fontWeight:700,color:item.color}}>{item.value}</a>:<div style={{fontSize:13,fontWeight:700,color:item.color}}>{item.value}</div>}</div></div>))}
                <div style={{marginTop:14,background:`${C.green}08`,border:`1px solid ${C.green}33`,borderRadius:9,padding:"10px 12px"}}>
                  <div style={{fontSize:11,fontWeight:700,color:C.green,marginBottom:6}}>🌐 Add to Your Website</div>
                  <div style={{background:C.cardHi,borderRadius:8,padding:"8px 12px",fontSize:10,color:C.cyan,fontFamily:"monospace",lineHeight:1.8}}>{`<a href="tel:${primaryPhone||'YOUR_VAPI_NUMBER'}">📞 Call Us 24/7</a>`}<br/>{`<a href="mailto:${SUPPORT_EMAIL}">📧 ${SUPPORT_EMAIL}</a>`}</div>
                </div>
              </div>
              <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:18}}>
                <div style={{fontSize:11,fontWeight:700,color:C.soft,textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:12}}>🔗 Website Embed Code</div>
                <div style={{background:"#08081A",border:`1px solid ${C.border}`,borderRadius:9,padding:"12px 14px",marginBottom:10}}><pre style={{fontSize:10,color:C.cyan,lineHeight:1.9,whiteSpace:"pre-wrap",fontFamily:"monospace"}}>{`<!-- YappCall AI Support Widget -->
<script>
  const s = document.createElement("script");
  s.src = "https://cdn.jsdelivr.net/npm/@vapi-ai/web@latest/dist/vapi.js";
  s.onload = () => {
    const vapi = new Vapi("${VAPI_PUBLIC_KEY}");
    // Floating button
    const btn = document.createElement("button");
    btn.innerHTML = "📞 Talk to AI Support";
    btn.style = "position:fixed;bottom:24px;right:24px;background:linear-gradient(135deg,#8B5CF6,#22D3EE);color:white;border:none;padding:12px 20px;border-radius:99px;font-weight:700;cursor:pointer;z-index:9999;box-shadow:0 4px 20px #8B5CF644";
    btn.onclick = () => vapi.start({
      model:{provider:"openai",model:"gpt-4o",
        messages:[{role:"system",content:"You are YappCall support. Help businesses. Email: ${SUPPORT_EMAIL}"}]}
    });
    document.body.appendChild(btn);
  };
  document.head.appendChild(s);
</script>`}</pre></div>
                <button onClick={()=>navigator.clipboard.writeText("<!-- see above -->")} style={{background:`${C.cyan}22`,border:`1px solid ${C.cyan}44`,borderRadius:8,padding:"7px",color:C.cyan,fontSize:12,fontWeight:700,width:"100%",cursor:"pointer"}}>⎘ Copy Widget Code</button>
              </div>
              <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:18}}>
                <div style={{fontSize:11,fontWeight:700,color:C.soft,textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:12}}>📊 Agent Stats</div>
                {[["Calls",fmt(calls.length),C.cyan],["Avg Duration",`${calls.length?(calls.reduce((s,c)=>s+c.duration,0)/calls.length).toFixed(1):0}m`,C.purple],["Positive Rate",`${calls.length?Math.round(calls.filter(c=>c.sentiment==="positive").length/calls.length*100):0}%`,C.green],["Response Time","< 1s",C.amber],["Assistants",fmt(assistants.length),C.purpleL],["Total Cost",fmtUSD(totalCost),C.red]].map(([l,v,col])=>(<div key={l} style={{display:"flex",justifyContent:"space-between",padding:"9px 0",borderBottom:`1px solid ${C.border}20`}}><span style={{fontSize:13,color:C.soft}}>{l}</span><span style={{fontSize:13,fontWeight:700,color:col}}>{v}</span></div>))}
              </div>
            </div>
          </div>
        )}

        {/* ── SETTINGS ── */}
        {page==="settings"&&(
          <div style={{animation:"fade 0.2s ease",maxWidth:620}}>
            <h1 style={{fontWeight:800,fontSize:22,letterSpacing:"-0.02em",marginBottom:4}}>Settings</h1>
            <p style={{fontSize:13,color:C.soft,marginBottom:20}}>Add keys to your <code style={{background:C.cardHi,padding:"1px 5px",borderRadius:4,fontSize:11}}>.env</code> file then restart the server</p>
            {[
              {icon:"🤖",title:"Vapi Private Key",    env:"VAPI_PRIVATE_KEY",          val:"0b054796-…28fa", status:backendOk?.vapi,      hint:"app.vapi.ai → Account → API Keys — keep secret!",color:C.purple},
              {icon:"🤖",title:"Vapi Public Key",     env:"VITE_VAPI_PUBLIC_KEY",       val:"96c017e6-…c42",  status:true,                 hint:"Already set — used for the live call widget",color:C.cyan},
              {icon:"🔗",title:"Composio API Key",    env:"COMPOSIO_API_KEY",           val:"",               status:backendOk?.composio,  hint:"composio.dev → Settings → API Keys → connect Facebook + Instagram there",color:C.green},
              {icon:"🔑",title:"Anthropic API Key",   env:"ANTHROPIC_API_KEY",          val:"",               status:backendOk?.anthropic, hint:"console.anthropic.com → API Keys",color:C.amber},
              {icon:"📧",title:"Support Email",       env:"VITE_SUPPORT_EMAIL",         val:SUPPORT_EMAIL,    status:true,                 hint:"Already set to yappcall@gmail.com",color:C.cyan},
              {icon:"📘",title:"Facebook Page URL",   env:"VITE_FACEBOOK_URL",          val:FACEBOOK_URL,     status:true,                 hint:"Your YappCall Facebook page URL",color:C.fbBlue},
              {icon:"📸",title:"Instagram URL",       env:"VITE_INSTAGRAM_URL",         val:INSTAGRAM_URL,    status:true,                 hint:"Your YappCall Instagram URL",color:C.igPink},
            ].map(item=>(
              <div key={item.env} style={{background:C.card,border:`1px solid ${item.status?C.green+"44":C.border}`,borderRadius:14,padding:16,marginBottom:10}}>
                <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}><span style={{fontSize:15}}>{item.icon}</span><div style={{fontWeight:700,fontSize:14}}>{item.title}</div><Badge label={item.status?"✓ Set":"Not set"} color={item.status?C.green:C.amber}/></div>
                <code style={{fontSize:11,color:item.color,background:C.cardHi,padding:"3px 8px",borderRadius:5,display:"inline-block",marginBottom:6}}>{item.env}={item.val||"your_value_here"}</code>
                <p style={{fontSize:11,color:C.muted}}>📍 {item.hint}</p>
              </div>
            ))}
            {/* Webhook info */}
            <div style={{background:`${C.purple}0A`,border:`1px solid ${C.purple}33`,borderRadius:14,padding:18,marginBottom:10}}>
              <div style={{fontWeight:700,fontSize:14,marginBottom:8}}>🔗 Webhook Endpoint</div>
              <p style={{fontSize:12,color:C.soft,lineHeight:1.7,marginBottom:10}}>Trigger a post externally (from Zapier, Make, etc.) by sending a POST request:</p>
              <div style={{background:C.cardHi,borderRadius:9,padding:"10px 14px",fontSize:11,color:C.cyan,fontFamily:"monospace",lineHeight:1.9}}>
                POST https://your-bolt-url.bolt.run/api/webhook/post<br/>
                {`{ "platform": "both", "day": 3 }`}
              </div>
            </div>
            {/* Bolt deploy */}
            <div style={{background:`${C.cyan}08`,border:`1px solid ${C.cyan}33`,borderRadius:14,padding:18}}>
              <div style={{fontWeight:700,fontSize:14,marginBottom:10}}>🚀 Deploy on Bolt</div>
              {["1. Go to bolt.new → import this project","2. Click Environment Variables → add all keys above","3. Bolt auto-runs npm install + starts server","4. Your live URL: https://xxxxx.bolt.run","5. Share that URL — everything is live!"].map(s=>(<div key={s} style={{display:"flex",gap:8,fontSize:12,color:C.soft,marginBottom:5}}><span style={{color:C.cyan,flexShrink:0}}>→</span>{s}</div>))}
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
