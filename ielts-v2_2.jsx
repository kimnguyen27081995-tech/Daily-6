import { useState, useEffect, useRef } from "react";

// ─── STORAGE ─────────────────────────────────────────────────────────────────
const db = {
  async get(k) { try { const r = await window.storage.get(k,true); return r?JSON.parse(r.value):null; } catch { return null; } },
  async set(k,v) { try { await window.storage.set(k,JSON.stringify(v),true); return true; } catch { return false; } },
};

// ─── DEFAULT BANKS ────────────────────────────────────────────────────────────
const DEFAULT_T1 = [
  { id:"t1-001", code:"T1-BAR-001", type:"Bar Chart", prompt:"You should spend about 20 minutes on this task.\n\nThe chart below shows the percentage of household income spent on food and beverages in five countries in 2020.\n\nSummarise the information by selecting and reporting the main features, and make comparisons where relevant.\n\nWrite at least 150 words.", hasImage:false, svgType:"bar" },
  { id:"t1-002", code:"T1-LINE-001", type:"Line Graph", prompt:"You should spend about 20 minutes on this task.\n\nThe graph below shows the number of international students enrolled at universities in three countries between 2000 and 2020.\n\nSummarise the information by selecting and reporting the main features, and make comparisons where relevant.\n\nWrite at least 150 words.", hasImage:false, svgType:"line" },
  { id:"t1-003", code:"T1-PIE-001", type:"Pie Chart", prompt:"You should spend about 20 minutes on this task.\n\nThe pie charts below show the proportion of energy generated from different sources in a country in 1995 and 2020.\n\nSummarise the information by selecting and reporting the main features, and make comparisons where relevant.\n\nWrite at least 150 words.", hasImage:false, svgType:"pie" },
];
const DEFAULT_T2 = [
  { id:"t2-001", code:"T2-ENV-001", prompt:"You should spend about 40 minutes on this task.\n\nWrite about the following topic:\n\nSome people think that in order to prevent illness and disease, governments should make efforts to reduce pollution and improve the environment. Others, however, think that there are better ways to improve public health.\n\nDiscuss both these views and give your own opinion.\n\nGive reasons for your answer and include any relevant examples from your own knowledge or experience.\n\nWrite at least 250 words." },
  { id:"t2-002", code:"T2-HEALTH-001", prompt:"You should spend about 40 minutes on this task.\n\nWrite about the following topic:\n\nIn many countries, the number of young people who engage in regular physical exercise is decreasing. What are the causes of this problem? What measures could be taken to reverse this trend?\n\nGive reasons for your answer and include any relevant examples from your own knowledge or experience.\n\nWrite at least 250 words." },
  { id:"t2-003", code:"T2-TECH-001", prompt:"You should spend about 40 minutes on this task.\n\nWrite about the following topic:\n\nMany people believe that social networking sites such as Facebook have a huge negative impact on both individuals and society. Others, however, think that these sites are beneficial.\n\nDiscuss both these views and give your own opinion.\n\nGive reasons for your answer and include any relevant examples from your own knowledge or experience.\n\nWrite at least 250 words." },
];

// ─── UTILS ───────────────────────────────────────────────────────────────────
const cw = t => t.trim()===""?0:t.trim().split(/\s+/).length;
const fmt = s => `${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`;
const uid = () => Math.random().toString(36).slice(2,8).toUpperCase();
const today = () => new Date().toLocaleDateString("vi-VN");
const pick = arr => arr[Math.floor(Math.random()*arr.length)];

// ─── COLORS ──────────────────────────────────────────────────────────────────
const navy="#002B5C",blue="#0057A8",blueL="#E8F2FC",gold="#FFB81C",
  bg="#EEF2F8",white="#fff",border="#C8D4E3",
  txt="#1A2B40",muted="#4E6480",light="#8A9DB5",
  green="#1A7F4B",greenBg="#E6F5ED",orange="#B85C00",orangeBg="#FFF4E5",
  red="#C0392B",redBg="#FDECEA",purp="#5B3DB5",purpBg="#F0EDFF";

// ─── EMAILJS CONFIG ───────────────────────────────────────────────────────────
// Đăng ký miễn phí tại emailjs.com, tạo Service + Template rồi điền vào đây
const EJS = {
  serviceId:  "YOUR_SERVICE_ID",   // VD: "service_abc123"
  templateId: "YOUR_TEMPLATE_ID",  // VD: "template_xyz456"
  publicKey:  "YOUR_PUBLIC_KEY",   // VD: "user_AbCdEfGhIj"
};
// Template EmailJS cần có các biến: {{to_email}} {{student_name}} {{sub_id}}
// {{t1_code}} {{t1_score}} {{t2_code}} {{t2_score}} {{feedback}}
const EJS_CONFIGURED = EJS.serviceId !== "YOUR_SERVICE_ID";

async function sendResultEmail({email, name, subId, t1Code, t1Score, t2Code, t2Score, feedback}) {
  if (!EJS_CONFIGURED) return {ok:false, fallback:true};
  try {
    const res = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
      method: "POST",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify({
        service_id:  EJS.serviceId,
        template_id: EJS.templateId,
        user_id:     EJS.publicKey,
        template_params: {
          to_email:     email,
          student_name: name,
          sub_id:       subId,
          t1_code:      t1Code,
          t1_score:     t1Score ?? "—",
          t2_code:      t2Code,
          t2_score:     t2Score ?? "—",
          feedback:     feedback || "Không có nhận xét thêm.",
        }
      })
    });
    return {ok: res.ok};
  } catch { return {ok:false, fallback:false}; }
}

// ─── DEMO CHARTS (fallback when no image) ────────────────────────────────────
function BarChartSVG() {
  const d=[{l:"Jordan",v:36},{l:"Morocco",v:32},{l:"Turkey",v:24},{l:"China",v:22},{l:"Canada",v:12}];
  return <svg viewBox="0 0 380 200" style={{width:"100%"}}>
    {[0,10,20,30,40].map(v=>{const y=160-(v/40)*140;return <g key={v}><line x1={36} y1={y} x2={375} y2={y} stroke="#D8E4F0" strokeWidth={0.5}/><text x={32} y={y+4} fontSize={9} textAnchor="end" fill={light}>{v}%</text></g>;})}
    {d.map((item,i)=>{const x=46+i*64,bh=(item.v/40)*140;return <g key={item.l}><rect x={x} y={160-bh} width={48} height={bh} fill={blue} rx={2}/><text x={x+24} y={160-bh-5} fontSize={9} textAnchor="middle" fill={txt} fontWeight="700">{item.v}%</text><text x={x+24} y={178} fontSize={8.5} textAnchor="middle" fill={muted}>{item.l}</text></g>;})}
    <line x1={36} y1={20} x2={36} y2={160} stroke="#B0C4D8" strokeWidth={1}/><line x1={36} y1={160} x2={375} y2={160} stroke="#B0C4D8" strokeWidth={1}/>
    <text x={200} y={196} fontSize={9} textAnchor="middle" fill={light} fontStyle="italic">% of household income (food &amp; beverages, 2020)</text>
  </svg>;
}
function LineChartSVG() {
  const series=[{l:"Australia",c:blue,pts:[120,145,175,210,260,310]},{l:"UK",c:gold,pts:[200,220,250,270,280,290]},{l:"USA",c:green,pts:[450,490,530,580,610,640]}];
  const years=[2000,2004,2008,2012,2016,2020],W=380,H=155,PL=40,maxV=700;
  const xs=years.map((_,i)=>PL+i*((W-PL-10)/5)),ys=v=>H-(v/maxV)*H;
  return <svg viewBox={`0 0 ${W} ${H+50}`} style={{width:"100%"}}>
    {[0,200,400,600].map(v=>{const y=ys(v);return <g key={v}><line x1={PL} y1={y} x2={W-10} y2={y} stroke="#D8E4F0" strokeWidth={0.5}/><text x={PL-4} y={y+4} fontSize={8.5} textAnchor="end" fill={light}>{v}k</text></g>;})}
    {series.map(s=>{const pts=s.pts.map((v,i)=>`${xs[i]},${ys(v)}`).join(" ");return <g key={s.l}><polyline points={pts} fill="none" stroke={s.c} strokeWidth={2} strokeLinejoin="round"/>{s.pts.map((v,i)=><circle key={i} cx={xs[i]} cy={ys(v)} r={3} fill={s.c}/>)}</g>;})}
    {years.map((y,i)=><text key={y} x={xs[i]} y={H+14} fontSize={8.5} textAnchor="middle" fill={muted}>{y}</text>)}
    {series.map((s,i)=><g key={s.l}><rect x={PL+i*88} y={H+26} width={10} height={3} fill={s.c} rx={1}/><text x={PL+i*88+14} y={H+30} fontSize={8.5} fill={muted}>{s.l}</text></g>)}
    <line x1={PL} y1={0} x2={PL} y2={H} stroke="#B0C4D8" strokeWidth={1}/><line x1={PL} y1={H} x2={W-10} y2={H} stroke="#B0C4D8" strokeWidth={1}/>
  </svg>;
}
function PieChartSVG() {
  const d1=[{v:45,c:"#4E6480"},{v:30,c:blue},{v:15,c:gold},{v:10,c:green}];
  const d2=[{v:20,c:"#4E6480"},{v:25,c:blue},{v:10,c:gold},{v:45,c:green}];
  const labels=["Coal","Gas","Oil","Renew."];
  const pie=(data,cx,cy,r)=>{let a=-Math.PI/2;return data.map((d,i)=>{const angle=(d.v/100)*2*Math.PI,x1=cx+r*Math.cos(a),y1=cy+r*Math.sin(a),x2=cx+r*Math.cos(a+angle),y2=cy+r*Math.sin(a+angle),large=angle>Math.PI?1:0,mx=cx+(r+18)*Math.cos(a+angle/2),my=cy+(r+18)*Math.sin(a+angle/2),path=`M${cx},${cy} L${x1},${y1} A${r},${r} 0 ${large},1 ${x2},${y2} Z`;a+=angle;return <g key={i}><path d={path} fill={d.c} opacity={0.85}/><text x={mx} y={my} fontSize={7.5} textAnchor="middle" fill={txt} fontWeight="700">{d.v}%</text></g>;});};
  return <svg viewBox="0 0 380 180" style={{width:"100%"}}>
    <text x={95} y={16} fontSize={10} textAnchor="middle" fill={muted} fontWeight="600">1995</text>
    <text x={280} y={16} fontSize={10} textAnchor="middle" fill={muted} fontWeight="600">2020</text>
    {pie(d1,95,95,68)}{pie(d2,280,95,68)}
    {labels.map((l,i)=><g key={l}><rect x={12} y={148+i*14} width={9} height={8} fill={d1[i].c} rx={1}/><text x={25} y={156+i*14} fontSize={8.5} fill={muted}>{l}</text></g>)}
  </svg>;
}
function DemoChart({svgType}) {
  if(svgType==="bar") return <BarChartSVG/>;
  if(svgType==="line") return <LineChartSVG/>;
  return <PieChartSVG/>;
}

// ─── SHARED UI ───────────────────────────────────────────────────────────────
function Header({title,subtitle,onBack,action}) {
  return <div style={{background:navy,padding:"12px 20px",display:"flex",alignItems:"center",justifyContent:"space-between",flexShrink:0}}>
    <div style={{display:"flex",alignItems:"center",gap:10}}>
      {onBack&&<button onClick={onBack} style={{background:"none",border:"none",color:"rgba(255,255,255,0.65)",cursor:"pointer",fontSize:18,padding:"0 4px",lineHeight:1}}>←</button>}
      <div style={{width:30,height:30,background:gold,borderRadius:5,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:800,fontSize:11,color:navy,flexShrink:0}}>IW</div>
      <div><div style={{color:"#fff",fontWeight:700,fontSize:14}}>{title}</div>{subtitle&&<div style={{color:"rgba(255,255,255,0.5)",fontSize:10}}>{subtitle}</div>}</div>
    </div>
    {action}
  </div>;
}
function Card({children,style={}}) {
  return <div style={{background:white,borderRadius:12,border:`1px solid ${border}`,padding:"20px 22px",...style}}>{children}</div>;
}
function Btn({onClick,children,variant="primary",disabled,style={}}) {
  const s={primary:{background:navy,color:"#fff",border:"none"},outline:{background:"none",color:muted,border:`1px solid ${border}`},gold:{background:gold,color:navy,border:"none"},green:{background:green,color:"#fff",border:"none"},purp:{background:purp,color:"#fff",border:"none"},danger:{background:red,color:"#fff",border:"none"}};
  return <button onClick={onClick} disabled={disabled} style={{borderRadius:7,padding:"10px 18px",fontSize:13,fontWeight:600,cursor:disabled?"not-allowed":"pointer",opacity:disabled?0.6:1,...s[variant],...style}}>{children}</button>;
}
function Badge({status}) {
  const m={pending:{l:"Chờ chấm",bg:orangeBg,c:orange,bc:"#F5C890"},graded:{l:"Đã chấm",bg:greenBg,c:green,bc:"#9FDBB8"}};
  const s=m[status]||m.pending;
  return <span style={{background:s.bg,color:s.c,border:`1px solid ${s.bc}`,borderRadius:4,fontSize:11,fontWeight:600,padding:"2px 8px"}}>{s.l}</span>;
}
function FieldLabel({children}) { return <label style={{fontSize:12,color:muted,display:"block",marginBottom:5,fontWeight:500}}>{children}</label>; }
function TextArea({value,onChange,placeholder,height=120}) {
  return <textarea value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder}
    style={{width:"100%",height,padding:"10px 12px",border:`1px solid ${border}`,borderRadius:7,fontSize:13,outline:"none",resize:"vertical",fontFamily:"inherit",lineHeight:1.65,boxSizing:"border-box",color:txt}}/>;
}
function Spinner({label="Đang tải..."}) {
  return <div style={{display:"flex",alignItems:"center",justifyContent:"center",padding:40,color:muted,fontSize:13,gap:10}}>
    <div style={{width:18,height:18,border:`2px solid ${border}`,borderTopColor:blue,borderRadius:"50%",animation:"spin 0.8s linear infinite"}}/>
    {label}
    <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
  </div>;
}

// ─── LANDING ──────────────────────────────────────────────────────────────────
function Landing({onMode}) {
  const [q,setQ]=useState(""),res=useRef(null),[checking,setChecking]=useState(false),[found,setFound]=useState(null);
  const check=async()=>{
    if(!q.trim())return;setChecking(true);
    const subs=await db.get("ielts:subs")||[];
    const f=subs.filter(s=>s.email===q.trim().toLowerCase()||s.subId===q.trim().toUpperCase());
    setFound(f.length?f:"none");setChecking(false);
  };
  return <div style={{minHeight:"100vh",background:`linear-gradient(155deg,${navy} 0%,#003D82 55%,#005AB5 100%)`,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",fontFamily:"'Segoe UI',-apple-system,sans-serif",padding:20}}>
    <div style={{textAlign:"center",marginBottom:36}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:12,marginBottom:12}}>
        <div style={{width:50,height:50,background:gold,borderRadius:10,display:"flex",alignItems:"center",justifyContent:"center"}}>
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke={navy} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round"/></svg>
        </div>
        <div style={{textAlign:"left"}}><div style={{color:"#fff",fontSize:23,fontWeight:800,letterSpacing:0.5}}>IELTS WRITER</div><div style={{color:"rgba(255,255,255,0.5)",fontSize:10,letterSpacing:2}}>PRACTICE PLATFORM</div></div>
      </div>
      <p style={{color:"rgba(255,255,255,0.55)",fontSize:13,margin:0}}>Luyện thi Writing chuẩn format IDP & British Council</p>
    </div>
    <div style={{display:"flex",gap:14,flexWrap:"wrap",justifyContent:"center",marginBottom:28}}>
      {[{mode:"student",icon:"✏️",title:"Học sinh",sub:"Làm bài thi & xem kết quả",color:blue},{mode:"teacher",icon:"📋",title:"Giáo viên",sub:"Quản lý & chấm bài",color:"#276327"}].map(item=>(
        <button key={item.mode} onClick={()=>onMode(item.mode)} style={{background:"rgba(255,255,255,0.08)",border:"1.5px solid rgba(255,255,255,0.18)",borderRadius:14,padding:"24px 34px",cursor:"pointer",textAlign:"center",width:196,color:"#fff",transition:"all 0.18s"}}
          onMouseEnter={e=>{e.currentTarget.style.background="rgba(255,255,255,0.15)";e.currentTarget.style.transform="translateY(-2px)";}}
          onMouseLeave={e=>{e.currentTarget.style.background="rgba(255,255,255,0.08)";e.currentTarget.style.transform="translateY(0)";}}>
          <div style={{fontSize:32,marginBottom:9}}>{item.icon}</div>
          <div style={{fontSize:17,fontWeight:700,marginBottom:4}}>{item.title}</div>
          <div style={{fontSize:11,color:"rgba(255,255,255,0.5)",lineHeight:1.5,marginBottom:14}}>{item.sub}</div>
          <div style={{background:item.color,borderRadius:6,padding:"7px 0",fontSize:12,fontWeight:700}}>ĐĂNG NHẬP →</div>
        </button>
      ))}
    </div>
    <div style={{background:"rgba(255,255,255,0.08)",border:"1px solid rgba(255,255,255,0.15)",borderRadius:12,padding:"18px 22px",width:"100%",maxWidth:370}}>
      <div style={{color:"rgba(255,255,255,0.75)",fontSize:13,fontWeight:600,marginBottom:10}}>🔍 Tra kết quả bài đã nộp</div>
      <div style={{display:"flex",gap:8}}>
        <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Nhập email hoặc mã nộp bài..."
          onKeyDown={e=>e.key==="Enter"&&check()}
          style={{flex:1,padding:"9px 12px",borderRadius:7,border:"1px solid rgba(255,255,255,0.2)",background:"rgba(255,255,255,0.1)",color:"#fff",fontSize:13,outline:"none"}}/>
        <button onClick={check} disabled={checking} style={{background:gold,color:navy,border:"none",borderRadius:7,padding:"9px 14px",fontWeight:700,fontSize:13,cursor:"pointer"}}>{checking?"...":"Tìm"}</button>
      </div>
      {found==="none"&&<div style={{marginTop:9,fontSize:12,color:"rgba(255,120,120,0.95)"}}>Không tìm thấy bài nộp.</div>}
      {Array.isArray(found)&&found.map(s=>(
        <div key={s.subId} style={{marginTop:10,background:"rgba(255,255,255,0.1)",borderRadius:8,padding:"12px 14px"}}>
          <div style={{color:"#fff",fontWeight:600,fontSize:13}}>{s.name} · <span style={{fontSize:11,opacity:0.7}}>Mã: {s.subId}</span></div>
          <div style={{color:"rgba(255,255,255,0.55)",fontSize:11,marginTop:2}}>T1: {s.t1Code} · T2: {s.t2Code} · {s.date}</div>
          {s.status==="graded"
            ? <div style={{marginTop:7}}><span style={{color:gold,fontWeight:700,fontSize:14}}>Task 1: {s.t1Score} </span><span style={{color:gold,fontWeight:700,fontSize:14,marginLeft:12}}>Task 2: {s.t2Score}</span>{s.feedback&&<div style={{color:"rgba(255,255,255,0.65)",fontSize:12,marginTop:4,fontStyle:"italic"}}>"{s.feedback}"</div>}</div>
            : <div style={{marginTop:6,color:"rgba(255,210,80,0.9)",fontSize:12}}>⏳ Đang chờ giáo viên chấm...</div>
          }
        </div>
      ))}
    </div>
  </div>;
}

// ─── STUDENT LOGIN (IDP-style) ────────────────────────────────────────────────
function StudentLogin({onDone, onTeacherMode}) {
  const [name,setName]=useState(""),[email,setEmail]=useState(""),[err,setErr]=useState("");
  const [showResults,setShowResults]=useState(false),[q,setQ]=useState(""),[found,setFound]=useState(null),[checking,setChecking]=useState(false);
  const isEmail=v=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

  const submit=()=>{
    if(!name.trim()||name.trim().length<2){setErr("Vui lòng nhập họ tên đầy đủ.");return;}
    if(!isEmail(email)){setErr("Địa chỉ email không hợp lệ.");return;}
    onDone({name:name.trim(),email:email.trim().toLowerCase()});
  };

  const checkResults=async()=>{
    if(!q.trim())return; setChecking(true);
    const subs=await db.get("ielts:subs")||[];
    const f=subs.filter(s=>s.email===q.trim().toLowerCase()||s.subId===q.trim().toUpperCase());
    setFound(f.length?f:"none"); setChecking(false);
  };

  const iStyle={width:"100%",padding:"13px 16px",borderRadius:12,border:"1.5px solid #E5E8F0",fontSize:14,outline:"none",color:"#1A1D2E",background:"#FAFBFE",boxSizing:"border-box",fontFamily:"inherit",transition:"border-color 0.15s"};
  const focus=e=>e.target.style.borderColor="#1E4DB7";
  const blur=e=>e.target.style.borderColor="#E5E8F0";

  return (
    <div style={{minHeight:"100vh",background:"#EAECF5",display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'Segoe UI',-apple-system,sans-serif",padding:20}}>
      <div style={{background:"#fff",borderRadius:24,padding:"40px 36px 32px",width:"100%",maxWidth:400,position:"relative",boxShadow:"0 8px 48px rgba(20,40,100,0.10)"}}>

        {/* Hidden teacher access — lock icon top-right */}
        <button onClick={onTeacherMode} title="Giáo viên" style={{position:"absolute",top:16,right:16,width:40,height:40,borderRadius:"50%",background:"#F0F2F8",border:"none",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",transition:"background 0.15s"}}
          onMouseEnter={e=>e.currentTarget.style.background="#E2E6F3"}
          onMouseLeave={e=>e.currentTarget.style.background="#F0F2F8"}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
            <rect x="5" y="11" width="14" height="10" rx="2" stroke="#6B7EB5" strokeWidth="2.2"/>
            <path d="M8 11V7a4 4 0 0 1 8 0v4" stroke="#6B7EB5" strokeWidth="2.2" strokeLinecap="round"/>
          </svg>
        </button>

        {/* IELTS Logo */}
        <div style={{textAlign:"center",marginBottom:26}}>
          <div style={{display:"inline-flex",width:76,height:76,background:"#1E4DB7",borderRadius:20,alignItems:"center",justifyContent:"center",marginBottom:18,boxShadow:"0 4px 16px rgba(30,77,183,0.25)"}}>
            <span style={{color:"#fff",fontSize:19,fontWeight:900,letterSpacing:0.5,fontFamily:"'Segoe UI',sans-serif"}}>IELTS</span>
          </div>
          <div style={{fontSize:22,fontWeight:800,color:"#1A1D2E",marginBottom:6,letterSpacing:-0.3}}>Writing Examination</div>
          <div style={{fontSize:13,color:"#8B95A5",letterSpacing:0.3}}>Computer-Delivered Testing System</div>
        </div>

        {/* Name field */}
        <div style={{marginBottom:14}}>
          <label style={{fontSize:11,fontWeight:700,color:"#8B95A5",letterSpacing:1.3,textTransform:"uppercase",display:"block",marginBottom:8}}>Candidate Full Name</label>
          <input value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. NGUYEN VAN AN"
            onKeyDown={e=>e.key==="Enter"&&submit()} onFocus={focus} onBlur={blur} style={iStyle}/>
        </div>

        {/* Email field */}
        <div style={{marginBottom:20}}>
          <label style={{fontSize:11,fontWeight:700,color:"#8B95A5",letterSpacing:1.3,textTransform:"uppercase",display:"block",marginBottom:8}}>Email Address</label>
          <input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="candidate@exam.com"
            onKeyDown={e=>e.key==="Enter"&&submit()} onFocus={focus} onBlur={blur} style={iStyle}/>
        </div>

        {err&&<div style={{fontSize:12,color:red,background:redBg,padding:"9px 13px",borderRadius:10,marginBottom:14}}>{err}</div>}

        {/* Continue button */}
        <button onClick={submit} style={{width:"100%",background:"#1E4DB7",color:"#fff",border:"none",borderRadius:12,padding:"15px 0",fontSize:15,fontWeight:700,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:8,letterSpacing:0.2,transition:"background 0.15s"}}
          onMouseEnter={e=>e.currentTarget.style.background="#1840A0"}
          onMouseLeave={e=>e.currentTarget.style.background="#1E4DB7"}>
          Continue
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M5 12h14M12 5l7 7-7 7" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </button>

        {/* Footer */}
        <div style={{marginTop:20,textAlign:"center"}}>
          <div style={{fontSize:10,color:"#B0BAC9",letterSpacing:1.8,textTransform:"uppercase",marginBottom:14}}>Official Simulation Mode</div>
          <button onClick={()=>{setShowResults(!showResults);setFound(null);}} style={{fontSize:12,color:"#8B95A5",background:"none",border:"none",cursor:"pointer",textDecoration:"underline",fontFamily:"inherit"}}>
            {showResults?"Đóng":"🔍 Tra kết quả bài đã nộp"}
          </button>
        </div>

        {/* Results lookup panel */}
        {showResults&&(
          <div style={{marginTop:14,padding:"16px",background:"#F6F8FE",borderRadius:14,border:"1px solid #E5E8F0"}}>
            <div style={{fontSize:11,fontWeight:700,color:"#8B95A5",letterSpacing:1,textTransform:"uppercase",marginBottom:10}}>Tra kết quả</div>
            <div style={{display:"flex",gap:8}}>
              <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Email hoặc mã bài..."
                onKeyDown={e=>e.key==="Enter"&&checkResults()}
                style={{flex:1,padding:"10px 12px",borderRadius:9,border:"1.5px solid #E5E8F0",fontSize:13,outline:"none",background:"#fff",color:"#1A1D2E",fontFamily:"inherit"}}
                onFocus={focus} onBlur={blur}/>
              <button onClick={checkResults} disabled={checking} style={{background:"#1E4DB7",color:"#fff",border:"none",borderRadius:9,padding:"10px 14px",fontWeight:700,fontSize:12,cursor:"pointer",whiteSpace:"nowrap"}}>
                {checking?"...":"Tìm"}
              </button>
            </div>
            {found==="none"&&<div style={{marginTop:10,fontSize:12,color:red}}>Không tìm thấy bài nộp với thông tin này.</div>}
            {Array.isArray(found)&&found.map(s=>(
              <div key={s.subId} style={{marginTop:10,background:"#fff",borderRadius:10,padding:"12px 14px",border:"1px solid #E5E8F0"}}>
                <div style={{fontWeight:700,fontSize:13,color:"#1A1D2E"}}>{s.name}</div>
                <div style={{fontSize:11,color:"#8B95A5",margin:"2px 0 6px"}}>Mã: {s.subId} · {s.t1Code} + {s.t2Code} · {s.date}</div>
                {s.status==="graded"
                  ? <div>
                      <span style={{color:"#1E4DB7",fontWeight:800,fontSize:15}}>Task 1: {s.t1Score}</span>
                      <span style={{color:"#1E4DB7",fontWeight:800,fontSize:15,marginLeft:16}}>Task 2: {s.t2Score}</span>
                      {s.feedback&&<div style={{fontSize:12,color:"#6B7280",marginTop:6,fontStyle:"italic",borderLeft:"3px solid #E5E8F0",paddingLeft:8}}>"{s.feedback}"</div>}
                    </div>
                  : <div style={{fontSize:12,color:orange}}>⏳ Đang chờ giáo viên chấm...</div>
                }
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── STUDENT WELCOME ──────────────────────────────────────────────────────────
function StudentWelcome({student,t1,t2,onStart}) {
  return <div style={{minHeight:"100vh",background:bg,fontFamily:"'Segoe UI',-apple-system,sans-serif",display:"flex",flexDirection:"column"}}>
    <Header title="IELTS WRITER" subtitle="Academic Writing Test"/>
    <div style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
      <Card style={{width:"100%",maxWidth:490}}>
        <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:20}}>
          <div style={{width:4,height:24,background:gold,borderRadius:2}}/>
          <div><div style={{fontSize:16,fontWeight:700,color:txt}}>Xin chào, {student.name}!</div><div style={{fontSize:12,color:muted}}>Đề thi hôm nay được chọn ngẫu nhiên</div></div>
        </div>
        {[
          ["Thời gian","60 phút (không thể tạm dừng)"],
          ["Task 1",`${t1.code} · ${t1.type} · Tối thiểu 150 từ`],
          ["Task 2",`${t2.code} · Essay · Tối thiểu 250 từ`],
          ["Kết quả","Tra bằng SĐT sau khi giáo viên chấm"],
        ].map(([k,v])=>(
          <div key={k} style={{display:"flex",padding:"11px 0",borderBottom:`1px solid ${border}`}}>
            <span style={{width:100,color:muted,fontSize:12,flexShrink:0}}>{k}</span>
            <span style={{fontSize:13,color:txt}}>{v}</span>
          </div>
        ))}
        <div style={{background:"#FFF9E5",border:"1px solid #F0D070",borderRadius:8,padding:"11px 14px",margin:"16px 0",fontSize:12,color:"#7A5C00",lineHeight:1.6}}>
          ⚠ Đồng hồ bắt đầu ngay khi nhấn "Bắt đầu thi". Bài tự nộp khi hết giờ. Kết quả sẽ gửi về <b>{student.email}</b> sau khi giáo viên chấm.
        </div>
        <Btn onClick={onStart} style={{width:"100%",padding:"13px 0",fontSize:14}}>Bắt đầu thi →</Btn>
      </Card>
    </div>
  </div>;
}

// ─── STUDENT EXAM ─────────────────────────────────────────────────────────────
const MAX_VIOLATIONS = 3;

function StudentExam({student,t1,t2,t1Image,onSubmit}) {
  const [task,setTask]       = useState(1);
  const [a1,setA1]           = useState("");
  const [a2,setA2]           = useState("");
  const [timeLeft,setTimeLeft] = useState(3600);
  const [started,setStarted] = useState(false);   // fullscreen gate
  const [confirm,setConfirm] = useState(false);   // manual submit dialog
  const [violations,setViolations] = useState(0);
  const [warning,setWarning] = useState(null);     // {msg, countdown}
  const [autoCountdown,setAutoCountdown] = useState(null); // 3-2-1 before auto-submit
  const [fsSupported,setFsSupported] = useState(true);

  // refs so event callbacks always see latest values
  const a1Ref = useRef(""); useEffect(()=>{a1Ref.current=a1;},[a1]);
  const a2Ref = useRef(""); useEffect(()=>{a2Ref.current=a2;},[a2]);
  const violRef = useRef(0);
  const autoRef = useRef(null);

  // ── Enter fullscreen ──────────────────────────────────────────────
  const enterFullscreen = async () => {
    try {
      await document.documentElement.requestFullscreen();
    } catch {
      setFsSupported(false); // fullscreen unavailable (iframe / browser restriction)
    }
    setStarted(true);
  };

  // ── Register violation ────────────────────────────────────────────
  const registerViolation = (msg) => {
    violRef.current += 1;
    const v = violRef.current;
    setViolations(v);
    if (v >= MAX_VIOLATIONS) {
      // Start auto-submit countdown
      setWarning({msg, final: true});
      let cd = 5;
      setAutoCountdown(cd);
      autoRef.current = setInterval(() => {
        cd--;
        if (cd <= 0) {
          clearInterval(autoRef.current);
          onSubmit(a1Ref.current, a2Ref.current);
        } else {
          setAutoCountdown(cd);
        }
      }, 1000);
    } else {
      setWarning({msg, final: false, remaining: MAX_VIOLATIONS - v});
    }
  };

  // ── Monitor fullscreen changes ────────────────────────────────────
  useEffect(() => {
    if (!started || !fsSupported) return;
    const onFSChange = () => {
      if (!document.fullscreenElement) {
        registerViolation("Bạn đã thoát chế độ toàn màn hình!");
      }
    };
    document.addEventListener("fullscreenchange", onFSChange);
    return () => document.removeEventListener("fullscreenchange", onFSChange);
  }, [started, fsSupported]);

  // ── Monitor tab / window switch ───────────────────────────────────
  useEffect(() => {
    if (!started) return;
    const onVisibility = () => {
      if (document.hidden) registerViolation("Bạn đã chuyển sang tab hoặc cửa sổ khác!");
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [started]);

  // ── Countdown timer ───────────────────────────────────────────────
  useEffect(() => {
    if (!started) return;
    const id = setInterval(() => setTimeLeft(t => {
      if (t <= 1) { clearInterval(id); onSubmit(a1Ref.current, a2Ref.current); return 0; }
      return t - 1;
    }), 1000);
    return () => clearInterval(id);
  }, [started]);

  // ── Cleanup auto-submit interval on unmount ───────────────────────
  useEffect(() => () => { if (autoRef.current) clearInterval(autoRef.current); }, []);

  // ── Return to exam: re-enter fullscreen ──────────────────────────
  const returnToExam = () => {
    if (fsSupported && violRef.current < MAX_VIOLATIONS) {
      document.documentElement.requestFullscreen?.().catch(()=>{});
    }
    setWarning(null);
  };

  const w1=cw(a1), w2=cw(a2), warnTime=timeLeft<=600, dangerTime=timeLeft<=180;
  const timerColor = dangerTime?red : warnTime?orange : green;
  const violColor  = violations===0?green : violations===1?orange : red;

  // ════════════════════════════════════════════════════════════════
  // PRE-EXAM GATE — fullscreen prompt
  // ════════════════════════════════════════════════════════════════
  if (!started) return (
    <div style={{minHeight:"100vh",background:`linear-gradient(160deg,${navy} 0%,#003D82 60%,#005AB5 100%)`,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'Segoe UI',-apple-system,sans-serif",padding:20}}>
      <div style={{background:"rgba(255,255,255,0.07)",border:"1.5px solid rgba(255,255,255,0.15)",borderRadius:16,padding:"36px 40px",maxWidth:460,width:"100%",textAlign:"center"}}>
        <div style={{fontSize:40,marginBottom:14}}>🖥</div>
        <div style={{color:"#fff",fontSize:20,fontWeight:800,marginBottom:8}}>Chuẩn bị vào phòng thi</div>
        <div style={{color:"rgba(255,255,255,0.6)",fontSize:13,marginBottom:24,lineHeight:1.6}}>Bài thi yêu cầu chế độ toàn màn hình để đảm bảo tính nghiêm túc</div>
        <div style={{background:"rgba(0,0,0,0.25)",borderRadius:10,padding:"16px 20px",marginBottom:24,textAlign:"left"}}>
          {[
            ["🖥", "Toàn màn hình bắt buộc","Bài thi sẽ chiếm toàn bộ màn hình"],
            ["⚠️", `${MAX_VIOLATIONS} lần vi phạm = nộp bài tự động`,"Thoát màn hình hoặc chuyển tab đều bị tính"],
            ["✏️", "Nộp sớm bất cứ lúc nào","Nhấn nút Nộp bài ở góc trên phải"],
          ].map(([icon,title,sub])=>(
            <div key={title} style={{display:"flex",alignItems:"flex-start",gap:10,marginBottom:12}}>
              <span style={{fontSize:16,flexShrink:0}}>{icon}</span>
              <div><div style={{color:"#fff",fontSize:13,fontWeight:600}}>{title}</div><div style={{color:"rgba(255,255,255,0.5)",fontSize:11,marginTop:1}}>{sub}</div></div>
            </div>
          ))}
        </div>
        <button onClick={enterFullscreen} style={{width:"100%",background:gold,color:navy,border:"none",borderRadius:9,padding:"14px 0",fontSize:15,fontWeight:800,cursor:"pointer",letterSpacing:0.3}}>
          Vào chế độ thi toàn màn hình →
        </button>
        <div style={{color:"rgba(255,255,255,0.35)",fontSize:11,marginTop:12}}>
          {student.name} · {t1.code} + {t2.code}
        </div>
      </div>
    </div>
  );

  // ════════════════════════════════════════════════════════════════
  // VIOLATION WARNING OVERLAY
  // ════════════════════════════════════════════════════════════════
  const WarningOverlay = () => {
    if (!warning) return null;
    return (
      <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.82)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:9999,fontFamily:"'Segoe UI',-apple-system,sans-serif"}}>
        <div style={{background:white,borderRadius:14,padding:"32px 36px",maxWidth:420,width:"90%",textAlign:"center",border:`3px solid ${red}`}}>
          <div style={{fontSize:44,marginBottom:10}}>🚨</div>
          <div style={{fontSize:18,fontWeight:800,color:red,marginBottom:6}}>VI PHẠM QUY ĐỊNH THI</div>
          <div style={{fontSize:14,color:txt,marginBottom:16,lineHeight:1.6}}>{warning.msg}</div>

          {/* Violation dots */}
          <div style={{display:"flex",justifyContent:"center",gap:10,marginBottom:20}}>
            {Array.from({length:MAX_VIOLATIONS}).map((_,i)=>(
              <div key={i} style={{width:16,height:16,borderRadius:"50%",background:i<violations?red:"#E0E0E0",border:`2px solid ${i<violations?red:"#C0C0C0"}`}}/>
            ))}
          </div>

          {warning.final ? (
            <div>
              <div style={{background:redBg,border:`1px solid #F0AAAA`,borderRadius:9,padding:"14px 16px",marginBottom:18}}>
                <div style={{fontSize:13,color:red,fontWeight:700,marginBottom:4}}>Đã vi phạm {MAX_VIOLATIONS} lần — Bài sẽ tự động nộp sau:</div>
                <div style={{fontSize:44,fontWeight:900,color:red}}>{autoCountdown}</div>
              </div>
              <div style={{fontSize:12,color:muted}}>Bài làm của bạn vẫn được lưu đầy đủ.</div>
            </div>
          ) : (
            <div>
              <div style={{background:orangeBg,border:`1px solid #F5C890`,borderRadius:8,padding:"11px 14px",marginBottom:18,fontSize:12,color:orange,lineHeight:1.6}}>
                Còn <b>{warning.remaining}</b> lần vi phạm. Lần thứ {MAX_VIOLATIONS} bài sẽ tự động nộp.
              </div>
              <button onClick={returnToExam} style={{width:"100%",background:navy,color:"#fff",border:"none",borderRadius:8,padding:"13px 0",fontSize:14,fontWeight:700,cursor:"pointer"}}>
                🖥 Quay lại phòng thi (toàn màn hình)
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  // ════════════════════════════════════════════════════════════════
  // MAIN EXAM UI
  // ════════════════════════════════════════════════════════════════
  return (
    <div style={{height:"100vh",display:"flex",flexDirection:"column",fontFamily:"'Segoe UI',-apple-system,sans-serif"}}>
      <WarningOverlay/>

      {/* TOP BAR */}
      <div style={{background:navy,padding:"0 18px",display:"flex",alignItems:"center",justifyContent:"space-between",height:52,flexShrink:0}}>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          <div style={{width:28,height:28,background:gold,borderRadius:4,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:800,fontSize:11,color:navy}}>IW</div>
          <span style={{color:"#fff",fontWeight:700,fontSize:13}}>IELTS Writing Academic</span>
          <span style={{color:"rgba(255,255,255,0.35)",fontSize:11,marginLeft:4}}>· {student.name}</span>
        </div>

        <div style={{display:"flex",alignItems:"center",gap:18}}>
          {/* Violation indicator */}
          <div style={{display:"flex",alignItems:"center",gap:5}}>
            {Array.from({length:MAX_VIOLATIONS}).map((_,i)=>(
              <div key={i} title={i<violations?"Vi phạm":"Còn lại"} style={{width:10,height:10,borderRadius:"50%",background:i<violations?red:"rgba(255,255,255,0.2)",border:`1.5px solid ${i<violations?red:"rgba(255,255,255,0.35)"}`}}/>
            ))}
            <span style={{color:"rgba(255,255,255,0.45)",fontSize:10,marginLeft:2}}>vi phạm</span>
          </div>

          {/* Timer */}
          <div style={{textAlign:"center"}}>
            <div style={{fontSize:8,color:"rgba(255,255,255,0.4)",letterSpacing:1,textTransform:"uppercase"}}>Thời gian còn</div>
            <div style={{fontSize:20,fontWeight:800,color:timerColor,fontVariantNumeric:"tabular-nums"}}>{fmt(timeLeft)}</div>
          </div>

          {/* Submit button */}
          <Btn onClick={()=>setConfirm(true)} variant="gold" style={{padding:"7px 16px",fontSize:12}}>Nộp bài</Btn>
        </div>
      </div>

      {/* TASK TABS */}
      <div style={{background:white,borderBottom:`2px solid ${border}`,display:"flex",padding:"0 18px",flexShrink:0}}>
        {[1,2].map(t=>(
          <button key={t} onClick={()=>setTask(t)} style={{padding:"9px 18px",fontWeight:task===t?700:400,color:task===t?blue:muted,borderBottom:task===t?`3px solid ${blue}`:"3px solid transparent",background:"none",border:"none",cursor:"pointer",fontSize:12,marginBottom:-2}}>
            Task {t} · {t===1?`${t1.type} · Min 150 từ`:"Essay · Min 250 từ"}
            {t===1&&w1>0&&<span style={{marginLeft:5,fontSize:10,color:w1>=150?green:orange,fontWeight:600}}>{w1}T</span>}
            {t===2&&w2>0&&<span style={{marginLeft:5,fontSize:10,color:w2>=250?green:orange,fontWeight:600}}>{w2}T</span>}
          </button>
        ))}
      </div>

      {/* SPLIT PANE */}
      <div style={{display:"flex",flex:1,overflow:"hidden"}}>
        {/* Left: question */}
        <div style={{width:"43%",borderRight:`1px solid ${border}`,overflowY:"auto",background:white}}>
          <div style={{padding:18}}>
            <div style={{background:blueL,borderLeft:`3px solid ${blue}`,padding:"9px 13px",marginBottom:14,fontSize:11,color:blue,fontWeight:600}}>
              Task {task} — {task===1?`${t1.type} · ${t1.code}`:`Essay · ${t2.code}`}
            </div>
            <div style={{fontSize:13,color:txt,lineHeight:1.8,whiteSpace:"pre-line",marginBottom:18}}>{task===1?t1.prompt:t2.prompt}</div>
            {task===1&&(
              <div style={{background:"#F4F7FB",borderRadius:8,padding:14,border:`1px solid ${border}`}}>
                <div style={{fontSize:10,color:muted,marginBottom:8,fontWeight:600,letterSpacing:0.5}}>BIỂU ĐỒ / HÌNH ẢNH</div>
                {t1Image
                  ? <img src={t1Image} alt="Task 1 chart" style={{width:"100%",borderRadius:6,objectFit:"contain",maxHeight:260}}/>
                  : <DemoChart svgType={t1.svgType}/>
                }
              </div>
            )}
          </div>
        </div>

        {/* Right: answer */}
        <div style={{flex:1,display:"flex",flexDirection:"column",background:"#FAFBFD"}}>
          <div style={{padding:"9px 14px",background:white,borderBottom:`1px solid ${border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <span style={{fontSize:11,color:muted}}>Bài làm — Task {task}</span>
            <span style={{fontSize:11,fontWeight:600,color:task===1?(w1>=150?green:orange):(w2>=250?green:orange)}}>
              {task===1?w1:w2} từ{" "}
              {task===1?(w1<150?`(cần ${150-w1} từ nữa)`:""): (w2<250?`(cần ${250-w2} từ nữa)`:"")}
              {((task===1&&w1>=150)||(task===2&&w2>=250))?" ✓":""}
            </span>
          </div>
          <textarea
            placeholder={`Viết bài Task ${task} tại đây...`}
            value={task===1?a1:a2}
            onChange={e=>task===1?setA1(e.target.value):setA2(e.target.value)}
            style={{flex:1,border:"none",outline:"none",padding:18,fontSize:14,lineHeight:1.85,color:txt,resize:"none",background:"transparent",fontFamily:"inherit"}}
          />
          <div style={{padding:"9px 14px",background:white,borderTop:`1px solid ${border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <div style={{display:"flex",gap:8}}>
              {task===2&&<Btn onClick={()=>setTask(1)} variant="outline" style={{padding:"5px 12px",fontSize:11}}>← Task 1</Btn>}
              {task===1&&<Btn onClick={()=>setTask(2)} style={{padding:"5px 12px",fontSize:11}}>Task 2 →</Btn>}
            </div>
            <span style={{fontSize:10,color:light}}>T1: {w1}T · T2: {w2}T</span>
          </div>
        </div>
      </div>

      {/* CONFIRM SUBMIT DIALOG */}
      {confirm&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.55)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:9998}}>
          <Card style={{maxWidth:380,width:"90%"}}>
            <div style={{fontSize:16,fontWeight:700,color:txt,marginBottom:10}}>Xác nhận nộp bài sớm</div>
            <div style={{background:bg,borderRadius:8,padding:12,marginBottom:6,fontSize:12,lineHeight:1.8}}>
              <div>Task 1: <b style={{color:w1>=150?green:orange}}>{w1} từ</b>{w1<150&&<span style={{color:orange}}> ⚠ chưa đủ 150 từ</span>}</div>
              <div>Task 2: <b style={{color:w2>=250?green:orange}}>{w2} từ</b>{w2<250&&<span style={{color:orange}}> ⚠ chưa đủ 250 từ</span>}</div>
              <div style={{color:light,marginTop:4}}>Thời gian còn lại: <b style={{color:timerColor}}>{fmt(timeLeft)}</b></div>
            </div>
            <div style={{fontSize:11,color:muted,marginBottom:14,lineHeight:1.5}}>
              Sau khi nộp bài sẽ không thể chỉnh sửa. Bạn chắc chắn muốn nộp?
            </div>
            <div style={{display:"flex",gap:10}}>
              <Btn onClick={()=>setConfirm(false)} variant="outline" style={{flex:1}}>Tiếp tục làm</Btn>
              <Btn onClick={()=>onSubmit(a1,a2)} style={{flex:1}}>Nộp bài ngay</Btn>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

// ─── STUDENT SUBMITTED ────────────────────────────────────────────────────────
function StudentSubmitted({sub,onBack}) {
  return <div style={{minHeight:"100vh",background:bg,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'Segoe UI',-apple-system,sans-serif",padding:20}}>
    <Card style={{maxWidth:410,width:"100%",textAlign:"center"}}>
      <div style={{width:58,height:58,background:greenBg,borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 14px",fontSize:24,color:green}}>✓</div>
      <div style={{fontSize:18,fontWeight:700,color:txt,marginBottom:6}}>Nộp bài thành công!</div>
      <div style={{fontSize:13,color:muted,lineHeight:1.6,marginBottom:18}}>Bài đã gửi đến giáo viên. Kết quả sẽ sớm có.</div>
      <div style={{background:"#FFF9E5",border:"1px solid #F0D070",borderRadius:10,padding:"14px 16px",marginBottom:16}}>
        <div style={{fontSize:11,color:"#7A5C00",marginBottom:4,fontWeight:600}}>MÃ NỘP BÀI</div>
        <div style={{fontSize:28,fontWeight:800,color:navy,letterSpacing:3}}>{sub.subId}</div>
        <div style={{fontSize:11,color:muted,marginTop:4}}>Kết quả sẽ gửi tự động về <b>{sub.email}</b> khi giáo viên chấm xong</div>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1px 1fr",background:bg,borderRadius:8,marginBottom:18}}>
        <div style={{padding:"12px 0",textAlign:"center"}}><div style={{fontSize:22,fontWeight:800,color:navy}}>{sub.t1Words}</div><div style={{fontSize:10,color:muted}}>Task 1 từ</div></div>
        <div style={{background:border}}/>
        <div style={{padding:"12px 0",textAlign:"center"}}><div style={{fontSize:22,fontWeight:800,color:navy}}>{sub.t2Words}</div><div style={{fontSize:10,color:muted}}>Task 2 từ</div></div>
      </div>
      <Btn onClick={onBack} style={{width:"100%",padding:"12px 0"}}>Về trang chủ</Btn>
    </Card>
  </div>;
}

// ─── TEACHER LOGIN ────────────────────────────────────────────────────────────
function TeacherLogin({onDone}) {
  const [pw,setPw]=useState(""),[err,setErr]=useState(""),[show,setShow]=useState(false);
  const check=()=>{if(pw==="Giaovien6869"){onDone();}else{setErr("Mật khẩu không đúng.");setPw("");}};
  return <div style={{minHeight:"100vh",background:bg,display:"flex",flexDirection:"column",fontFamily:"'Segoe UI',-apple-system,sans-serif"}}>
    <Header title="IELTS WRITER" subtitle="Giáo viên · Đăng nhập"/>
    <div style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
      <Card style={{width:"100%",maxWidth:350}}>
        <div style={{textAlign:"center",marginBottom:22}}><div style={{fontSize:32,marginBottom:8}}>🔐</div><div style={{fontSize:16,fontWeight:700,color:txt}}>Đăng nhập Giáo viên</div></div>
        <div style={{marginBottom:14}}>
          <label style={{fontSize:12,color:muted,display:"block",marginBottom:5,fontWeight:500}}>Mật khẩu</label>
          <div style={{position:"relative"}}>
            <input type={show?"text":"password"} value={pw} onChange={e=>setPw(e.target.value)} placeholder="Nhập mật khẩu..."
              onKeyDown={e=>e.key==="Enter"&&check()}
              style={{width:"100%",padding:"10px 40px 10px 12px",border:`1px solid ${border}`,borderRadius:7,fontSize:13,outline:"none",color:txt,boxSizing:"border-box"}}/>
            <button onClick={()=>setShow(s=>!s)} style={{position:"absolute",right:10,top:"50%",transform:"translateY(-50%)",background:"none",border:"none",cursor:"pointer",fontSize:14,color:muted}}>{show?"🙈":"👁"}</button>
          </div>
        </div>
        {err&&<div style={{fontSize:12,color:red,background:redBg,padding:"8px 12px",borderRadius:7,marginBottom:12}}>{err}</div>}
        <Btn onClick={check} style={{width:"100%",padding:"12px 0"}}>Đăng nhập</Btn>
      </Card>
    </div>
  </div>;
}

// ─── TEACHER DASHBOARD ────────────────────────────────────────────────────────
function TeacherDashboard({subs,t1s,t2s,onNav,onBack}) {
  const pending=subs.filter(s=>s.status==="pending").length,graded=subs.filter(s=>s.status==="graded").length;
  const avg=graded===0?0:subs.filter(s=>s.t2Score).reduce((a,b)=>a+(b.t2Score||0),0)/graded;
  return <div style={{minHeight:"100vh",background:bg,fontFamily:"'Segoe UI',-apple-system,sans-serif"}}>
    <Header title="IELTS WRITER — Giáo viên" subtitle="Dashboard"
      action={<button onClick={onBack} style={{background:"none",border:"1px solid rgba(255,255,255,0.3)",borderRadius:5,padding:"5px 12px",color:"rgba(255,255,255,0.7)",fontSize:12,cursor:"pointer"}}>Đăng xuất</button>}/>
    <div style={{maxWidth:840,margin:"0 auto",padding:"22px 18px"}}>
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12,marginBottom:22}}>
        {[["Tổng bài nộp",subs.length,blue,"📄"],["Chờ chấm",pending,orange,"⏳"],["Đã chấm",graded,green,"✓"],["Điểm TB T2",graded?avg.toFixed(1):"—",purp,"★"]].map(([l,v,c,i])=>(
          <div key={l} style={{background:white,borderRadius:10,padding:"13px 15px",border:`1px solid ${border}`}}>
            <div style={{fontSize:18}}>{i}</div><div style={{fontSize:24,fontWeight:800,color:c,margin:"3px 0 2px"}}>{v}</div><div style={{fontSize:11,color:muted}}>{l}</div>
          </div>
        ))}
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:22}}>
        {[
          {nav:"submissions",icon:"📋",bg:blueL,title:"Bài nộp học sinh",sub:`${pending} bài chờ chấm`},
          {nav:"upload",icon:"➕",bg:purpBg,title:"Ngân hàng đề",sub:`Task 1: ${t1s.length} đề · Task 2: ${t2s.length} đề`},
        ].map(item=>(
          <button key={item.nav} onClick={()=>onNav(item.nav)} style={{background:white,border:`1px solid ${border}`,borderRadius:10,padding:"17px 19px",cursor:"pointer",textAlign:"left",display:"flex",alignItems:"center",gap:12}}
            onMouseEnter={e=>e.currentTarget.style.background=bg} onMouseLeave={e=>e.currentTarget.style.background=white}>
            <div style={{width:40,height:40,background:item.bg,borderRadius:8,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,flexShrink:0}}>{item.icon}</div>
            <div><div style={{fontWeight:700,color:txt,fontSize:13}}>{item.title}</div><div style={{fontSize:11,color:muted,marginTop:2}}>{item.sub}</div></div>
          </button>
        ))}
      </div>
      <Card style={{padding:"16px 18px"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
          <span style={{fontWeight:700,fontSize:14,color:txt}}>Bài nộp gần đây</span>
          {subs.length>4&&<button onClick={()=>onNav("submissions")} style={{background:"none",border:"none",color:blue,fontSize:12,cursor:"pointer"}}>Xem tất cả →</button>}
        </div>
        {subs.length===0
          ? <div style={{textAlign:"center",padding:"20px 0",color:muted,fontSize:13}}>Chưa có bài nộp nào.</div>
          : subs.slice(0,4).map((s,i)=>(
            <div key={s.subId} onClick={()=>onNav("review",s)} style={{padding:"11px 0",borderTop:i>0?`1px solid ${border}`:"none",display:"flex",alignItems:"center",gap:12,cursor:"pointer"}}
              onMouseEnter={e=>e.currentTarget.style.background=bg} onMouseLeave={e=>e.currentTarget.style.background=""}>
              <div style={{width:32,height:32,background:blueL,borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,fontWeight:700,color:blue,flexShrink:0}}>{s.name[0]}</div>
              <div style={{flex:1}}><div style={{fontWeight:600,fontSize:13,color:txt}}>{s.name}</div><div style={{fontSize:11,color:muted}}>T1: {s.t1Code} · T2: {s.t2Code} · {s.date}</div></div>
              <Badge status={s.status}/>
            </div>
          ))
        }
      </Card>
    </div>
  </div>;
}

// ─── TEACHER SUBMISSIONS ───────────────────────────────────────────────────────
function TeacherSubmissions({subs,onSelect,onBack}) {
  const [filter,setFilter]=useState("all");
  const list=filter==="all"?subs:subs.filter(s=>s.status===filter);
  return <div style={{minHeight:"100vh",background:bg,fontFamily:"'Segoe UI',-apple-system,sans-serif"}}>
    <Header title="Bài nộp học sinh" onBack={onBack}/>
    <div style={{maxWidth:860,margin:"0 auto",padding:"20px 18px"}}>
      <div style={{display:"flex",gap:8,marginBottom:14}}>
        {[["all",`Tất cả (${subs.length})`],["pending",`Chờ chấm (${subs.filter(s=>s.status==="pending").length})`],["graded",`Đã chấm (${subs.filter(s=>s.status==="graded").length})`]].map(([k,l])=>(
          <button key={k} onClick={()=>setFilter(k)} style={{padding:"6px 13px",borderRadius:20,border:`1px solid ${filter===k?blue:border}`,background:filter===k?blue:white,color:filter===k?white:muted,fontSize:12,fontWeight:filter===k?600:400,cursor:"pointer"}}>{l}</button>
        ))}
      </div>
      <Card style={{padding:0,overflow:"hidden"}}>
        <div style={{display:"grid",gridTemplateColumns:"minmax(0,2fr) 80px minmax(0,1fr) minmax(0,1fr) 55px 55px minmax(0,1fr)",padding:"8px 16px",background:bg,fontSize:11,fontWeight:600,color:muted,letterSpacing:0.4}}>
          <span>HỌC SINH</span><span>NGÀY</span><span>TASK 1</span><span>TASK 2</span><span>T1 TỪ</span><span>T2 TỪ</span><span>TRẠNG THÁI</span>
        </div>
        {list.length===0&&<div style={{textAlign:"center",padding:"26px 0",color:muted,fontSize:13}}>Không có bài nào.</div>}
        {list.map((s,i)=>(
          <div key={s.subId} onClick={()=>onSelect(s)} style={{display:"grid",gridTemplateColumns:"minmax(0,2fr) 80px minmax(0,1fr) minmax(0,1fr) 55px 55px minmax(0,1fr)",padding:"12px 16px",borderTop:`1px solid ${border}`,cursor:"pointer",alignItems:"center"}}
            onMouseEnter={e=>e.currentTarget.style.background=bg} onMouseLeave={e=>e.currentTarget.style.background=""}>
            <div style={{display:"flex",alignItems:"center",gap:8,minWidth:0}}>
              <div style={{width:28,height:28,background:blueL,borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:700,color:blue,flexShrink:0}}>{s.name[0]}</div>
              <div style={{minWidth:0}}><div style={{fontWeight:600,fontSize:13,color:txt,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{s.name}</div><div style={{fontSize:10,color:light}}>{s.subId}</div></div>
            </div>
            <span style={{fontSize:11,color:muted}}>{s.date}</span>
            <span style={{fontSize:11,color:muted,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{s.t1Code}</span>
            <span style={{fontSize:11,color:muted,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{s.t2Code}</span>
            <span style={{fontSize:12,fontWeight:600,color:s.t1Words>=150?green:orange}}>{s.t1Words}</span>
            <span style={{fontSize:12,fontWeight:600,color:s.t2Words>=250?green:orange}}>{s.t2Words}</span>
            <Badge status={s.status}/>
          </div>
        ))}
      </Card>
    </div>
  </div>;
}

// ─── TEACHER REVIEW ───────────────────────────────────────────────────────────
function TeacherReview({sub,t1Image,onSave,onBack}) {
  const [vt,setVt]=useState(1),[s1,setS1]=useState(sub.t1Score||""),[s2,setS2]=useState(sub.t2Score||""),[fb,setFb]=useState(sub.feedback||""),[saved,setSaved]=useState(false);
  const [emailStatus,setEmailStatus]=useState(null); // null | 'sending' | 'sent' | 'error' | 'fallback'

  const save=async()=>{
    await onSave({...sub,t1Score:parseFloat(s1)||null,t2Score:parseFloat(s2)||null,feedback:fb,status:"graded"});
    setSaved(true);setTimeout(()=>setSaved(false),2500);
  };

  const sendEmail=async()=>{
    setEmailStatus("sending");
    const result=await sendResultEmail({
      email:sub.email, name:sub.name, subId:sub.subId,
      t1Code:sub.t1Code, t1Score:s1||sub.t1Score,
      t2Code:sub.t2Code, t2Score:s2||sub.t2Score,
      feedback:fb||sub.feedback,
    });
    if(result.fallback){
      // EmailJS chưa cấu hình → mở mailto fallback
      const body=`Xin chào ${sub.name},\n\nBài thi IELTS Writing của bạn đã được chấm.\n\nMã bài: ${sub.subId}\nTask 1 (${sub.t1Code}): Band ${s1||sub.t1Score||"—"}\nTask 2 (${sub.t2Code}): Band ${s2||sub.t2Score||"—"}\n\nNhận xét:\n${fb||sub.feedback||"Không có nhận xét thêm."}\n\nTrân trọng,\nIELTS Writer Platform`;
      window.location.href=`mailto:${sub.email}?subject=Kết quả IELTS Writing - ${sub.name}&body=${encodeURIComponent(body)}`;
      setEmailStatus("fallback");
    } else if(result.ok){
      setEmailStatus("sent");
    } else {
      setEmailStatus("error");
    }
    setTimeout(()=>setEmailStatus(null),4000);
  };

  const emailStatusUI=()=>{
    if(!emailStatus)return null;
    const map={
      sending:{bg:"#EEF2F8",c:muted,msg:"Đang gửi email..."},
      sent:{bg:greenBg,c:green,msg:"✓ Email đã gửi thành công!"},
      error:{bg:redBg,c:red,msg:"Gửi thất bại. Kiểm tra cấu hình EmailJS."},
      fallback:{bg:orangeBg,c:orange,msg:"EmailJS chưa cấu hình — đã mở ứng dụng email của bạn."},
    };
    const s=map[emailStatus];
    return <div style={{fontSize:12,background:s.bg,color:s.c,padding:"9px 12px",borderRadius:7,marginTop:8,textAlign:"center"}}>{s.msg}</div>;
  };

  return <div style={{minHeight:"100vh",background:bg,fontFamily:"'Segoe UI',-apple-system,sans-serif"}}>
    <Header title={`Chấm bài: ${sub.name}`} subtitle={`T1: ${sub.t1Code} · T2: ${sub.t2Code} · ${sub.date} · ${sub.subId}`} onBack={onBack}/>
    <div style={{maxWidth:900,margin:"0 auto",padding:"20px 18px",display:"grid",gridTemplateColumns:"minmax(0,1fr) 270px",gap:16}}>
      <div>
        <div style={{background:white,borderRadius:12,border:`1px solid ${border}`,overflow:"hidden"}}>
          <div style={{display:"flex",borderBottom:`1px solid ${border}`}}>
            {[1,2].map(t=><button key={t} onClick={()=>setVt(t)} style={{padding:"10px 17px",fontWeight:vt===t?700:400,color:vt===t?blue:muted,borderBottom:vt===t?`2px solid ${blue}`:"2px solid transparent",background:"none",border:"none",cursor:"pointer",fontSize:12,marginBottom:-1}}>
              Task {t} · {t===1?`${sub.t1Words} từ · ${sub.t1Code}`:`${sub.t2Words} từ · ${sub.t2Code}`}
            </button>)}
          </div>
          <div style={{padding:20,fontSize:13.5,color:txt,lineHeight:1.9,minHeight:240,whiteSpace:"pre-wrap"}}>{vt===1?sub.t1Answer:sub.t2Answer}</div>
        </div>
        {vt===1&&t1Image&&<div style={{marginTop:12,background:white,borderRadius:10,border:`1px solid ${border}`,padding:14}}>
          <div style={{fontSize:11,color:muted,fontWeight:600,marginBottom:8}}>BIỂU ĐỒ TASK 1</div>
          <img src={t1Image} alt="chart" style={{width:"100%",borderRadius:6,objectFit:"contain",maxHeight:200}}/>
        </div>}
      </div>
      <div style={{display:"flex",flexDirection:"column",gap:13}}>

        {/* Student email info */}
        <div style={{background:blueL,border:`1px solid #B5D4F4`,borderRadius:10,padding:"12px 14px",display:"flex",alignItems:"center",gap:10}}>
          <div style={{fontSize:20}}>📧</div>
          <div><div style={{fontSize:12,color:"#0C447C",fontWeight:600}}>{sub.name}</div><div style={{fontSize:11,color:"#185FA5"}}>{sub.email}</div></div>
        </div>

        <Card>
          <div style={{fontWeight:700,fontSize:13,color:txt,marginBottom:13}}>Điểm số (thang 9.0)</div>
          {[["Task 1",s1,setS1],["Task 2",s2,setS2]].map(([l,v,s])=>(
            <div key={l} style={{marginBottom:12}}>
              <label style={{fontSize:12,color:muted,display:"block",marginBottom:4}}>{l}</label>
              <select value={v} onChange={e=>s(e.target.value)} style={{width:"100%",padding:"8px 10px",border:`1px solid ${border}`,borderRadius:7,fontSize:13,fontWeight:600,color:txt,outline:"none",background:white,boxSizing:"border-box"}}>
                <option value="">-- Chọn band --</option>
                {[4,4.5,5,5.5,6,6.5,7,7.5,8,8.5,9].map(v=><option key={v} value={v}>Band {v}</option>)}
              </select>
            </div>
          ))}
        </Card>

        <Card>
          <div style={{fontWeight:700,fontSize:13,color:txt,marginBottom:10}}>Nhận xét</div>
          <TextArea value={fb} onChange={setFb} placeholder="Điểm cần cải thiện, lời khuyên..." height={90}/>
          <div style={{display:"flex",flexDirection:"column",gap:8,marginTop:8}}>
            <Btn onClick={save} variant="green" style={{width:"100%",padding:"10px 0"}}>{saved?"✓ Đã lưu":"Lưu điểm & Nhận xét"}</Btn>
            <Btn onClick={sendEmail} disabled={emailStatus==="sending"} variant="purp" style={{width:"100%",padding:"10px 0"}}>
              {emailStatus==="sending"?"Đang gửi...":"📧 Gửi kết quả qua email"}
            </Btn>
            {emailStatusUI()}
            {!EJS_CONFIGURED&&<div style={{fontSize:10,color:light,textAlign:"center",lineHeight:1.5}}>Chưa cấu hình EmailJS → sẽ mở ứng dụng email của bạn. <a href="https://emailjs.com" target="_blank" style={{color:blue}}>Xem hướng dẫn</a></div>}
          </div>
        </Card>
      </div>
    </div>
  </div>;
}

// ─── TEACHER UPLOAD (TÁCH RIÊNG T1 / T2) ──────────────────────────────────────
function TeacherUpload({t1s,t2s,onSaveT1,onSaveT2,onBack}) {
  const [tab,setTab]=useState("t1");

  // Task 1 state
  const [t1Code,setT1Code]=useState(""),[t1Type,setT1Type]=useState("Bar Chart"),[t1Prompt,setT1Prompt]=useState(""),[t1Img,setT1Img]=useState(null),[t1ImgName,setT1ImgName]=useState(""),[aiLoading,setAiLoading]=useState(false),[t1Saved,setT1Saved]=useState(false),[t1Err,setT1Err]=useState("");
  const fileRef=useRef();

  // Task 2 state
  const [t2Code,setT2Code]=useState(""),[t2Prompt,setT2Prompt]=useState(""),[t2Saved,setT2Saved]=useState(false),[t2Err,setT2Err]=useState("");

  const handleImageUpload=async(e)=>{
    const file=e.target.files[0];
    if(!file)return;
    if(file.size>4*1024*1024){setT1Err("Ảnh quá lớn (tối đa 4MB). Vui lòng nén ảnh trước.");return;}
    setT1Err("");
    const reader=new FileReader();
    reader.onload=ev=>{setT1Img(ev.target.result);setT1ImgName(file.name);};
    reader.readAsDataURL(file);
  };

  const analyzeWithAI=async()=>{
    if(!t1Img){setT1Err("Vui lòng chọn ảnh trước.");return;}
    setAiLoading(true);setT1Err("");
    try {
      const b64=t1Img.split(",")[1],mt=t1Img.split(";")[0].split(":")[1];
      const res=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
        model:"claude-sonnet-4-20250514",max_tokens:600,
        messages:[{role:"user",content:[
          {type:"image",source:{type:"base64",media_type:mt,data:b64}},
          {type:"text",text:`This is an IELTS Academic Writing Task 1 chart or diagram. Do two things:
1. Identify the chart type (Bar Chart, Line Graph, Pie Chart, Table, Process Diagram, or Map).
2. Write a complete IELTS Task 1 question prompt for this image.

The prompt must follow this exact format:
- Start with: "You should spend about 20 minutes on this task."
- A blank line
- One sentence describing what the chart/graph shows (referencing specific data visible: countries, years, categories, units) — do NOT give away answers.
- A blank line
- "Summarise the information by selecting and reporting the main features, and make comparisons where relevant."
- A blank line
- "Write at least 150 words."

Return ONLY valid JSON: {"chartType": "Bar Chart", "prompt": "..."}`}
        ]}]})});
      const data=await res.json();
      const txt=data.content.map(c=>c.text||"").join("").replace(/```json|```/g,"").trim();
      const parsed=JSON.parse(txt);
      setT1Prompt(parsed.prompt||"");
      setT1Type(parsed.chartType||t1Type);
    } catch(e) { setT1Err("AI không phân tích được. Hãy nhập đề thủ công."); }
    setAiLoading(false);
  };

  const saveT1=async()=>{
    if(!t1Code.trim()||!t1Prompt.trim()){setT1Err("Vui lòng nhập mã đề và đề bài.");return;}
    setT1Err("");
    const id=`t1-${uid()}`;
    const obj={id,code:t1Code.trim(),type:t1Type,prompt:t1Prompt.trim(),hasImage:!!t1Img,svgType:t1Img?"upload":t1Type==="Bar Chart"?"bar":t1Type==="Line Graph"?"line":"pie"};
    await onSaveT1(obj,t1Img);
    setT1Code("");setT1Prompt("");setT1Img(null);setT1ImgName("");setT1Saved(true);
    setTimeout(()=>setT1Saved(false),2500);
  };

  const saveT2=async()=>{
    if(!t2Code.trim()||!t2Prompt.trim()){setT2Err("Vui lòng nhập mã đề và đề essay.");return;}
    setT2Err("");
    await onSaveT2({id:`t2-${uid()}`,code:t2Code.trim(),prompt:t2Prompt.trim()});
    setT2Code("");setT2Prompt("");setT2Saved(true);
    setTimeout(()=>setT2Saved(false),2500);
  };

  const tabStyle=(active)=>({padding:"10px 20px",fontWeight:active?700:400,color:active?blue:muted,borderBottom:active?`2px solid ${blue}`:"2px solid transparent",background:"none",border:"none",cursor:"pointer",fontSize:13,marginBottom:-1});

  return <div style={{minHeight:"100vh",background:bg,fontFamily:"'Segoe UI',-apple-system,sans-serif"}}>
    <Header title="Ngân hàng đề thi" onBack={onBack}/>
    <div style={{maxWidth:720,margin:"0 auto",padding:"22px 18px"}}>

      {/* Stats */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:20}}>
        {[["Task 1",t1s.length,blue,"Biểu đồ / Sơ đồ"],["Task 2",t2s.length,purp,"Essay / Discussion"]].map(([l,v,c,sub])=>(
          <div key={l} style={{background:white,border:`1px solid ${border}`,borderRadius:10,padding:"13px 16px",display:"flex",alignItems:"center",gap:12}}>
            <div style={{fontSize:24,fontWeight:800,color:c,minWidth:36}}>{v}</div>
            <div><div style={{fontWeight:600,fontSize:13,color:txt}}>{l} trong ngân hàng</div><div style={{fontSize:11,color:muted}}>{sub}</div></div>
          </div>
        ))}
      </div>

      <div style={{background:white,borderRadius:12,border:`1px solid ${border}`,overflow:"hidden"}}>
        {/* Tabs */}
        <div style={{display:"flex",borderBottom:`1px solid ${border}`,padding:"0 18px"}}>
          <button onClick={()=>setTab("t1")} style={tabStyle(tab==="t1")}>📊 Task 1 — Biểu đồ</button>
          <button onClick={()=>setTab("t2")} style={tabStyle(tab==="t2")}>📝 Task 2 — Essay</button>
        </div>

        <div style={{padding:22}}>
          {tab==="t1"?(
            <div>
              {/* Existing T1 list */}
              {t1s.length>0&&<div style={{marginBottom:18}}>
                <div style={{fontSize:12,color:muted,fontWeight:600,marginBottom:8}}>ĐÃ CÓ TRONG NGÂN HÀNG</div>
                <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
                  {t1s.map(q=><span key={q.id} style={{fontSize:11,background:blueL,color:blue,border:`1px solid #B5D4F4`,borderRadius:5,padding:"3px 9px",fontWeight:600}}>{q.code} · {q.type}</span>)}
                </div>
                <div style={{marginTop:8,padding:"10px 12px",background:"#F0F8FF",borderRadius:7,border:`1px solid #C0D8F0`,fontSize:12,color:blue}}>
                  💡 Học sinh sẽ nhận Task 1 và Task 2 được ghép ngẫu nhiên từ 2 ngân hàng độc lập — tạo ra <b>{t1s.length} × {"{T2}"}</b> tổ hợp đề khác nhau.
                </div>
              </div>}

              <div style={{fontSize:12,fontWeight:700,color:txt,marginBottom:14,paddingBottom:10,borderBottom:`1px solid ${border}`}}>THÊM TASK 1 MỚI</div>

              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:14}}>
                <div><FieldLabel>Mã đề Task 1</FieldLabel><input value={t1Code} onChange={e=>setT1Code(e.target.value)} placeholder="VD: T1-BAR-004" style={{width:"100%",padding:"9px 11px",border:`1px solid ${border}`,borderRadius:7,fontSize:13,outline:"none",color:txt,boxSizing:"border-box"}}/></div>
                <div><FieldLabel>Loại biểu đồ</FieldLabel>
                  <select value={t1Type} onChange={e=>setT1Type(e.target.value)} style={{width:"100%",padding:"9px 10px",border:`1px solid ${border}`,borderRadius:7,fontSize:13,outline:"none",background:white,color:txt,boxSizing:"border-box"}}>
                    {["Bar Chart","Line Graph","Pie Chart","Table","Process Diagram","Map"].map(t=><option key={t}>{t}</option>)}
                  </select>
                </div>
              </div>

              {/* Image upload zone */}
              <div style={{marginBottom:14}}>
                <FieldLabel>Ảnh biểu đồ / hình minh hoạ</FieldLabel>
                <div style={{border:`2px dashed ${t1Img?green:border}`,borderRadius:9,padding:"18px 16px",textAlign:"center",background:t1Img?greenBg:"#FAFCFE",cursor:"pointer"}} onClick={()=>fileRef.current.click()}>
                  {t1Img
                    ? <div><img src={t1Img} alt="preview" style={{maxHeight:140,maxWidth:"100%",borderRadius:6,objectFit:"contain",marginBottom:8}}/><div style={{fontSize:12,color:green,fontWeight:600}}>✓ {t1ImgName}</div><div style={{fontSize:11,color:muted,marginTop:2}}>Nhấn để đổi ảnh</div></div>
                    : <div><div style={{fontSize:28,marginBottom:6}}>🖼</div><div style={{fontSize:13,color:muted}}>Nhấn để chọn ảnh</div><div style={{fontSize:11,color:light,marginTop:3}}>PNG, JPG, JPEG · Tối đa 4MB</div></div>
                  }
                </div>
                <input ref={fileRef} type="file" accept="image/*" onChange={handleImageUpload} style={{display:"none"}}/>
              </div>

              {/* AI generate button */}
              <Btn onClick={analyzeWithAI} disabled={!t1Img||aiLoading} variant="purp" style={{width:"100%",padding:"11px 0",marginBottom:14}}>
                {aiLoading?<span style={{display:"flex",alignItems:"center",justifyContent:"center",gap:8}}><div style={{width:14,height:14,border:"2px solid rgba(255,255,255,0.4)",borderTopColor:"#fff",borderRadius:"50%",animation:"spin 0.7s linear infinite"}}/>AI đang phân tích ảnh...</span>:"✨ AI tự sinh đề từ ảnh"}
              </Btn>
              <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>

              {/* Prompt textarea */}
              <div style={{marginBottom:14}}>
                <FieldLabel>Đề bài Task 1 (AI sinh hoặc nhập tay)</FieldLabel>
                <TextArea value={t1Prompt} onChange={setT1Prompt} height={150}
                  placeholder={"You should spend about 20 minutes on this task.\n\nThe chart below shows...\n\nSummarise the information by selecting and reporting the main features, and make comparisons where relevant.\n\nWrite at least 150 words."}/>
              </div>

              {t1Err&&<div style={{fontSize:12,color:red,background:redBg,padding:"8px 12px",borderRadius:7,marginBottom:12}}>{t1Err}</div>}
              {t1Saved&&<div style={{fontSize:12,color:green,background:greenBg,padding:"8px 12px",borderRadius:7,marginBottom:12}}>✓ Đã lưu vào ngân hàng Task 1!</div>}
              <Btn onClick={saveT1} style={{width:"100%",padding:"12px 0",fontSize:14}}>Lưu Task 1</Btn>
            </div>
          ):(
            <div>
              {/* Existing T2 list */}
              {t2s.length>0&&<div style={{marginBottom:18}}>
                <div style={{fontSize:12,color:muted,fontWeight:600,marginBottom:8}}>ĐÃ CÓ TRONG NGÂN HÀNG</div>
                <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
                  {t2s.map(q=><span key={q.id} style={{fontSize:11,background:purpBg,color:purp,border:`1px solid #C5B5F0`,borderRadius:5,padding:"3px 9px",fontWeight:600}}>{q.code}</span>)}
                </div>
              </div>}

              <div style={{fontSize:12,fontWeight:700,color:txt,marginBottom:14,paddingBottom:10,borderBottom:`1px solid ${border}`}}>THÊM TASK 2 MỚI</div>

              <div style={{marginBottom:14}}>
                <FieldLabel>Mã đề Task 2</FieldLabel>
                <input value={t2Code} onChange={e=>setT2Code(e.target.value)} placeholder="VD: T2-TECH-004"
                  style={{width:"100%",padding:"9px 11px",border:`1px solid ${border}`,borderRadius:7,fontSize:13,outline:"none",color:txt,boxSizing:"border-box"}}/>
              </div>
              <div style={{marginBottom:14}}>
                <FieldLabel>Đề essay (Task 2)</FieldLabel>
                <TextArea value={t2Prompt} onChange={setT2Prompt} height={200}
                  placeholder={"You should spend about 40 minutes on this task.\n\nWrite about the following topic:\n\n[Nội dung đề bài...]\n\nDiscuss both these views and give your own opinion.\n\nGive reasons for your answer and include any relevant examples from your own knowledge or experience.\n\nWrite at least 250 words."}/>
              </div>
              {t2Err&&<div style={{fontSize:12,color:red,background:redBg,padding:"8px 12px",borderRadius:7,marginBottom:12}}>{t2Err}</div>}
              {t2Saved&&<div style={{fontSize:12,color:green,background:greenBg,padding:"8px 12px",borderRadius:7,marginBottom:12}}>✓ Đã lưu vào ngân hàng Task 2!</div>}
              <Btn onClick={saveT2} variant="purp" style={{width:"100%",padding:"12px 0",fontSize:14}}>Lưu Task 2</Btn>
            </div>
          )}
        </div>
      </div>
    </div>
  </div>;
}

// ─── ROOT ─────────────────────────────────────────────────────────────────────
export default function App() {
  const [mode,setMode]=useState(null);
  const [sScreen,setSScreen]=useState("login");
  const [tScreen,setTScreen]=useState("login");
  const [student,setStudent]=useState(null);
  const [examT1,setExamT1]=useState(null);
  const [examT2,setExamT2]=useState(null);
  const [examT1Img,setExamT1Img]=useState(null);
  const [subs,setSubs]=useState([]);
  const [t1s,setT1s]=useState([]);
  const [t2s,setT2s]=useState([]);
  const [selSub,setSelSub]=useState(null);
  const [selSubImg,setSelSubImg]=useState(null);
  const [submittedSub,setSubmittedSub]=useState(null);
  const [loading,setLoading]=useState(true);

  useEffect(()=>{init();},[]);

  const init=async()=>{
    setLoading(true);
    let saved1=await db.get("ielts:t1s")||[];
    let saved2=await db.get("ielts:t2s")||[];
    if(saved1.length===0){saved1=DEFAULT_T1;await db.set("ielts:t1s",saved1);}
    if(saved2.length===0){saved2=DEFAULT_T2;await db.set("ielts:t2s",saved2);}
    setT1s(saved1);setT2s(saved2);
    setSubs(await db.get("ielts:subs")||[]);
    setLoading(false);
  };

  const startExam=async(info)=>{
    setStudent(info);
    const t1=t1s[Math.floor(Math.random()*t1s.length)];
    const t2=t2s[Math.floor(Math.random()*t2s.length)];
    setExamT1(t1);setExamT2(t2);
    const img=t1.hasImage?await db.get(`ielts:img:${t1.id}`):null;
    setExamT1Img(img);
    setSScreen("welcome");
  };

  const handleSubmit=async(a1,a2)=>{
    const sub={subId:uid(),name:student.name,email:student.email,t1Id:examT1.id,t1Code:examT1.code,t2Id:examT2.id,t2Code:examT2.code,date:today(),t1Answer:a1,t2Answer:a2,t1Words:cw(a1),t2Words:cw(a2),status:"pending",t1Score:null,t2Score:null,feedback:"",submittedAt:new Date().toISOString()};
    const updated=[sub,...subs];
    await db.set("ielts:subs",updated);setSubs(updated);setSubmittedSub(sub);setSScreen("submitted");
  };

  const handleSaveGrade=async(updated)=>{
    const list=subs.map(s=>s.subId===updated.subId?updated:s);
    await db.set("ielts:subs",list);setSubs(list);setSelSub(updated);
  };

  const handleSaveT1=async(q,img)=>{
    const list=[...t1s,q];
    await db.set("ielts:t1s",list);setT1s(list);
    if(img)await db.set(`ielts:img:${q.id}`,img);
  };

  const handleSaveT2=async(q)=>{
    const list=[...t2s,q];
    await db.set("ielts:t2s",list);setT2s(list);
  };

  const navTeacher=async(screen,sub=null)=>{
    if(sub){
      setSelSub(sub);
      const img=sub.t1Id&&t1s.find(t=>t.id===sub.t1Id)?.hasImage?await db.get(`ielts:img:${sub.t1Id}`):null;
      setSelSubImg(img);
    }
    setTScreen(screen);
  };

  if(loading) return <div style={{minHeight:"100vh",background:"#EAECF5",display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'Segoe UI',sans-serif"}}><Spinner/></div>;

  // Entry point: IDP-style student login — lock icon top-right opens teacher mode
  if(!mode||(mode==="student"&&sScreen==="login"))
    return <StudentLogin
      onDone={info=>{setMode("student");startExam(info);}}
      onTeacherMode={()=>{setMode("teacher");setTScreen("login");}}/>;

  if(mode==="student"){
    if(sScreen==="welcome"&&examT1&&examT2) return <StudentWelcome student={student} t1={examT1} t2={examT2} onStart={()=>setSScreen("exam")}/>;
    if(sScreen==="exam") return <StudentExam student={student} t1={examT1} t2={examT2} t1Image={examT1Img} onSubmit={handleSubmit}/>;
    if(sScreen==="submitted") return <StudentSubmitted sub={submittedSub} onBack={()=>{setMode(null);setSScreen("login");}}/>;
  }

  if(mode==="teacher"){
    if(tScreen==="login") return <TeacherLogin onDone={()=>setTScreen("dashboard")}/>;
    if(tScreen==="dashboard") return <TeacherDashboard subs={subs} t1s={t1s} t2s={t2s} onNav={navTeacher} onBack={()=>{setMode(null);setSScreen("login");}}/>;
    if(tScreen==="submissions") return <TeacherSubmissions subs={subs} onSelect={s=>navTeacher("review",s)} onBack={()=>setTScreen("dashboard")}/>;
    if(tScreen==="review") return <TeacherReview sub={selSub} t1Image={selSubImg} onSave={handleSaveGrade} onBack={()=>setTScreen("submissions")}/>;
    if(tScreen==="upload") return <TeacherUpload t1s={t1s} t2s={t2s} onSaveT1={handleSaveT1} onSaveT2={handleSaveT2} onBack={()=>setTScreen("dashboard")}/>;
  }

  return null;
}
