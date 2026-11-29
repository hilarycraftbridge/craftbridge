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
  document.getElementById('jobMsg').textContent=error?error.message:'Job posted! Workmen in your region can see it.';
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

// ===== V3 ESCROW - 0% commission =====
const COMMISSION_RATE = 0;
async function loadEscrow(){
  if(!currentUser){document.getElementById('escrowList').innerHTML='<p>Login first to see your escrow.</p>';return;}
  const {data,error}=await supabaseClient.from('escrow_payments').select('*, jobs:job_id(category,description,status)').or(`client_id.eq.${currentUser.id},workman_id.eq.${currentUser.id}`).order('created_at',{ascending:false});
  if(error){document.getElementById('escrowList').innerHTML='<p>'+error.message+'</p>';return;}
  if(!data?.length){document.getElementById('escrowList').innerHTML='<p>No escrow payments yet. Client: Post a job, then click "I Have Paid Admin" after paying Admin.</p>';return;}
  document.getElementById('escrowList').innerHTML=data.map(e=>{
    let btns='';
    if(currentProfile?.role==='admin'){
      if(e.status==='pending_payment') btns+=`<button onclick="adminConfirmEscrow('${e.id}','${e.job_id}')">Confirm Payment Received (Hold Escrow)</button> `;
      if(e.status==='confirmed') btns+=`<button onclick="adminReleaseEscrow('${e.id}','${e.job_id}')">Release Payment to Workman (100%)</button> `;
      if(e.status==='disputed') btns+=`<button onclick="adminReleaseEscrow('${e.id}','${e.job_id}')">Release to Workman</button> <button onclick="adminRefundEscrow('${e.id}','${e.job_id}')">Refund Client</button> `;
    }
    if(currentProfile?.role==='client' && e.status==='awaiting_client_confirmation') btns+=`<button onclick="clientConfirmJob('${e.id}','${e.job_id}')">Confirm Job Done Well</button> <button onclick="clientDisputeJob('${e.id}','${e.job_id}')">Dispute</button> `;
    return `<div class="card"><b>Job:</b> ${e.jobs?.category||''} — ${e.jobs?.description||''}<br><b>Amount:</b> ${e.amount} ${e.currency_code} | <b>Commission (0%):</b> ${e.commission} | <b>Workman gets:</b> ${e.workman_amount||e.amount}<br><b>Escrow Status:</b> <span class="badge">${e.status}</span> | Ref: ${e.payment_reference||''}<br>${btns}</div>`;
  }).join('');
}
async function clientPaidAdmin(jobId, amount, currency){
  if(!currentUser) return alert('Login as Client first.');
  const ref = prompt('Payment reference / transfer narration? (e.g. GTB 1234, or "Cash to Admin")')||'';
  const {error}=await supabaseClient.from('escrow_payments').insert({job_id:jobId,client_id:currentUser.id,amount:parseFloat(amount||'0'),currency_code:currency||'NGN',commission:0,workman_amount:parseFloat(amount||'0'),status:'pending_payment',payment_reference:ref});
  if(error) return alert(error.message);
  alert('Recorded. Admin will confirm payment and hold escrow. Workman cannot accept until Admin confirms.');
  loadEscrow(); loadJobsForWorkman();
}
async function adminConfirmEscrow(escrowId, jobId){
  const {error}=await supabaseClient.from('escrow_payments').update({status:'escrow_held',paid_at:new Date().toISOString()}).eq('id',escrowId);
  if(error) return alert(error.message);
  await supabaseClient.from('jobs').update({status:'escrow_held'}).eq('id',jobId);
  alert('Escrow HELD. Workman can now accept this job.');
  loadEscrow(); loadAdmin();
}
async function clientConfirmJob(escrowId, jobId){
  if(!confirm('Confirm job was done well? After this, Admin will release payment to workman.')) return;
  const {error}=await supabaseClient.from('escrow_payments').update({status:'confirmed'}).eq('id',escrowId);
  if(error) return alert(error.message);
  await supabaseClient.from('jobs').update({status:'confirmed'}).eq('id',jobId);
  alert('Confirmed! Admin will now release payment to workman.');
  loadEscrow();
}
async function clientDisputeJob(escrowId, jobId){
  const reason=prompt('What went wrong?'); if(!reason) return;
  await supabaseClient.from('escrow_payments').update({status:'disputed',payment_reference:reason}).eq('id',escrowId);
  await supabaseClient.from('jobs').update({status:'disputed'}).eq('id',jobId);
  alert('Disputed. Admin will call both sides and decide Release or Refund.');
  loadEscrow();
}
async function adminReleaseEscrow(escrowId, jobId){
  if(!confirm('Release 100% payment to workman? (0% commission for testing)')) return;
  const {error}=await supabaseClient.from('escrow_payments').update({status:'released',released_at:new Date().toISOString()}).eq('id',escrowId);
  if(error) return alert(error.message);
  await supabaseClient.from('jobs').update({status:'paid'}).eq('id',jobId);
  alert('Payment RELEASED to workman. Job closed.');
  loadEscrow(); loadAdmin();
}
async function adminRefundEscrow(escrowId, jobId){
  if(!confirm('Refund full amount to Client?')) return;
  await supabaseClient.from('escrow_payments').update({status:'refunded'}).eq('id',escrowId);
  await supabaseClient.from('jobs').update({status:'refunded'}).eq('id',jobId);
  alert('Refunded to Client.');
  loadEscrow(); loadAdmin();
}
