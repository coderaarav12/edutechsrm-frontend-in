const test = require("node:test")
const assert = require("node:assert/strict")
const { buildSync } = require("esbuild")
const code = buildSync({entryPoints:["lib/class-record.ts"],bundle:true,platform:"node",write:false}).outputFiles[0].text
const mod = {exports:{}}
new Function("module","exports",code)(mod,mod.exports)
const {classRecord} = mod.exports
const subject={code:"CS201",slot:"P7",type:"Lab Based Theory"}
const attendance=[
  {code:"CS201",category:"Theory",slot:"A",attended:9,total:10},
  {code:"cs201 ",category:"Practical",slot:"P7",attended:7,total:10},
]
const marks=["Theory","Practical"].map((courseType,i)=>({code:"CS201",courseType,total:18-i,maxTotal:20}))

test("Theory and practical share a code but keep separate scores and attendance",()=>{
  const lab=classRecord(subject,attendance,marks)
  assert.equal(lab.attended,7)
  assert.equal(lab.score,17)
  const lecture=classRecord({...subject,slot:"A"},attendance,marks)
  assert.equal(lecture.attended,9)
  assert.equal(lecture.score,18)
})

test("No cross-subject, partial code or personal class matches",()=>{
  for(const lesson of [{...subject,custom:true},{...subject,code:"CS20"}]){
    const record=classRecord(lesson,attendance,marks)
    assert.equal(record.total,0)
    assert.equal(record.score,null)
  }
  assert.equal(classRecord(subject,[],marks.slice(0,1)).score,null)
})

test("Pending assessments are distinct from a graded zero",()=>{
  const mark={...marks[1],total:0,tests:[{test:"Quiz",max:20,scored:null}]}
  assert.equal(classRecord(subject,[],[mark]).score,null)
  mark.tests[0].scored=0
  assert.equal(classRecord(subject,[],[mark]).score,0)
})
