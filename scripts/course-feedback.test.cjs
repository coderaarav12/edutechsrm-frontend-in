// Run from the web project root with node --test scripts/course-feedback.test.cjs
const test = require("node:test")
const assert = require("node:assert/strict")
const { NextRequest } = require("next/server")
const { buildSync } = require("esbuild")

function load(entry) {
  const code = buildSync({ entryPoints:[entry], bundle:true, platform:"node", packages:"external", write:false,
    define:{"process.env.SRM_BACKEND_URL":JSON.stringify("https://academia-worker.invalid")} }).outputFiles[0].text
  const mod = { exports:{} }
  new Function("module","exports","require",code)(mod,mod.exports,require)
  return mod.exports
}
const {matchesPreview,validForm,scale} = load("lib/course-feedback.ts")
const {POST} = load("app/api/course-feedback/[action]/route.ts")
const form = {year:"AY2026-27-ODD", round:"1", ratings:scale,heldCommentId:"second",courses:[
  {id:"first",section:"Theory",course:"CS101",questionCount:6},
  {id:"second",section:"Practical",course:"CS101",questionCount:5},
]}
test("Review requires every rating, distinct ID, question count and the separately held comment",()=>{
  assert(validForm(form))
  const ratings={first:"Good",second:"Excellent"},comments={first:"Nil",second:"More lab time"}
  const review={review:"test",submitted:false,heldDraft:comments.second,courses:form.courses.map(c=>({
    ...c,held:c.id==="second",rating:ratings[c.id],comment:c.id==="second"?"":comments.first
  }))}
  const match=r=>matchesPreview(form,ratings,comments,r)
  assert(match(review))
  assert(!match({...review,heldDraft:"Nil"}))
  assert(!match({...review,courses:review.courses.slice(1)}))
  for(const patch of [{id:"second"},{section:"Practical"},{rating:"Average"},{comment:"changed"},{questionCount:2}]){
    assert(!match({...review,courses:[{...review.courses[0],...patch},review.courses[1]]}))
  }
})

test("Next route isolates Worker credentials and requires the current explicit confirmation",async t=>{
  const token="a".repeat(64)+"."+"b".repeat(64), previewId="d".repeat(48)
  const origin="https://edutechsrm.in"
  let count=0,cookie=""
  t.mock.method(globalThis,"fetch",async(url,init)=>{
    assert(url.startsWith("https://academia-worker.invalid/api/course-feedback/"))
    assert.equal(init.headers.origin,undefined)
    assert.equal(init.headers["x-access-token"],"mock")
    count++
    const action=url.split("/").pop()
    if(action==="open")return Response.json({...form,token})
    assert.equal(init.headers.authorization,"Bearer "+token)
    if(action==="preview")return Response.json({previewId,submitted:false})
    if(action==="submit"){
      assert.deepEqual(JSON.parse(init.body),{confirm:true,previewId})
      return Response.json({submitted:true,nextStatus:"completed"})
    }
    throw Error("unexpected request")
  })
  async function post(action,data={},source=origin){
    const request=new NextRequest(origin+"/api/course-feedback/"+action,{
      method:"POST",headers:{origin:source,"Content-Type":"application/json","x-access-token":"mock",cookie},body:JSON.stringify(data),
    })
    return POST(request,{params:Promise.resolve({action})})
  }
  assert.equal((await post("open",{},"https://example.com")).status,403)
  assert.equal((await post("submit",{confirm:true})).status,401)
  const open=await post("open")
  assert.equal(open.status,200)
  assert(!JSON.stringify(await open.json()).includes(token))
  assert.match(open.headers.get("set-cookie"),/HttpOnly/i)
  cookie=open.headers.get("set-cookie").split(";")[0]
  const preview=await post("preview")
  const result=await preview.json()
  assert(!result.previewId && result.review)
  cookie=preview.headers.get("set-cookie").split(";")[0]
  assert.equal((await post("submit",{confirm:true,review:"stale"})).status,409)
  assert.equal((await post("submit",{review:result.review})).status,409)
  assert.equal(count,2)
  const submitted=await post("submit",{confirm:true,review:result.review})
  assert.equal(submitted.status,200)
  assert.match(submitted.headers.get("set-cookie"),/Max-Age=0/i)
  assert.equal(count,3)
})

test("Worker fetch rejects redirects without sending credentials to a second host",async t=>{
  const {fetchDirect}=load("lib/fetch-direct.ts")
  const mock=t.mock.method(globalThis,"fetch",async(url,init)=>{
    assert.equal(init.redirect,"manual")
    return Response.redirect("https://other.invalid/",307)
  })
  await assert.rejects(fetchDirect("https://academia-worker.invalid/api/login",{method:"POST"}),/Unexpected upstream redirect/)
  assert.equal(mock.mock.calls.length,1)
})
