const test = require("node:test")
const assert = require("node:assert/strict")
const { buildSync } = require("esbuild")
const code = buildSync({entryPoints:["lib/today-plan.ts"],bundle:true,platform:"node",write:false}).outputFiles[0].text
const mod = {exports:{}}
new Function("module","exports",code)(mod,mod.exports)
const {planForDate,planAt} = mod.exports
const date = "2026-12-17"
const regular = [1,2,4,7].map(hour=>({date,day_order:1,hour,code:"CS"+hour,name:"Course "+hour}))
const rows = planForDate(regular,date,1,[])

test("Morning, live, consecutive periods, break, last period, dismissal",()=>{
  assert.equal(planAt(rows,479).rows.length,4)
  assert.deepEqual(planAt(rows,480).rows,rows.slice(0,2))
  assert.deepEqual(planAt(rows,530).rows,rows.slice(1,3))
  assert.equal(planAt(rows,580).title,"Break until 10:40 am")
  assert.equal(planAt(rows,700).title,"Break until 1:25 pm")
  assert.deepEqual(planAt(rows,805).rows,rows.slice(-1))
  assert.equal(planAt(rows,855).title,"Classes finished")
  assert.equal(planAt(rows,855).rows.length,0)
})
test("Empty day hides the planner, calendar holiday only appears without classes",()=>{
  assert.equal(planAt([],600).state,"empty")
  assert.equal(planAt([],600,"Christmas").title,"Christmas")
  assert.equal(planAt(rows,600,"Campus event").state,"break")
})
test("Day order fallback deduplicates repeats and includes personal classes",()=>{
  const prior = regular.map(s=>({...s,date:"2026-12-10"}))
  const schedule=planForDate([...prior,...prior],date,1,[{name:"Practice",startTime:"07:00",endTime:"07:50"}])
  assert.equal(schedule.length,5)
  assert.equal(planAt(schedule,425).rows[0].name,"Practice")
  assert.equal(planForDate(prior,date,undefined,[]).length,0)
})
