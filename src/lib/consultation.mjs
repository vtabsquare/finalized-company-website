// Public, optional contact flow. No cookies, account identifiers or location in analytics.
const root='/seo-intelligence/consult/';
const sessionKey='vtab-consult-dismissed';
const random=()=>btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
const whatsapp='https://wa.me/919962597975?text='+encodeURIComponent('Hello VTAB Square, I would like to discuss a project.');
async function post(action,data={}){
  const r=await fetch(root+action,{method:'POST',credentials:'omit',cache:'no-store',redirect:'error',
    headers:{'Content-Type':'application/json','X-Vtab-Consult':'1'},signal:AbortSignal.timeout(15000),body:JSON.stringify(data)});
  const j=await r.json();
  if(!r.ok)throw Error(j.error||'Please try again later.');
  return j;
}
function dismiss(){
  try{sessionStorage.setItem(sessionKey,'1')}catch{}
  document.getElementById('vt-offer')?.remove();
}
function dismissed(){
  try{return !!sessionStorage.getItem(sessionKey)}catch{return false}
}
const title='Free project consultation';
const wrap=(body)=>'<button type="button" data-close aria-label="Close consultation">×</button><div class="vt-brand">VTAB SQUARE &nbsp; / &nbsp; CONSULTATION</div>'+body;
const contact='<a href="mailto:Information@vtabsquare.com">Information@vtabsquare.com</a>';

export function openConsultation({topic='',withdraw=false,success=()=>{}}={}){
  if(document.getElementById('vt-consult'))return;
  dismiss();
  const dialog=document.createElement('dialog');
  dialog.id='vt-consult';
  dialog.setAttribute('aria-labelledby','vt-title');
  document.body.append(dialog);
  let channel,busy=false,position=null,revision=0;
  const $=s=>dialog.querySelector(s);
  const reset=()=>{
    revision++;
    position=null;
    channel?.close();
    channel=undefined;
    dialog.scrollTop=0;
  };
  const screen=html=>{reset();dialog.innerHTML=wrap(html)};
  const status=(msg)=>{if($('#vt-status'))$('#vt-status').textContent=msg};
  function lock(yes){
    busy=yes;
    dialog.querySelectorAll('button,input,select').forEach(n=>n.disabled=yes);
  }
  dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault()});
  dialog.addEventListener('close',()=>{reset();dialog.remove()});
  dialog.addEventListener('click',e=>{
    if(busy)return;
    if(e.target.closest('[data-close]'))dialog.close();
    if(e.target.closest('[data-withdraw]'))removeForm();
  });
  function removeForm(code=''){
    screen('<h2 id="vt-title">Withdraw your request</h2><p>This removes your consultation details from our private inbox. Messages already sent cannot be recalled.</p><form><label>Private request code<input name="code" required maxlength="43" minlength="43" autocomplete="off"></label><p id="vt-status" role="status"></p><button class="vt-primary">Withdraw and remove my details</button></form><p>Lost your code? Email '+contact+' from the address you used.</p>');
    $('input').value=code;
    $('form').onsubmit=async e=>{
      e.preventDefault();
      if(busy)return;
      const receipt=$('input').value.trim();
      lock(true);
      try{
        await post('withdraw',{...await post('challenge'),code:receipt});
        screen('<h2 id="vt-title">Withdrawal processed</h2><p>Any active request matching this code has been removed.</p><button class="vt-primary" data-close>Done</button>');
      }catch{status('Unable to process the withdrawal. Please retry or email our team.')}
      finally{lock(false)}
    };
  }
  function done(code){
    screen('<h2 id="vt-title">Request received</h2><p>We’ll follow up by email. Save this private code to withdraw your request from the website footer at any time.</p><code></code><button class="vt-primary" type="button" id="vt-copy">Copy private code</button><p role="status" id="vt-status"></p><div class="vt-links"><button id="vt-remove">Withdraw this request</button><button data-close>Done</button></div>');
    $('code').textContent=code;
    $('#vt-copy').onclick=async()=>{
      try{await navigator.clipboard.writeText(code);status('Code copied.')}catch{status('Select and copy the code above.')}
    };
    $('#vt-remove').onclick=()=>removeForm(code);
    $('#vt-copy').focus();
  }
  function useAccount(provider){
    const id=random();
    channel?.close();
    channel=new BroadcastChannel('vtab-'+id);
    const current=channel;
    current.onmessage=({data})=>{
      if(channel!==current||busy||!$('form'))return;
      if(data?.name)$('[name=name]').value=data.name;
      if(data?.email)$('[name=email]').value=data.email;
      status('Review your details before sending. You can edit both fields.');
      current.close();
    };
    window.open(root+provider+'#channel='+id,'_blank','noopener,width=500,height=630');
    status('Complete sign-in in the new window or fill in the fields here.');
  }
  function share(){
    if(!navigator.geolocation){status('Location is unavailable. You can still send your request.');return}
    const round=++revision;
    const button=$('#vt-locate');
    button.disabled=true;
    status('Waiting for device permission…');
    navigator.geolocation.getCurrentPosition(({coords})=>{
      if(round!==revision||busy)return;
      position={lat:+coords.latitude.toFixed(5),lon:+coords.longitude.toFixed(5),accuracy:Math.ceil(coords.accuracy)};
      $('#vt-preview').textContent='Coordinates '+position.lat+', '+position.lon+' · Estimated accuracy ±'+position.accuracy+' m';
      $('#vt-confirm').hidden=false;
      button.hidden=true;
      status('Select the checkbox to include this location.');
    },()=>{
      if(round!==revision||busy)return;
      button.disabled=false;
      status('Location was not shared. You can continue without it.');
    },{enableHighAccuracy:true,maximumAge:0,timeout:12000});
  }
  async function form(){
    screen('<h2 id="vt-title">'+title+'</h2><p role="status">Loading your options…</p><button data-close>Keep browsing</button>');
    const version=revision;
    let options;
    try{options=await post('options')}
    catch{
      if(version===revision)screen('<h2 id="vt-title">Contact our team</h2><p>The form is temporarily unavailable. Email '+contact+' or use Schedule a Demo.</p><button data-withdraw>Withdraw a request</button>');
      return;
    }
    if(version!==revision)return;
    screen(`<h2 id="vt-title">${title}</h2>
      <p>Get a migration assessment or discuss your project. No account required.</p>
      <div class="vt-providers"></div>
      <form autocomplete="on">
        <div class="vt-grid">
        <label>Name (optional)<input name="name" maxlength="100" autocomplete="name"></label>
        <label>Email (required)<input type="email" name="email" autocomplete="email" maxlength="254" required></label>
        <label>Company (optional)<input name="company" autocomplete="organization" maxlength="120"></label>
        <label>Phone (optional)<input name="phone" autocomplete="tel" type="tel" maxlength="32" placeholder="+91 …"></label>
        <label>Project<select name="topic"></select></label>
        <label>When do you plan to start?<select name="timeline"></select></label>
        </div>
        <input name="website" type="text" hidden tabindex="-1" autocomplete="off">
        <details><summary>Share device location (optional)</summary>
          <p>For local meeting planning, you can share coordinates and estimated accuracy. Review them before sending.</p>
          <button type="button" id="vt-locate">Get my location for review</button>
          <div hidden id="vt-confirm"><p id="vt-preview"></p><label class="vt-check"><input type="checkbox" name="include">Include these coordinates in my request</label>
          <button type="button" id="vt-clear">Remove location</button></div>
        </details>
        <label class="vt-check"><input type="checkbox" name="consent" required>I agree that VTAB Square may contact me about this request.</label>
        <p class="vt-fine">We keep this request in our private inbox for up to 90 days. Project and timing determine follow-up priority. Telegram receives only a priority alert. Withdraw using your private code or email ${contact}.</p>
        <p id="vt-status" role="status" aria-live="polite"></p>
        <button class="vt-primary" type="submit">Request a free consultation</button>
      </form>
      <div class="vt-links"><a rel="noopener noreferrer" target="_blank" href="${whatsapp}">Message us on WhatsApp ↗</a><button type="button" data-close>Keep browsing</button></div>
      <button type="button" data-withdraw>Withdraw an earlier request</button>`);
    const f=$('form'),fields=f.elements;
    for(const [key,values] of [['topic',options.topics],['timeline',options.timelines]]){
      for(const value of values)fields.namedItem(key).add(new Option(value,value));
    }
    fields.namedItem('topic').value=options.topics.includes(topic)?topic:'Other';
    for(const provider of ['google','microsoft']){
      if(!options[provider]||!window.BroadcastChannel)continue;
      const btn=document.createElement('button');
      btn.type='button';
      btn.textContent=provider==='google'?'Fill with Google':'Fill with Microsoft';
      btn.setAttribute('aria-label',btn.textContent+' (opens in a new window)');
      btn.onclick=()=>useAccount(provider);
      $('.vt-providers').append(btn);
    }
    if($('.vt-providers').childElementCount){
      const note=document.createElement('p');
      note.className='vt-fine';
      note.textContent='Optional sign-in fills your name and email for review. Only sending the form requests a consultation.';
      $('.vt-providers').after(note);
    }
    $('#vt-locate').onclick=share;
    $('#vt-clear').onclick=()=>{
      position=null;
      $('#vt-confirm').hidden=true;
      $('#vt-preview').textContent='';
      fields.namedItem('include').checked=false;
      $('#vt-locate').hidden=false;
      $('#vt-locate').disabled=false;
      status('Location removed.');
    };
    const code=random();
    f.onsubmit=async e=>{
      e.preventDefault();
      if(busy)return;
      const body=Object.fromEntries(new FormData(f));
      const include=!!(position&&body.include);
      const payload={...body,notice:'consult-v1',consent:!!body.consent,locationConsent:include,location:include?position:null,code};
      revision++;
      lock(true);
      status('Sending your request…');
      try{
        const r=await post('send',{...payload,...await post('challenge')});
        if(!r.received)throw Error();
        done(code);
        try{success()}catch{}
      }catch(err){status(err.message&&err.message.length<120?err.message:'Please retry or use the demo form.')}
      finally{lock(false)}
    };
  }
  if(withdraw)removeForm();else void form();
  dialog.showModal();
}

export function offer(topic,success){
  if(dismissed()||document.querySelector('#vt-consult,#vt-offer,dialog[open],[role=dialog],section[aria-label="Optional Google Analytics preferences"]'))return false;
  const box=document.createElement('aside');
  box.id='vt-offer';
  box.setAttribute('aria-label','Free consultation');
  box.innerHTML='<button data-close type="button" aria-label="Dismiss offer">×</button><div class="vt-brand">VTAB SQUARE</div><h2>Planning a migration?</h2><p>Discuss your project with our team. No sign-in required.</p><button class="vt-primary" type="button">Get a free consultation →</button>';
  if(!/migration|databricks|qlik|tableau/i.test(topic))box.querySelector('h2').textContent='Have a project in mind?';
  box.querySelector('[data-close]').onclick=dismiss;
  box.querySelector('.vt-primary').onclick=()=>openConsultation({topic,success});
  document.body.append(box);
  return true;
}
