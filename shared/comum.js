/* Supermercado do Povo — código comum ao Caixa e à Retaguarda */
new MutationObserver(()=>{for(const c of document.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}).observe(document,{childList:true,subtree:true});

const SP=(()=>{
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const brl=v=>(+v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const qf=v=>(+v||0).toLocaleString('pt-BR',{maximumFractionDigits:3});
const r2=v=>Math.round(v*100)/100, r3=v=>Math.round(v*1000)/1000;
const dkey=d=>{d=new Date(d);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const hora=d=>new Date(d).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
const dataH=d=>d?new Date(d).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'—';
const pesavel=un=>un==='KG'||un==='L';
const sa=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
const uuid=()=>crypto.randomUUID?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==='x'?r:(r&3|8)).toString(16)});
const ls={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};

function toast(m){const t=$('#toast');t.textContent=m;t.style.display='block';clearTimeout(toast.h);toast.h=setTimeout(()=>t.style.display='none',3200)}
let xFn=null;
function ask(msg,fn){$('#xMsg').textContent=msg;xFn=fn;$('#dX').showModal()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-close]');if(b)b.closest('dialog').close();if(e.target.id==='xOk'){$('#dX').close();const f=xFn;xFn=null;f&&f()}});

/* ---------- Supabase ---------- */
const cfg=window.SP_CONFIG||{};
const configurado=!!(cfg.url&&cfg.chave&&!/COLE_AQUI/.test(cfg.url+cfg.chave)&&window.supabase);
// cada pedido ao servidor desiste depois de 20 s, para a tela nunca ficar carregando para sempre
const fetchLimite=(u,o={})=>{const c=new AbortController();const t=setTimeout(()=>c.abort(),20000);
  if(o.signal){if(o.signal.aborted)c.abort();else o.signal.addEventListener('abort',()=>c.abort())}
  return fetch(u,{...o,signal:c.signal}).finally(()=>clearTimeout(t))};
const db=configurado?window.supabase.createClient(cfg.url,cfg.chave,{auth:{persistSession:true,autoRefreshToken:true},global:{fetch:fetchLimite}}):null;
const erroTxt=e=>{const m=(e&&(e.message||e.error_description||e.msg))||String(e);
  if(/abort|timed? ?out/i.test(m))return 'O servidor não respondeu. Veja a internet e se o projeto no Supabase está pausado.';
  if(/Failed to fetch|NetworkError|network|fetch/i.test(m))return 'Sem conexão com a internet';
  if(/Invalid login credentials/i.test(m))return 'Usuário ou senha incorretos';
  if(/duplicate key.*codigo/i.test(m))return 'Já existe um produto com esse código';
  if(/JWT|not authenticated|permission denied/i.test(m))return 'Sessão expirada: entre de novo';
  return m};
const ehRede=e=>/Failed to fetch|NetworkError|network|fetch|timeout|Load failed|abort/i.test((e&&(e.message||String(e)))||'');
async function q(p,ms=15000){let t;const lim=new Promise((_,rej)=>t=setTimeout(()=>rej(new Error('timeout: o servidor não respondeu')),ms));
  try{const {data,error}=await Promise.race([p,lim]);if(error)throw error;return data}finally{clearTimeout(t)}}
async function todos(tabela,sel='*',ordem='criado_em',filtro){ // busca tudo, de 1000 em 1000
  const out=[];for(let i=0;;i+=1000){let x=db.from(tabela).select(sel).order(ordem,{ascending:true}).range(i,i+999);if(filtro)x=filtro(x);
    const d=await q(x);out.push(...d);if(d.length<1000)break}return out}

/* login: uma vez por computador */
function telaLogin(titulo,aoEntrar){
  if(!configurado){$('#login').hidden=false;$('#login .box').innerHTML=`<img src="../logo.jpg" alt=""><h2>Falta configurar</h2><p class="note">Preencha a <b>Project URL</b> e a chave <b>anon</b> do Supabase no arquivo <code>config.js</code> e publique de novo.</p>`;return}
  const box=$('#login .box');
  box.innerHTML=`<img src="../logo.jpg" alt="Logo do Supermercado do Povo"><h2>${esc(titulo)}</h2><p class="note" style="margin:0 0 10px">Entre uma vez. Este computador fica conectado.</p>
    <form id="fLogin"><div class="f"><label>Usuário<input name="e" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" required></label><label>Senha<input name="s" type="password" autocomplete="current-password" required></label></div>
    <button class="p" style="width:100%;min-height:50px;font-size:18px">Entrar</button><p class="note" id="lgMsg" style="margin:10px 0 0"></p></form>`;
  $('#fLogin').addEventListener('submit',async e=>{e.preventDefault();const f=e.target.elements;$('#lgMsg').textContent='Entrando…';
    // usuário curto (ex.: "mercado") vira mercado@supermercadodopovo.com.br; e-mail completo também funciona
    let u=f.e.value.trim().toLowerCase();if(!u.includes('@'))u=u.replace(/\s+/g,'')+'@supermercadodopovo.com.br';
    const {error}=await db.auth.signInWithPassword({email:u,password:f.s.value});
    if(error){$('#lgMsg').textContent=erroTxt(error);return}$('#login').hidden=true;aoEntrar()});
  let foi=false;const entrar=()=>{if(foi)return;foi=true;$('#login').hidden=true;aoEntrar()};
  // se o servidor não responder em 10 s, entra com a sessão guardada neste computador
  const temSessao=()=>{try{return Object.keys(localStorage).some(k=>/^sb-.*-auth-token$/.test(k))}catch(e){return false}};
  const t=setTimeout(()=>{if(!foi&&temSessao()){toast('O servidor está demorando para responder…');entrar()}},10000);
  db.auth.getSession().then(({data})=>{clearTimeout(t);if(data.session)entrar();else if(!foi){$('#login').hidden=false;setTimeout(()=>box.querySelector('input')?.focus(),50)}})
    .catch(()=>{clearTimeout(t);if(temSessao())entrar();else $('#login').hidden=false});
}
async function sair(){try{await db.auth.signOut()}catch(e){}location.reload()}

/* ---------- Regras de preço e balança ---------- */
const precoUnit=(p,q)=>p&&+p.atacado_qtd>0&&+p.atacado_preco>0&&q>=+p.atacado_qtd?+p.atacado_preco:(p?+p.preco:0);
function balanca(cod,produtos,conf){
  if(!/^2\d{12}$/.test(cod))return null;const n=+(conf&&conf.digitos)||4;const pc=cod.substr(1,n),val=+cod.substr(7,5);
  const p=produtos.find(x=>pesavel(x.unidade)&&/^\d+$/.test(x.codigo)&&+x.codigo===+pc);if(!p||!val)return null;
  const qq=conf&&conf.tipo==='peso'?r3(val/1000):r3(val/100/p.preco);return qq>0?{p,q:qq}:null}

/* ---------- Cupom ---------- */
const L=32,ln='-'.repeat(L),pad=(a,b)=>a+' '.repeat(Math.max(1,L-a.length-b.length))+b;
const centro=t=>' '.repeat(Math.max(0,Math.floor((L-t.length)/2)))+t;
function cab(loja){const pad0=cfg.loja||{};loja=loja||{};loja=Object.fromEntries([...new Set([...Object.keys(pad0),...Object.keys(loja)])].map(k=>[k,String(loja[k]??'').trim()||pad0[k]]));let s=centro((loja.nome||'Supermercado do Povo').toUpperCase())+'\n';
  if(loja.cnpj)s+=centro('CNPJ '+loja.cnpj)+'\n';if(loja.endereco)s+=centro(String(loja.endereco).slice(0,L))+'\n';if(loja.telefone)s+=centro('Tel. '+loja.telefone)+'\n';return s}
// nome comprido quebra em até 2 linhas, sem cortar palavra no meio quando der
function quebra(t){t=String(t||'').trim();if(t.length<=L)return t;let i=t.lastIndexOf(' ',L);if(i<L/2)i=L;
  const a=t.slice(0,i).trim(),b=t.slice(i).trim();return a+'\n'+(b.length>L?b.slice(0,L-1)+'…':b)}
function cupom(v,loja){
  let s=`${cab(loja)}${ln}\n${new Date(v.criado_em).toLocaleString('pt-BR')}\n${ln}\n`;
  v.itens.forEach(x=>{s+=quebra(x.nome)+'\n'+pad(`  ${qf(x.qtd)} ${x.unidade} x ${brl(x.preco)}`,brl(x.qtd*x.preco))+'\n'});
  const vol=v.itens.reduce((a,x)=>a+(pesavel(x.unidade)?1:+x.qtd),0);
  s+=ln+'\n'+pad('Itens: '+v.itens.length,'Volumes: '+qf(vol))+'\n'+pad('Subtotal',brl(v.subtotal))+'\n';if(+v.desconto)s+=pad('Desconto','-'+brl(v.desconto))+'\n';
  s+=pad('TOTAL',brl(v.total))+'\n';v.pagamentos.forEach(p=>s+=pad(p.forma,brl(p.valor))+'\n');
  if(+v.troco)s+=pad('Recebido em dinheiro',brl(v.recebido_dinheiro))+'\n'+pad('Troco',brl(v.troco))+'\n';
  if(v.status==='cancelada')s+=ln+'\n'+centro('*** VENDA CANCELADA ***')+'\n';
  s+=ln+'\n';if(loja&&loja.rodape)s+=centro(String(loja.rodape).slice(0,L))+'\n';return s}
function mostrarCupom(s){$('#cupom').textContent=s;$('#dC').showModal()}
/* Imprime o cupom numa página só, do tamanho exato do texto: a impressora não corta no meio
   (sem isso o Chrome divide em folhas de tamanho fixo e a guilhotina corta entre elas). */
function imprimir(t){const pa=$('#printArea');pa.textContent=t;
  const m=document.createElement('pre');m.className='cupomMedida';m.textContent=t;document.body.appendChild(m);
  const mm=Math.ceil(m.getBoundingClientRect().height*25.4/96)+12;m.remove();
  let st=document.getElementById('cupomPage');if(!st){st=document.createElement('style');st.id='cupomPage';document.head.appendChild(st)}
  st.textContent=`@media print{@page{size:80mm ${Math.max(60,mm)}mm;margin:3mm 3mm 0}}`;
  document.body.classList.add('imp-cupom');
  const fim=()=>{document.body.classList.remove('imp-cupom');st.textContent='';removeEventListener('afterprint',fim)};addEventListener('afterprint',fim);
  setTimeout(()=>{try{window.print()}catch(e){fim();toast('Impressão não disponível aqui')}},120)}

function relogio(){const t=()=>{const c=$('#clock');if(c)c.textContent=new Date().toLocaleString('pt-BR',{weekday:'short',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})};t();setInterval(t,20000)}

return{$,esc,brl,qf,r2,r3,dkey,hora,dataH,pesavel,sa,uuid,ls,toast,ask,cfg,configurado,db,erroTxt,ehRede,q,todos,telaLogin,sair,precoUnit,balanca,L,ln,pad,centro,cab,cupom,mostrarCupom,imprimir,relogio};
})();
