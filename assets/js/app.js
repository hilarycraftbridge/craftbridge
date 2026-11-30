let supabaseClient=null, currentUser=null, currentProfile=null;
function showTab(id){document.querySelectorAll('main section').forEach(s=>s.classList.add('hidden'));document.getElementById('tab-'+id).classList.remove('hidden');}
function init(){
  initRegions();
  if(SUPABASE_URL.includes('PASTE')){document.getElementById('authMsg').textContent='⚠️ Paste your Supabase URL + Publishable key in assets/js/config.js — see README.'; return;}
  supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  checkSession(); loadDirectory();
}
async function checkSession(){
  const {data}=await supabaseClient.auth.getSession(); currentUser=data.session?.user||null;
  if(currentUser){ const {data:p}=await supabaseClient.from('profiles').select('*').eq('id',currentUser.id).single(); currentProfile=p; document.getElementById('authBar').textContent='Logged in as '+(p?.full_name||currentUser.email)+' ('+p?.role+')'; loadAdmin(); }
}
async function signUp(){
  const email=document.getElementById('authEmail').value, pw=document.getElementById('authPass').value, role=document.getElementById('authRole').value;
  const {data,error}=await supabaseClient.auth.signUp({email,password:pw}); if(error) return document.getElementById('authMsg').textContent=error.message;
  const uid=data.user?.id; if(uid){ await supabaseClient.from('profiles').upsert({id:uid,full_name:email.split('@')[0],email,role,country_code:selectedCountry,country_name:REGIONS[selectedCountry].name,state_region:selectedState}); }
  document.getElementById('authMsg').textContent='Signed up! Check email if confirmation required, then Login.';
}
async function signIn(){
  const email=document.getElementById('authEmail').value, pw=document.getElementById('authPass').value;
  const {error}=await supabaseClient.auth.signInWithPassword({email,password:pw}); if(error) return document.getElementById('authMsg').textContent=error.message;
  document.getElementById('authMsg').textContent='Logged in!'; checkSession();
}
async function signOut(){ await supabaseClient.auth.signOut(); location.reload(); }
async function loadDirectory(){
  if(!supabaseClient) return;
  const trade=document.getElementById('searchTrade')?.value||'';
  let q=supabaseClient.from('workmen_public').select('*').eq('country_code',selectedCountry).eq('state_region',selectedState);
  if(trade) q=q.ilike('specialization','%'+trade+'%');
  const {data,error}=await q; const el=document.getElementById('directory');
  if(error){el.innerHTML='<p>'+error.message+'</p>';return;}
  if(!data?.length){el.innerHTML='<p>No verified workmen in this region yet. Be the first to register.</p>';return;}
  el.innerHTML=data.map(w=>`<div class="card"><span class="badge">✓ Verified</span><h3>${w.full_name||'Workman'}</h3><p><b>${w.specialization}</b> • ${w.experience_years} yrs</p><p>${w.city||''}, ${w.state_region||''} • ${w.country_code}</p><p>${(w.description||'').slice(0,120)}</p><p>Rating: ${w.rating||0} • Jobs: ${w.jobs_completed||0}</p></div>`).join('');
}
async function registerWorkman(){
  if(!currentUser) return document.getElementById('regMsg').textContent='Login first.';
  const payload={user_id:currentUser.id,specialization:document.getElementById('wSpec').value,description:document.getElementById('wDesc').value,experience_years:parseInt(document.getElementById('wExp').value||'0'),address:document.getElementById('wAddress').value,country_code:selectedCountry,country_name:REGIONS[selectedCountry].name,state_region:selectedState,city:document.getElementById('city').value||'',currency_code:REGIONS[selectedCountry].currency,referee_name:document.getElementById('wRefName').value,referee_relationship:document.getElementById('wRefRel').value,referee_phone:document.getElementById('wRefPhone').value,referee_address:document.getElementById('wRefAddr').value,id_type:document.getElementById('wIdType').value,id_number:document.getElementById('wIdNum').value,verification_method:'whatsapp',whatsapp_for_id_check:document.getElementById('wWhatsapp').value,status:'pending'};
  const {error}=await supabaseClient.from('workmen').upsert(payload,{onConflict:'user_id'});
  document.getElementById('regMsg').textContent=error?error.message:'Submitted! Status: Pending — Admin will verify referee + ID.';
  await supabaseClient.from('profiles').update({full_name:document.getElementById('wName').value,phone:document.getElementById('wPhone').value}).eq('id',currentUser.id);
}
async function postJob(){
  if(!currentUser) return document.getElementById('jobMsg').textContent='Login as Client first.';
  if(!document.getElementById('agreeSafe').checked) return document.getElementById('jobMsg').textContent='Tick the safe-conditions agreement.';
  const {error}=await supabaseClient.from('jobs').insert({client_id:currentUser.id,category:document.getElementById('jobCategory').value,description:document.getElementById('jobDesc').value,location_text:document.getElementById('jobLocation').value,country_code:selectedCountry,country_name:REGIONS[selectedCountry].name,state_region:selectedState,city:document.getElementById('city').value||'',budget:parseFloat(document.getElementById('jobBudget').value||'0'),currency_code:REGIONS[selectedCountry].currency,currency_symbol:REGIONS[selectedCountry].symbol,agreed_safe_conditions:true,status:'requested'});
  document.getElementById('jobMsg').textContent=error?error.message:'Job posted! Now go to My Payments / Escrow and click Fund Escrow - workmen will only see it AFTER you fund it.';
}
async function loadAdmin(){
  if(currentProfile?.role!=='admin'){document.getElementById('adminMsg').textContent='Admin only. Login as admin to see approvals.';return;}
  document.getElementById('adminMsg').textContent='Admin: '+currentProfile.full_name;
  const {data}=await supabaseClient.from('workmen').select('*,profiles!workmen_user_id_fkey(full_name)').eq('status','pending');
  document.getElementById('pending').innerHTML=(data||[]).map(w=>`<div class="card"><b>${w.specialization}</b> — ${w.city} • Referee: ${w.referee_name} (${w.referee_phone}) • ID: ${w.id_type} ${w.id_number}<br><button onclick="approveWorkman('${w.user_id}')">Approve</button> <button onclick="rejectWorkman('${w.user_id}')">Reject</button></div>`).join('')||'No pending.';
  const {data:jobs}=await supabaseClient.from('jobs').select('*').order('created_at',{ascending:false}).limit(20);
  document.getElementById('allJobs').innerHTML=(jobs||[]).map(j=>`<div class="card">${j.category} — ${j.city} — ${j.budget} ${j.currency_code} — <b>${j.status}</b></div>`).join('');
  const {data:flags}=await supabaseClient.from('safety_flags').select('*').eq('status','open');
  document.getElementById('flags').innerHTML=(flags||[]).map(f=>`<div class="card">Flag: ${f.reason} — ${f.details||''}</div>`).join('')||'No open flags.';
}
async function approveWorkman(uid){ await supabaseClient.from('workmen').update({status:'verified',id_sighted_by_admin:true,referee_confirmed:true}).eq('user_id',uid); loadAdmin(); loadDirectory(); alert('Approved — now visible in public directory.'); }
async function rejectWorkman(uid){ const r=prompt('Rejection reason?'); await supabaseClient.from('workmen').update({status:'rejected',rejection_reason:r}).eq('user_id',uid); loadAdmin(); }
window.addEventListener('DOMContentLoaded',init);

// ===== V3.1 ESCROW =====
async function loadEscrow(){
  const el=document.getElementById('escrowList'); if(!el) return;
  if(!currentUser){el.innerHTML='<p>Login first.</p>';return;}
  let html='';
  if(currentProfile?.role==='client'){
    const {data:jobs}=await supabaseClient.from('jobs').select('*').eq('client_id',currentUser.id).order('created_at',{ascending:false}).limit(20);
    const need=(jobs||[]).filter(j=>j.status==='requested');
    if(need.length){ html+='<h3>Your Jobs Waiting For Funding</h3>'+need.map(j=>`<div class="card"><b>${j.category||''}</b> - ${j.description||''}<br>Budget: ${j.budget} ${j.currency_code||''} - Status: <b>${j.status}</b><br><button onclick="fundEscrow('${j.id}','${j.budget}','${j.currency_code||'NGN'}')">Fund Escrow - ${j.budget}</button><br><small>Without funding, workmen CANNOT see this job.</small></div>`).join(''); }
  }
  const {data,error}=await supabaseClient.from('escrow_payments').select('*, jobs:job_id(category,description,status)').order('created_at',{ascending:false}).limit(30);
  if(error){ html+='<p style="color:red"><b>Escrow table error:</b> '+error.message+'<br>Run the Escrow SQL in Supabase then click Refresh.</p>'; el.innerHTML=html; return; }
  const mine=(data||[]).filter(e=> currentProfile?.role==='admin' || e.client_id===currentUser.id || e.workman_id===currentUser.id);
  if(mine.length){ html+='<h3>Escrow Payments</h3>'+mine.map(e=>{
    let btns='';
    if(currentProfile?.role==='admin' && e.status==='confirmed') btns+=`<button onclick="adminReleaseEscrow('${e.id}','${e.job_id}')">Release Payment to Workman (100%)</button> `;
    if(currentProfile?.role==='admin' && e.status==='disputed') btns+=`<button onclick="adminReleaseEscrow('${e.id}','${e.job_id}')">Release to Workman</button> <button onclick="adminRefundEscrow('${e.id}','${e.job_id}')">Refund Client</button> `;
    if(currentProfile?.role==='client' && e.status==='awaiting_client_confirmation') btns+=`<button onclick="clientConfirmJob('${e.id}','${e.job_id}')">Confirm Job Done Well</button> <button onclick="clientDisputeJob('${e.id}','${e.job_id}')">Dispute</button> `;
    if(currentProfile?.role==='workman' && e.status==='accepted') btns+=`<button onclick="workmanCompleteJob('${e.id}','${e.job_id}')">Mark Completed</button> `;
    return `<div class="card"><b>${e.jobs?.category||''}</b> - ${e.jobs?.description||''}<br>Amount: ${e.amount} ${e.currency_code} | Workman gets: ${e.workman_amount||e.amount} (0%)<br>Escrow: <b>${e.status}</b><br>${btns}</div>`;
  }).join(''); }
  if(!html) html='<p>No escrow yet. Client: Post a job, then Fund Escrow.</p>';
  el.innerHTML=html;
}
async function fundEscrow(jobId, amount, currency){
  if(!currentUser) return alert('Login as Client first.');
  const ref=prompt('Payment reference? For testing type: TEST - bank transfer to Admin','TEST - bank transfer to Admin'); if(ref===null) return;
  const {error}=await supabaseClient.from('escrow_payments').insert({job_id:jobId,client_id:currentUser.id,amount:parseFloat(amount||'0'),currency_code:currency||'NGN',commission:0,workman_amount:parseFloat(amount||'0'),status:'escrow_held',payment_reference:ref});
  if(error) return alert('Escrow error: '+error.message+' - Did you run the Escrow SQL in Supabase?');
  await supabaseClient.from('jobs').update({status:'escrow_held'}).eq('id',jobId);
  alert('Funded! Job is now escrow_held and workmen can see it in Browse Jobs.'); loadEscrow();
}
async function loadJobsForWorkman(){
  const el=document.getElementById('jobsList'); if(!el) return;
  if(!currentUser){el.innerHTML='<p>Login as Workman first.</p>';return;}
  if(currentProfile?.role!=='workman'){el.innerHTML='<p>Login as Workman. You are: '+(currentProfile?.role||'unknown')+'</p>';return;}
  const {data,error}=await supabaseClient.from('jobs').select('*').eq('status','escrow_held').eq('country_code',selectedCountry).eq('state_region',selectedState).order('created_at',{ascending:false});
  if(error){el.innerHTML='<p>'+error.message+'</p>';return;}
  if(!data?.length){el.innerHTML='<p>No escrow-funded jobs in '+selectedState+' yet. Jobs with status requested do NOT show - Client must Fund Escrow first.</p>';return;}
  el.innerHTML=data.map(j=>`<div class="card"><b>${j.category}</b> - ${j.description}<br>${j.city||''}, ${j.state_region} - Budget: ${j.budget} ${j.currency_code} - <b>ESCROW HELD</b><br><button onclick="acceptJob('${j.id}')">Accept This Job</button></div>`).join('');
}
async function acceptJob(jobId){
  if(!confirm('Accept this job? Payment is held in escrow.')) return;
  await supabaseClient.from('jobs').update({status:'accepted'}).eq('id',jobId);
  await supabaseClient.from('escrow_payments').update({workman_id:currentUser.id,status:'accepted'}).eq('job_id',jobId);
  alert('Accepted! Do the job, then Mark Completed in My Payments / Escrow.'); loadJobsForWorkman(); loadEscrow();
}
async function workmanCompleteJob(escrowId, jobId){
  if(!confirm('Mark completed?')) return;
  await supabaseClient.from('escrow_payments').update({status:'awaiting_client_confirmation'}).eq('id',escrowId);
  await supabaseClient.from('jobs').update({status:'awaiting_client_confirmation'}).eq('id',jobId);
  alert('Marked Completed. Waiting for Client.'); loadEscrow();
}
async function clientConfirmJob(escrowId, jobId){
  if(!confirm('Confirm job done well? Admin will release payment.')) return;
  await supabaseClient.from('escrow_payments').update({status:'confirmed'}).eq('id',escrowId);
  await supabaseClient.from('jobs').update({status:'confirmed'}).eq('id',jobId);
  alert('Confirmed! Admin will release payment.'); loadEscrow();
}
async function clientDisputeJob(escrowId, jobId){
  const reason=prompt('What went wrong?'); if(!reason) return;
  await supabaseClient.from('escrow_payments').update({status:'disputed',payment_reference:reason}).eq('id',escrowId);
  await supabaseClient.from('jobs').update({status:'disputed'}).eq('id',jobId);
  alert('Disputed. Admin will decide Release or Refund.'); loadEscrow();
}
async function adminReleaseEscrow(escrowId, jobId){
  if(!confirm('Release 100% to workman? (0% commission)')) return;
  await supabaseClient.from('escrow_payments').update({status:'released',released_at:new Date().toISOString()}).eq('id',escrowId);
  await supabaseClient.from('jobs').update({status:'paid'}).eq('id',jobId);
  alert('Payment RELEASED. Job closed.'); loadEscrow(); loadAdmin();
}
async function adminRefundEscrow(escrowId, jobId){
  if(!confirm('Refund full amount to Client?')) return;
  await supabaseClient.from('escrow_payments').update({status:'refunded'}).eq('id',escrowId);
  await supabaseClient.from('jobs').update({status:'refunded'}).eq('id',jobId);
  alert('Refunded.'); loadEscrow(); loadAdmin();
}
async function clientPaidAdmin(jobId, amount, currency){ return fundEscrow(jobId, amount, currency); }
