const $=s=>document.querySelector(s), docs='https://developer.calendly.com/api-docs/4b402d5ab3edd-calendly-developer';
let step=0,events=true,fix=false,ran=false,paused=false,goal='List Calendly members and count meetings hosted by each person in the last 30 days.',ai='',busy=false,pipe,statusText='',url=docs;
let report=null;
function test(){return report||{counts:{},logs:[],pass:false}}
async function sandbox(retry){
 const result=await fetch('/sandbox/'+Number(events)+'/'+Number(retry));
 if(!result.ok)throw Error('Sandbox unavailable');
 const data=await result.json();
 report={...data,counts:Object.fromEntries(data.results.map(r=>[r.member,r.meetings]))};
 ran=true;fix=data.pass
}
function template(){return `import os, requests, logging, time
from datetime import datetime, timedelta, timezone
from collections import Counter
def get(path, **params):
    for attempt in range(3):
        r = requests.get("https://api.calendly.com/" + path,
            headers={"Authorization": "Bearer " + os.environ["CALENDLY_TOKEN"]},
            params=params, timeout=15, allow_redirects=False)
        logging.info("HTTP %s", r.status_code)
        if r.status_code == 200: return r.json()
        if r.status_code != 429: raise RuntimeError(r.status_code)
        time.sleep(2 ** attempt)
    raise RuntimeError("Rate limited")
def pages(path, **params):
    for _ in range(100):
        data = get(path, **params)
        yield from data["collection"]
        token = data["pagination"].get("next_page_token")
        if not token: return
        params["page_token"] = token
    raise RuntimeError("Page limit reached")
org = get("users/me")["resource"]["current_organization"]
members = [m["user"]["uri"] for m in
    pages("organization_memberships", organization=org)]`+(events?`
now = datetime.now(timezone.utc)
counts = Counter()
for event in pages("scheduled_events", organization=org,
        min_start_time=(now-timedelta(days=30)).isoformat(),
        max_start_time=now.isoformat(), status="active"):
    counts.update({h["user"] for h in event["event_memberships"]})
result = [(user, counts[user]) for user in members]`:'\nresult = members')}
async function generate(){
 busy=true;ai='';const update=t=>{statusText=t;if($('#status'))$('#status').textContent=t};render();update('Loading Gemma locally…');
const finish=(msg,draft='')=>{busy=false;statusText=msg;ai=draft;if(step===2)render()};
 pipe??=new Worker('model.js',{type:'module'});
 pipe.onmessage=({data})=>{if(data.progress)update(data.progress);else finish(data.statusText,data.ai)};
 pipe.onerror=()=>{pipe.terminate();pipe=null;finish('Model unavailable. Continue with the sample.')};
 pipe.postMessage({goal,events});
}
const row=(a,b)=>'<div class=row><span>'+a+'</span><b>'+b+'</b></div>';
function render(){
 const names=['Discover','Blueprint','Code','Sandbox','Approval','Monitor'];
 $('#title').textContent=['Connect Calendly','Review the integration','Preview connector code','Test in the sandbox','Review before release','Calendly activity'][step];
 $('#sub').textContent=['Start with the API documentation and describe what you want to learn.','Choose the data CloudEagle can read.','Compare a prepared example with a draft from Gemma.','See how the sample connector handles a rate limit.','Only an administrator can approve the tested version.','Sample results for your approved configuration.'][step];
 $('nav').innerHTML=names.map((n,i)=>'<div class="'+(i<=step?'on':'')+'"><i>'+(i<step?'✓':i+1)+'</i>'+n+'</div>').join('');
 let a,b,next=['Discover API →','Preview code →','Open sandbox →',!ran?'Run checks':!fix?'Apply fix & re-run':'Review approval →','Approve demo release','Start over'][step],r=test();
 if(step===0){
 a='<h2>Integration request</h2><label for=url>API documentation URL</label><input id=url type=url><p><small>Calendly only · Uses built-in API notes</small></p><label for=goal>What should the connector do?</label><textarea id=goal maxlength=420></textarea><small id=err>Choose a member list or meeting counts. Leave out secrets.</small>';
 b='<h2>What you’ll build</h2><p>A read-only connector that helps IT admins understand Calendly usage.</p>'+row('Data source','Calendly')+row('AI model','Gemma 3')+row('Access','Read only')+'<p></p><a target=_blank rel=noopener href="'+docs+'">View API documentation ↗</a>'
 }else if(step===1){
 a='<h2>Data to retrieve</h2><label><input type=checkbox checked disabled> Organization members</label><p>Identify each member, including those with no meetings.</p><label><input type=checkbox id=events '+(events?'checked':'')+'> Meeting activity</label><p>Count non-cancelled meetings per host over the past 30 days. This measures scheduling activity, not attendance.</p><small>The choices above control the sample. Free text guides the optional Gemma draft.</small>';
 b='<h2>API plan</h2><p>OAuth 2.0 with an authorized organization admin. No sign-in in this demo.</p><code>GET /users/me<br>GET /organization_memberships'+(events?'<br>GET /scheduled_events':'')+'</code><p></p><small>Exclude invitee details. Keep tokens out of logs.</small>'
 }else if(step===2){
 a='<h2>Python preview</h2><small>Prepared template · Includes retry handling</small><pre id=code></pre><button id=download>Download sample</button><div id=result></div>';
 b='<h2>Draft with Gemma 3</h2><p>Generate a separate code suggestion using your request and the selected endpoints. The draft stays in your browser.</p><button id=ai '+(busy?'disabled':'')+'>Generate with Gemma</button><p id=status></p><small>Optional · Gemma 3 270M IT · First download about 580 MB. The sample works without a download.</small>'
 }else if(step===3){
 a='<h2>Required checks</h2>'+['Authentication','Read-only access','Pagination support','Rate-limit recovery','Data masking'].map((n,i)=>row(n,!ran?'Pending':i===3&&!r.pass?'<span class=fail>Failed</span>':'<span class=ok>Passed</span>')).join('')+'<p></p><small>The Python sandbox runs a trusted connector on mock pages. Authentication is simulated. Neither code preview is executed.</small>';
 b='<h2>Integration Doctor</h2><strong>'+(!ran?'0 / 5':r.pass?'5 / 5':'4 / 5')+'</strong><p>'+(!ran?'Try a rate limit on the second page of data.':r.pass?'Ready for review. The second page was retrieved after a retry.':'Release blocked. Calendly returned HTTP 429. Wait before retrying and stop after two retries.')+'</p>'+(ran?'<pre>'+r.logs.join('\n')+'</pre>':'')
 }else if(step===4){
 a='<h2>Calendly · v2</h2>'+row('Sandbox','5 of 5 passed')+row('Scope',events?'Members & meetings':'Members only')+row('Schedule','Daily')+'<label><input type=checkbox id=confirm> I reviewed the sample data and permissions.</label><button id=reject>Request changes</button>';b='<h2>Admin sign-off</h2><p>This approval is simulated. In production, only the exact version that passed the checks would be eligible for release.</p>'
 }else{
 a='<h2>Sample members</h2>'+Object.entries(r.counts).map(([n,k])=>row(n,events?k+' meeting'+(k===1?'':'s'):'Member')).join('');b='<h2>Connector health</h2><strong>'+(paused?'Paused':'Healthy')+'</strong><p>Demo version 2 · Retry enabled</p><button id=pause>'+(paused?'Resume':'Pause')+' sync</button>'
 }
 $('article').innerHTML=a;$('aside').innerHTML=b;$('footer').innerHTML=(step&&step<5?'<button id=back>Back</button>':'<small>Step '+(step+1)+' of 6</small>')+'<button class=primary id=next>'+next+'</button>';
 if(!step){$('#url').value=url;$('#goal').value=goal}
 if(step===1)$('#events').onchange=e=>{events=e.target.checked;ai=statusText='';report=null;ran=fix=false;render()};
 if(step===2){$('#code').textContent=template();$('#ai').onclick=generate;$('#status').textContent=statusText;if(ai){$('#result').innerHTML='<h3>Gemma suggestion</h3><pre></pre>';$('#result pre').textContent=ai}$('#download').onclick=()=>{const l=document.createElement('a');l.href=URL.createObjectURL(new Blob([template()]));l.download='calendly_sample.py.txt';l.click()}}
 if(step===4){$('#next').disabled=true;$('#confirm').onchange=e=>$('#next').disabled=!e.target.checked;$('#reject').onclick=()=>{step=1;report=null;ran=fix=false;render()}}
 if(step===5)$('#pause').onclick=()=>{paused=!paused;render()};
 if($('#back'))$('#back').onclick=()=>{if(busy&&step===2)$('#ai').click();step--;render()};
 if(busy&&step===2){$('#ai').disabled=false;$('#ai').textContent='Cancel generation';$('#ai').onclick=()=>{pipe.terminate();pipe=null;busy=false;statusText='Cancelled';render()}}
 $('#next').onclick=async()=>{
 if(!step){url=$('#url').value.trim();goal=$('#goal').value.trim();if(!/^https:\/\/developer\.calendly\.com\/(api-docs|docs)(\/|$)/.test(url)||!goal){$('#err').textContent='Enter a Calendly documentation URL and a request.';$('#err').className='fail';return}events=/meet|event|usage|activity|host/i.test(goal);ai=statusText='';report=null;ran=fix=false}
 if(step===3&&(!ran||!fix)){
 const btn=$('#next');btn.disabled=true;$('#back').disabled=true;
 try{await sandbox(ran)}catch{btn.textContent='Sandbox unavailable · Retry';btn.disabled=false;$('#back').disabled=false;return}
 }else if(step===5){location.reload();return}else step++;
 render();window.scrollTo(0,0)}
}
render()
