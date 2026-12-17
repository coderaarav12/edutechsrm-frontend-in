"use client"

import { useEffect, useRef, useState } from "react"
import { Loader2, CheckCircle2, ArrowRight, ExternalLink, RefreshCw } from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import { useTheme } from "@/lib/theme-context"
import { matchesPreview, messages, scale, validForm, type Answers, type FeedbackForm, type Round, type Preview } from "@/lib/course-feedback"
import { PageTitle } from "./page-title"
import styles from "./course-feedback.module.css"

const actions = {
  forms:"Checking available feedback rounds…", status:"Checking submission status…",
  open:"Opening the form and loading subjects…", preview:"Verifying answers with Academia…",
  submit:"Submitting the reviewed form…", close:"Closing the feedback form…",
}
type Action = keyof typeof actions
type Stage = "start"|"auth"|"fill"|"review"|"done"|"next"|"uncertain"
const academia="https://academia.srmist.edu.in/#Course_Feedback"

type Responses = {
  forms: {status:string;forms:Round[]}
  status: {status:string}
  open: FeedbackForm
  preview: Preview
  submit: {submitted:boolean;nextStatus:string;nextForm?:FeedbackForm}
  close: {closed:boolean}
}

async function request<A extends Action>(token:string,action:A,body:object={}) {
  const res=await fetch("/api/course-feedback/"+action,{
    method:"POST",cache:"no-store",credentials:"same-origin",keepalive:action==="close",
    headers:{"Content-Type":"application/json","x-access-token":token},body:JSON.stringify(body),
  })
  const result=await res.json() as Responses[A] & {error?:string}
  if(!res.ok || result.error)throw Error(result.error||"service_unavailable")
  return result
}

type Props = { onReturn:()=>void }
export function CourseFeedback({onReturn}:Props){
  const {token,user}=useAuth()
  return token ? <FeedbackSession key={token} token={token} email={user?.email} onReturn={onReturn}/> : null
}

function FeedbackSession({token,email,onReturn}:Props & {token:string;email?:string}){
  const {theme}=useTheme()
  const [stage,setStage]=useState<Stage>("start")
  const [rounds,setRounds]=useState<Round[]>([])
  const [form,setForm]=useState<FeedbackForm>()
  const [busy,setBusy]=useState<Action>()
  const [error,setError]=useState("")
  const [notice,setNotice]=useState("")
  const [overall,setOverall]=useState("")
  const [ratings,setRatings]=useState<Answers>({})
  const [comments,setComments]=useState<Answers>({})
  const [nil,setNil]=useState(false)
  const [review,setReview]=useState("")
  const [confirmed,setConfirmed]=useState(false)
  const [netId,setNetId]=useState(email?.split("@")[0]||"")
  const password=useRef<HTMLInputElement>(null)
  const active=useRef(false)
  const locked=useRef(false)
  const mounted=useRef(false)
  useEffect(()=>{
    try {
      if(!email)setNetId(localStorage.getItem("edutechsrm_netid")||"")
    }catch{}
  },[email])
  useEffect(()=>{
    mounted.current=true
    return ()=>{
      mounted.current=false
      if(active.current && !locked.current)void request(token,"close").catch(()=>{})
    }
  },[token])

  function loadForm(next:FeedbackForm,restore=false){
    if(!validForm(next))throw Error("form_unavailable")
    // Reopening creates new IDs. Restore only an identical ordered set of subjects.
    const same=restore && form && form.year===next.year && form.round===next.round &&
      form.courses.length===next.courses.length && form.courses.every((c,i)=>
        c.section===next.courses[i].section && c.course===next.courses[i].course && c.questionCount===next.courses[i].questionCount)
    const rekey=(values:Answers)=>Object.fromEntries(next.courses.map((c,i)=>[c.id,values[form!.courses[i].id]||""]))
    setRatings(same?rekey(ratings):{})
    setComments(same?rekey(comments):{})
    if(!same){setOverall("");setNil(false)}
    setConfirmed(false);setReview("");setForm(next)
    setStage("fill")
  }

  const rows=form?.courses||[]
  const finalComments=Object.fromEntries(rows.map(c=>[c.id,comments[c.id]?.trim()||(nil?"Nil":"")]))
  const complete=rows.filter(c=>scale.includes(ratings[c.id]) && finalComments[c.id]).length
  const groups=["Theory","Practical"].map(section=>({section,items:rows.filter(c=>c.section===section)}))
  const editing=stage==="fill"

  async function run(action:Action){
    if(locked.current)return
    if(action==="submit" && (!confirmed || !review || stage!=="review"))return
    locked.current=true
    setBusy(action);setError("");setNotice("")
    try{
      if(action==="forms"){
        setRounds([])
        const result=await request(token,"forms")
        const list:Round[]=Array.isArray(result.forms)?result.forms:[]
        setRounds(list)
        let status=result.status
        if(!list.length && status==="unknown"){
          setBusy("status")
          status=(await request(token,"status")).status
        }
        if(status==="submitted" || (list.length && list.every(f=>f.status==="submitted"))){
          setStage("done");setNotice("You’re all caught up. All available rounds are complete.")
        }else if(list.some(f=>f.status==="draft") && !list.some(f=>f.status==="editable")){
          setError(messages.already_filled)
        }else{
          if(!list.length)setNotice(status==="editable"?"A feedback form is available.":"Academia did not report a clear status. You can check by opening the form.")
          setStage("auth")
        }
      }else if(action==="open"){
        const secret=password.current!.value
        password.current!.value=""
        const username=netId.trim().toLowerCase().split("@")[0]+"@srmist.edu.in"
        const next=await request(token,"open",{username,password:secret})
        active.current=true
        loadForm(next,true)
      }else if(action==="preview" && form){
        const result=await request(token,"preview",{rating:overall||null,ratings,comments:finalComments})
        if(!matchesPreview(form,ratings,finalComments,result))throw Error("preview_mismatch")
        setReview(result.review);setConfirmed(false);setStage("review")
      }else if(action==="close"){
        await request(token,"close")
        active.current=false
        setReview("");setConfirmed(false);setStage("auth")
        setNotice("Editing requires reopening the form. Your answers will be restored if the subjects match.")
      }else if(action==="submit" && form){
        const result=await request(token,"submit",{confirm:true,review})
        if(result.submitted!==true)throw Error("check_academia_before_retry")
        active.current=false
        setRounds([]);setReview("");setConfirmed(false)
        const sent="Feedback "+form.round+" for "+form.year+" was submitted."
        if(result.nextStatus==="available" && result.nextForm && validForm(result.nextForm)){
          active.current=true
          loadForm(result.nextForm);setStage("next");setNotice(sent)
        }else{
          setForm(undefined);setStage("done")
          setNotice(sent+(result.nextStatus==="completed"?" All available rounds are complete.":" Check Academia for further rounds."))
        }
      }
    }catch(e){
      const code=e instanceof Error?e.message:""
      if(action==="submit"){
        active.current=false
        setStage("uncertain");setReview("");setConfirmed(false)
        setError(["form_changed_reopen","confirmed_preview_required","session_expired"].includes(code)?messages[code]:messages.check_academia_before_retry)
      }else if(action==="open" && code==="already_submitted"){
        setRounds([]);setForm(undefined);setStage("done")
        setNotice("This feedback was already submitted. Check the status again for other rounds.")
      }else if(action==="open" && code==="already_filled"){
        setStage("start");setError(messages.already_filled)
      }else{
        setError(messages[code]||messages.service_unavailable)
        if(action==="preview" && !["choose_one_rating_and_comment_per_row","invalid_size"].includes(code) || action==="close" || (action==="open" && active.current)){
          if(active.current)await request(token,"close").catch(()=>{})
          active.current=false
          setStage("auth");setReview("")
        }
      }
    }finally{
      locked.current=false
      setBusy(undefined)
      if(!mounted.current && active.current)void request(token,"close").catch(()=>{})
    }
  }

  useEffect(()=>{
    if(stage!=="start")window.scrollTo({top:0,behavior:"instant"})
  },[stage])
  const ratingPicker=(name:string,value:string,choose:(rating:string)=>void)=>(
    <div className={styles.scale} role="group" aria-label={name}>
      {scale.map(r=><button key={r} type="button" disabled={!!busy} aria-pressed={value===r} onClick={()=>choose(r)}>{r}</button>)}
    </div>
  )
  const done=stage==="done"
  const opener=stage==="start"||done
  const external=<a href={academia} target="_blank" rel="noopener noreferrer" className={styles.link}>Open Academia <ExternalLink size={14}/></a>
  return <section className={styles.root} data-paper={theme.mode==="poster"} aria-busy={!!busy}>
    <header className="section-intro">
      <PageTitle page="feedback" label="Academia">Course <em>feedback</em></PageTitle>
    </header>
    {!done && stage!=="uncertain" && <ol className={styles.steps}>
      {["Connect","Rate courses","Review"].map((step,i)=><li key={step} aria-current={i===(editing||stage==="next"?1:stage==="review"?2:0)?"step":undefined}>0{i+1} / {step}</li>)}
    </ol>}
    {opener ? <div className={styles.intro}>
      <div>
        <h2>{done?"Feedback submitted":"Check available forms"}</h2>
        <p className={styles.summary}>{done?notice:"Use your Academia account to find pending feedback for theory and practical courses."}</p>
        {done && rounds.map(r=><div className={styles.receipt} key={r.year+r.round}>
          <span>{r.year} · Feedback {r.round}</span><CheckCircle2 size={17}/>
        </div>)}
        {error && <p className={styles.error} role="alert">{error}</p>}
      </div>
      <div className={styles.copy}>
        {done && <button data-action="primary" className={styles.primary} onClick={onReturn}>Return to Academics <ArrowRight size={19}/></button>}
        <button data-action={done?undefined:"primary"} className={done?styles.recheck:styles.primary} disabled={!!busy} onClick={()=>run("forms")}>
          {busy?<><Loader2 className="animate-spin" size={17}/>{actions[busy]}</>:done?<><RefreshCw size={15}/>Check status again</>:<>Connect to Academia <ArrowRight size={19}/></>}
        </button>
        {!done && <p className={styles.hint}>You’ll review your answers before submitting.</p>}
        {error && external}
      </div>
    </div>:<>
    {stage==="review" && <h2>Review your answers</h2>}
    {notice && <p className={styles.notice} role="status">{notice}</p>}
    {error && <p className={styles.error} role="alert">{error}</p>}
    {busy && <div role="status" className={styles.notice}><Loader2 className="inline animate-spin mr-2" size={17}/>{actions[busy]}</div>}
    {rounds.length>0 && !form && <div className={styles.card}>
      <h2>Feedback rounds</h2>
      {rounds.map(r=><div className={styles.row} key={r.year+r.round}>
        <span>{r.year} · Feedback {r.round}</span><strong>{r.status==="submitted"?"Submitted":r.status==="draft"?"Draft in Academia":"Available"}</strong>
      </div>)}
    </div>}
    {stage==="uncertain" && <button className={styles.secondary} disabled={!!busy} onClick={()=>run("forms")}>Check status again</button>}
    {stage==="auth" && <form className={styles.card} onSubmit={e=>{e.preventDefault();void run("open")}} autoComplete="off">
      <h2>Confirm your account</h2>
      <p className={styles.muted}>Sign in again with your current Academia account to edit feedback. Your password won’t be saved.</p>
      <div className={styles.grid}>
        <label>SRM NetID or email<input required value={netId} onChange={e=>setNetId(e.target.value)} autoCapitalize="none" autoComplete="off"/></label>
        <label>Academia password<input ref={password} type="password" required autoComplete="off" /></label>
      </div>
      <button data-action="primary" className={styles.primary} disabled={!!busy}>Open feedback form <ArrowRight size={17}/></button>
    </form>}
    {form && (editing||stage==="review"||stage==="next") && <>
      <div data-surface="form" className={styles.sheet}>
        <div className={styles.row}><p className={styles.kicker}>Round {form.round}</p><span>{form.year}</span></div>
        <p className={styles.muted}>{rows.length} subjects · {groups[0].items.length} theory · {groups[1].items.length} practical</p>
        {stage==="next" && groups.map(g=>g.items.length>0 && <p key={g.section}><strong>{g.section}</strong> · {g.items.map(c=>c.course).join(", ")}</p>)}
        {stage==="next" && <button data-action="primary" className={styles.primary} onClick={()=>{setNotice("");setStage("fill")}}>Start feedback {form.round}</button>}
        {editing && <>
          <h2>Rate all courses</h2>
          <p className={styles.muted}>Applies to every question in every course. Adjust each course below.</p>
          {ratingPicker("Rate all courses",rows.every(c=>ratings[c.id]===overall)?overall:"",rating=>{
            setOverall(rating)
            setRatings(Object.fromEntries(rows.map(c=>[c.id,rating])))
          })}
          <label className={styles.check}><input type="checkbox" checked={nil} disabled={!!busy} onChange={e=>setNil(e.target.checked)}/>Use “Nil” for blank comments</label>
          <progress max={rows.length} value={complete} aria-label="Completed subjects" />
          <p className={styles.muted}>{complete} of {rows.length} subjects ready</p>
        </>}
        {stage==="review" && <p className={styles.kicker}><CheckCircle2 className="inline mr-1" size={16}/> Answers verified</p>}
      </div>
      {stage!=="next" && groups.map(({section,items})=>items.length>0 && <div className={styles.group} key={section}>
        <h2>{section} <small>{String(items.length).padStart(2,"0")}</small></h2>
        {items.map(c=><div className={styles.subject} key={c.id}>
          <div className={styles.row}><h3>{c.course}</h3><span className={styles.muted}>{c.questionCount} questions</span></div>
          {editing?<div className={styles.responses}>
            {ratingPicker(c.course+" "+section,ratings[c.id]||"",rating=>setRatings({...ratings,[c.id]:rating}))}
            <label>Comment<textarea rows={1} maxLength={500} disabled={!!busy} placeholder={nil?"Nil":"Add your feedback"} value={comments[c.id]||""} onChange={e=>setComments({...comments,[c.id]:e.target.value})}/></label>
          </div>:<div className={styles.answer}><strong>{ratings[c.id]}</strong><span className="whitespace-pre-wrap">{finalComments[c.id]}</span></div>}
        </div>)}
      </div>)}
      {editing && <button data-action="primary" className={styles.primary} disabled={!!busy || complete!==rows.length} onClick={()=>run("preview")}>Review answers <ArrowRight size={17}/></button>}
      {stage==="review" && <div className={styles.card}>
        <label className={styles.check}><input type="checkbox" checked={confirmed} disabled={!!busy} onChange={e=>setConfirmed(e.target.checked)}/>I reviewed all {rows.length} subjects and confirm submission of feedback {form.round} to Academia.</label>
        <div className={styles.actions}>
          <button className={styles.secondary} disabled={!!busy} onClick={()=>run("close")}>Edit answers</button>
          <button data-action="primary" className={styles.primary} disabled={!!busy||!confirmed} onClick={()=>run("submit")}>Submit feedback</button>
        </div>
      </div>}
    </>}
    {busy && (editing || stage==="review") && <p className={styles.muted}>{actions[busy]}</p>}
    {error && (editing||stage==="review") && <p className={styles.error}>{error}</p>}
    {external}
    </>}
  </section>
}
