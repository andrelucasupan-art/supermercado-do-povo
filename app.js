/* Supermercado do Povo — sistema de caixa, estoque e gestão
   Dados guardados no navegador (localStorage). Tudo passa por load()/save(),
   então dá para trocar por Supabase depois sem mexer nas telas. */

new MutationObserver(()=>{for(const c of document.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}).observe(document,{childList:true,subtree:true});

{
const KEY='sp_sistema_v1';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const brl=v=>(+v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const qf=v=>(+v||0).toLocaleString('pt-BR',{maximumFractionDigits:3});
const r2=v=>Math.round(v*100)/100, r3=v=>Math.round(v*1000)/1000;
const dkey=d=>{d=new Date(d);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const hora=d=>new Date(d).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
const dataH=d=>new Date(d).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const toast=m=>{const t=$('#toast');t.textContent=m;t.style.display='block';clearTimeout(toast.h);toast.h=setTimeout(()=>t.style.display='none',3000)};
const pesavel=un=>un==='KG'||un==='L';

/* ---------- Dados ---------- */
const seedP=[
 ['7896006716112','Arroz Tipo 1 5kg','Mercearia','UN',21.9,27.99,40,10,10,26.49],
 ['7896102502121','Feijão Carioca 1kg','Mercearia','UN',6.2,8.49,60,15],
 ['7891910000197','Açúcar Cristal 1kg','Mercearia','UN',3.6,4.79,50,12],
 ['7896005800027','Café Torrado 500g','Mercearia','UN',14.5,19.9,25,8],
 ['7891107101621','Óleo de Soja 900ml','Mercearia','UN',5.4,7.29,36,10],
 ['7896079900128','Macarrão Espaguete 500g','Mercearia','UN',3.1,4.49,4,10],
 ['7891000100103','Leite Integral 1L','Laticínios','UN',4.3,5.69,48,24,12,5.29],
 ['7891000053508','Margarina 500g','Laticínios','UN',6.9,9.49,18,6],
 ['0001','Queijo Coalho','Laticínios','KG',32,44.9,6.5,2],
 ['0002','Carne Moída','Açougue','KG',29,38.9,12.4,5],
 ['0003','Frango Inteiro','Açougue','KG',10.5,14.99,0,4],
 ['0004','Banana Prata','Hortifruti','KG',3.2,5.49,22,8],
 ['0005','Tomate','Hortifruti','KG',4.8,7.99,9,6],
 ['7891024134702','Refrigerante Cola 2L','Bebidas','UN',6.8,9.99,30,12,6,8.99],
 ['7896045504831','Água Mineral 500ml','Bebidas','UN',0.9,2.0,96,24,12,1.5],
 ['7891150019508','Sabão em Pó 1kg','Limpeza','UN',9.8,13.9,14,6],
 ['7891024036013','Detergente 500ml','Limpeza','UN',1.6,2.49,3,10],
 ['7896090701025','Papel Higiênico 12un','Higiene','PCT',13.9,19.9,20,6],
 ['7891024132104','Creme Dental 90g','Higiene','UN',2.7,4.29,26,8],
 ['0006','Pão Francês','Padaria','KG',9,15.9,8,3]
];
function seed(){
  const prod=seedP.map(a=>({id:uid(),cod:a[0],nome:a[1],cat:a[2],un:a[3],custo:a[4],preco:a[5],est:a[6],min:a[7],atq:a[8]||0,atp:a[9]||0,val:''}));
  const em=d=>{const x=new Date();x.setDate(x.getDate()+d);return dkey(x)};
  prod[7].val=em(4);prod[6].val=em(6);
  const users=[{id:uid(),nome:'Dono',papel:'dono',pin:'1234'},{id:uid(),nome:'Caixa 1',papel:'operador',pin:'1111'}];
  const clientes=[{id:uid(),nome:'Maria da Silva',tel:'(84) 99999-0001',lim:300},{id:uid(),nome:'José Pereira',tel:'(84) 99999-0002',lim:150}];
  const V=[];const formas=['Dinheiro','PIX','PIX','Débito','Crédito'];let n=1;
  for(let d=29;d>=1;d--){const k=3+((d*7)%5);
    for(let i=0;i<k;i++){const dt=new Date();dt.setDate(dt.getDate()-d);dt.setHours(8+((i*3+d)%11),(i*17)%60);
      const its=[];for(let j=0;j<2+(i+d)%4;j++){const p=prod[(i*5+j*3+d)%(prod.length-3)];const q=pesavel(p.un)?r3(0.4+((i+j)%3)*0.35):1+((i+j)%3);its.push({pid:p.id,nome:p.nome,un:p.un,cat:p.cat,q,pr:p.preco,cu:p.custo})}
      const sub=r2(its.reduce((s,x)=>s+x.q*x.pr,0));
      V.push({id:uid(),n:n++,data:dt.toISOString(),its,sub,desc:0,total:sub,pags:[{f:formas[(i+d)%5],v:sub}],troco:0,status:'ok',op:i%2?'Caixa 1':'Dono'})}}
  const dv=new Date();dv.setDate(dv.getDate()-3);
  const p0=prod[1];V.push({id:uid(),n:n++,data:dv.toISOString(),its:[{pid:p0.id,nome:p0.nome,un:'UN',cat:p0.cat,q:5,pr:p0.preco,cu:p0.custo}],sub:42.45,desc:0,total:42.45,pags:[{f:'Fiado',v:42.45}],troco:0,status:'ok',op:'Caixa 1',cli:clientes[0].id});
  return{v:2,prod,vendas:V,movs:[],seq:n,users,clientes,recebs:[],caixas:[],caixa:null,
    cfg:{loja:{nome:'Supermercado do Povo',cnpj:'',end:'',tel:'',rodape:''},descMax:10,balDig:4,balTipo:'preco'}};
}
let DB;
function migrar(d){ // versões antigas continuam abrindo
  d.users??=[{id:uid(),nome:'Dono',papel:'dono',pin:'1234'}];
  d.clientes??=[];d.recebs??=[];d.caixas??=[];d.caixa??=null;d.movs??=[];
  d.cfg??={loja:{nome:'Supermercado do Povo',cnpj:'',end:'',tel:'',rodape:''},descMax:10,balDig:4,balTipo:'preco'};
  d.prod.forEach(p=>{p.atq??=0;p.atp??=0;p.val??=''});
  d.vendas.forEach(v=>{if(!v.pags)v.pags=[{f:v.forma||'Dinheiro',v:v.total}];v.its.forEach(x=>{const p=d.prod.find(y=>y.id===x.pid);x.cu??=p?p.custo:0;x.cat??=p?p.cat:'Outros'})});
  d.v=2;return d}
function load(){try{DB=JSON.parse(localStorage.getItem(KEY))}catch(e){DB=null}
  if(!DB||!Array.isArray(DB.prod))DB=seed();else migrar(DB)}
function save(){try{localStorage.setItem(KEY,JSON.stringify(DB))}catch(e){toast('Não foi possível salvar os dados neste navegador')}}
load();save();
const P=id=>DB.prod.find(p=>p.id===id);
const C=id=>DB.clientes.find(c=>c.id===id);
const user={nome:'',papel:'dono'}; // sem login: mercado de bairro
function mov(pid,tipo,qtd,mot){DB.movs.unshift({id:uid(),data:new Date().toISOString(),pid,tipo,qtd,mot,u:user?user.nome:''});if(DB.movs.length>3000)DB.movs.length=3000}
const vendasOk=()=>DB.vendas.filter(v=>v.status==='ok');
const deve=cid=>r2(vendasOk().filter(v=>v.cli===cid).reduce((s,v)=>s+v.pags.filter(p=>p.f==='Fiado').reduce((a,p)=>a+p.v,0),0)-DB.recebs.filter(r=>r.cli===cid).reduce((s,r)=>s+r.v,0));

/* ---------- Diálogos comuns ---------- */
let xFn=null;
function ask(msg,fn){$('#xMsg').textContent=msg;xFn=fn;$('#dX').showModal()}
$('#xOk').onclick=()=>{$('#dX').close();const f=xFn;xFn=null;f&&f()};
document.addEventListener('click',e=>{const b=e.target.closest('[data-close]');if(b)b.closest('dialog').close()});
function auth(msg,fn){fn()}

/* ---------- Navegação ---------- */
const views=['pdv','clientes','estoque','painel','produtos','vendas','relatorios','config'];
function show(){let v=location.hash.slice(1);if(!views.includes(v))v='pdv';
  document.querySelectorAll('.view').forEach(s=>s.classList.toggle('on',s.id==='v-'+v));
  document.querySelectorAll('#nav button').forEach(b=>b.dataset.v===v?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  $('#hNome').textContent=DB.cfg.loja.nome||'Supermercado do Povo';
  ({pdv:rPdv,clientes:rCli,estoque:rEst,painel:rPainel,produtos:rProd,vendas:rVendas,relatorios:rRel,config:rCfg})[v]();
  if(v==='pdv'&&DB.caixa)setTimeout(()=>$('#busca').focus(),0)}
$('#nav').onclick=e=>{const b=e.target.closest('button');if(b)location.hash=b.dataset.v};
addEventListener('hashchange',show);
const tick=()=>$('#clock').textContent=new Date().toLocaleString('pt-BR',{weekday:'short',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});tick();setInterval(tick,20000);

/* ---------- Abertura / fechamento de caixa ---------- */
function rPdv(){const ab=!!DB.caixa;$('#cxFechado').hidden=ab;$('#cxAberto').hidden=!ab;
  if(ab){$('#cxHora').textContent=dataH(DB.caixa.abertura);rCart();rCliSel()}
  else setTimeout(()=>$('#trocoIni').focus(),0)}
$('#abrirCx').onclick=()=>{const t=r2(+$('#trocoIni').value||0);
  DB.caixa={id:uid(),abertura:new Date().toISOString(),op:user.nome,troco:t,movs:[]};save();toast('Caixa aberto com '+brl(t)+' de troco');rPdv();$('#busca').focus()};
function resumoCx(cx){
  const vs=vendasOk().filter(v=>v.caixa===cx.id);const por={};
  vs.forEach(v=>v.pags.forEach(p=>por[p.f]=r2((por[p.f]||0)+p.v)));
  const trocoDado=r2(vs.reduce((s,v)=>s+(v.troco||0),0));
  const rec=DB.recebs.filter(r=>r.caixa===cx.id);const recDin=r2(rec.filter(r=>r.f==='Dinheiro').reduce((s,r)=>s+r.v,0));
  const sang=r2(cx.movs.filter(m=>m.t==='Sangria').reduce((s,m)=>s+m.v,0)),sup=r2(cx.movs.filter(m=>m.t==='Suprimento').reduce((s,m)=>s+m.v,0));
  const din=por['Dinheiro']||0;
  return{vs,por,rec,recDin,sang,sup,vendido:r2(vs.reduce((s,v)=>s+v.total,0)),esperado:r2(cx.troco+din+recDin+sup-sang),trocoDado}}
$('#btSangria').onclick=()=>{$('#formSang').reset();$('#dSang').showModal()};
$('#formSang').addEventListener('submit',e=>{e.preventDefault();const f=e.target.elements,t=f.t.value,v=r2(+f.v.value),m=f.m.value.trim();
  const fz=()=>{DB.caixa.movs.push({t,v,m,data:new Date().toISOString(),u:user.nome});save();$('#dSang').close();
    imprimir(`${cab()}${'-'.repeat(36)}\n${t.toUpperCase()}\n${new Date().toLocaleString('pt-BR')}\n${pad('Valor',brl(v))}\n${m?'Motivo: '+m+'\n':''}\n\nAssinatura: ____________________\n`);toast(t+' de '+brl(v)+' registrada')};
  t==='Sangria'?auth('Sangria de '+brl(v)+' precisa da autorização do dono.',fz):fz()});
$('#btFechar').onclick=()=>{if(cart.length)return toast('Finalize ou cancele a venda antes de fechar o caixa');
  const r=resumoCx(DB.caixa);
  const linhas=[['Troco inicial',DB.caixa.troco],...['Dinheiro','PIX','Débito','Crédito','Fiado'].map(f=>['Vendas em '+f,r.por[f]||0]),['Fiado recebido em dinheiro',r.recDin],['Suprimentos',r.sup],['Sangrias',-r.sang]];
  $('#fechB').innerHTML=linhas.map(l=>`<tr><td>${esc(l[0])}</td><td class="num">${brl(l[1])}</td></tr>`).join('')+`<tr><td><b>Dinheiro que deve ter na gaveta</b></td><td class="num"><b>${brl(r.esperado)}</b></td></tr>`;
  $('#formFech').reset();$('#fechDif').textContent='';$('#dFech').showModal()};
$('#formFech').elements.cont.oninput=e=>{const r=resumoCx(DB.caixa),d=r2((+e.target.value||0)-r.esperado);
  $('#fechDif').textContent=d===0?'Caixa batendo certinho.':d>0?`Sobrando ${brl(d)}.`:`Faltando ${brl(-d)}.`;$('#fechDif').style.color=d<0?'var(--red)':'var(--ok)'};
$('#formFech').addEventListener('submit',e=>{e.preventDefault();const cont=r2(+e.target.elements.cont.value||0);const cx=DB.caixa,r=resumoCx(cx);
  Object.assign(cx,{fechamento:new Date().toISOString(),opF:user.nome,vendido:r.vendido,esperado:r.esperado,contado:cont,dif:r2(cont-r.esperado),por:r.por});
  DB.caixas.unshift(cx);DB.caixa=null;save();$('#dFech').close();
  let s=`${cab()}${'-'.repeat(36)}\nFECHAMENTO DE CAIXA\nAbertura:   ${new Date(cx.abertura).toLocaleString('pt-BR')}\nFechamento: ${new Date(cx.fechamento).toLocaleString('pt-BR')}\n${'-'.repeat(36)}\n${pad('Vendas',String(r.vs.length))}\n`;
  Object.entries(r.por).forEach(([f,v])=>s+=pad(f,brl(v))+'\n');
  s+=`${pad('TOTAL VENDIDO',brl(r.vendido))}\n${'-'.repeat(36)}\n${pad('Troco inicial',brl(cx.troco))}\n${pad('Fiado recebido (din.)',brl(r.recDin))}\n${pad('Suprimentos',brl(r.sup))}\n${pad('Sangrias','-'+brl(r.sang))}\n${pad('Esperado na gaveta',brl(r.esperado))}\n${pad('Contado',brl(cont))}\n${pad('Diferença',brl(cx.dif))}\n${'-'.repeat(36)}\n`;
  mostrarCupom(s);imprimir(s);rPdv()});

/* ---------- Caixa (venda) ---------- */
let cart=[],forma='Dinheiro',pags=[],sel=-1,matches=[],lastPid=null,descAut=false;
const precoUnit=(p,q)=>p&&p.atq>0&&p.atp>0&&q>=p.atq?p.atp:(p?p.preco:0);
function find(t){t=t.toLowerCase();if(!t)return[];const ex=DB.prod.filter(p=>p.cod.toLowerCase()===t);if(ex.length)return ex;
  return DB.prod.filter(p=>p.nome.toLowerCase().includes(t)||p.cod.startsWith(t)).slice(0,8)}
function balanca(cod){ // etiqueta de balança: 2 + código + valor + dígito
  if(!/^2\d{12}$/.test(cod))return null;const n=+DB.cfg.balDig||4;const pc=cod.substr(1,n),val=+cod.substr(7,5);
  const p=DB.prod.find(x=>pesavel(x.un)&&/^\d+$/.test(x.cod)&&+x.cod===+pc);if(!p||!val)return null;
  const q=DB.cfg.balTipo==='peso'?r3(val/1000):r3(val/100/p.preco);return q>0?{p,q}:null}
function parseBusca(v){const m=v.match(/^\s*([\d.,]+)\s*\*\s*(.+)$/);return m?{q:parseFloat(m[1].replace(',','.'))||1,t:m[2].trim()}:{q:null,t:v.trim()}}
function rSug(){const {t}=parseBusca($('#busca').value);matches=find(t);const ul=$('#sugs');
  if(!t||!matches.length||/^\d{8,}$/.test(t)){ul.hidden=true;return}
  if(sel>=matches.length)sel=matches.length-1;
  ul.innerHTML=matches.map((p,i)=>`<li><button type="button" data-i="${i}" class="${i===sel?'act':''}"><span>${esc(p.nome)} <small style="opacity:.7">${esc(p.cod)}</small></span><span>${brl(p.preco)}/${esc(p.un)}</span></button></li>`).join('');ul.hidden=false}
let pend=null;
const phBusca='Bipe o código de barras ou digite o nome';
function addP(p,q){if(!p)return;
  if(q==null&&pesavel(p.un)){pend=p;$('#busca').value='';$('#busca').placeholder=`Peso de ${p.nome} em kg (ex.: 0,750) e Enter`;$('#sugs').hidden=true;return}
  if(q==null)q=1;
  const it=cart.find(x=>x.pid===p.id);if(it)it.q=r3(it.q+q);else cart.push({pid:p.id,nome:p.nome,un:p.un,cat:p.cat,q,cu:p.custo});lastPid=p.id;
  const noCart=cart.filter(x=>x.pid===p.id).reduce((s,x)=>s+x.q,0);if(p.est-noCart<0)toast('Atenção: '+p.nome+' com estoque insuficiente');
  $('#busca').value='';sel=-1;$('#sugs').hidden=true;rCart();$('#busca').focus()}
$('#busca').addEventListener('input',()=>{if(!pend){sel=-1;rSug()}});
$('#busca').addEventListener('keydown',e=>{
  if(pend&&e.key==='Enter'){e.preventDefault();const q=parseFloat($('#busca').value.replace(',','.'));const p=pend;pend=null;$('#busca').placeholder=phBusca;if(q>0)addP(p,r3(q));else{$('#busca').value='';toast('Peso inválido')}return}
  if(pend&&e.key==='Escape'){e.preventDefault();e.stopPropagation();pend=null;$('#busca').placeholder=phBusca;$('#busca').value='';return}
  if(e.key==='ArrowDown'){e.preventDefault();sel=Math.min(sel+1,matches.length-1);rSug()}
  else if(e.key==='ArrowUp'){e.preventDefault();sel=Math.max(sel-1,0);rSug()}
  else if(e.key==='Delete'&&!$('#busca').value&&cart.length){e.preventDefault();const i=cart.findIndex(x=>x.pid===lastPid);const x=cart.splice(i<0?cart.length-1:i,1)[0];lastPid=cart.length?cart[cart.length-1].pid:null;rCart();toast('Removido: '+x.nome)}
  else if(e.key==='Enter'){e.preventDefault();const {q,t}=parseBusca($('#busca').value);if(!t)return;
    const m=find(t);const p=sel>=0?matches[sel]:(m.length===1?m[0]:m.find(x=>x.cod===t));
    if(p)return addP(p,q);const b=balanca(t);if(b)return addP(b.p,b.q);toast('Produto não encontrado: '+t)}});
$('#sugs').onclick=e=>{const b=e.target.closest('button');if(!b)return;const {q}=parseBusca($('#busca').value);addP(matches[+b.dataset.i],q)};
function linhaPr(x){return precoUnit(P(x.pid),x.q)||x.pr||0}
const sub=()=>r2(cart.reduce((s,x)=>s+x.q*linhaPr(x),0));
const desc=()=>Math.min(sub(),r2(+$('#desc').value||0));
const total=()=>Math.max(0,r2(sub()-desc()));
const pago=()=>r2(pags.reduce((s,p)=>s+p.v,0));
const falta=()=>Math.max(0,r2(total()-pago()));
function rCart(){
  $('#cartB').innerHTML=cart.map((x,i)=>{const pr=linhaPr(x),p=P(x.pid),at=p&&pr<p.preco;return`<tr class="${x.pid===lastPid?'last':''}"><td><b>${esc(x.nome)}</b>${at?' <span class="tag t-ok">atacado</span>':''}</td><td><span class="q"><button type="button" data-a="-" data-i="${i}" aria-label="Diminuir">−</button><input data-i="${i}" value="${qf(x.q)}" aria-label="Quantidade"><button type="button" data-a="+" data-i="${i}" aria-label="Aumentar">+</button> <small>${esc(x.un)}</small></span></td><td class="num">${brl(pr)}</td><td class="num"><b>${brl(x.q*pr)}</b></td><td><button type="button" class="g mini" data-a="x" data-i="${i}">Remover</button></td></tr>`}).join('');
  $('#cartE').style.display=cart.length?'none':'block';
  const vol=cart.reduce((a,x)=>a+(pesavel(x.un)?1:x.q),0);
  $('#tItens').textContent=cart.length+' / '+qf(vol);$('#tSub').textContent=brl(sub());$('#tTotal').textContent=brl(total());rPag()}
function rPag(){
  $('#pay').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.p===forma));
  $('#cliBox').hidden=forma!=='Fiado';
  $('#pags').innerHTML=pags.map((p,i)=>`<li><span>${esc(p.f)}${p.cli?' · '+esc(C(p.cli)?.nome||''):''}</span><span>${brl(p.v)} <button type="button" data-rp="${i}">tirar</button></span></li>`).join('');
  $('#restBox').hidden=!pags.length;$('#tRest').textContent=brl(falta());
  const din=forma==='Dinheiro';$('#lbReceb').textContent=din?'Valor recebido (R$)':'Valor nesta forma (R$) — vazio = o que falta';
  const r=+$('#receb').value||0;$('#trocoBox').hidden=!din;$('#troco').textContent=brl(din&&r>falta()?r-falta():0);
  if(forma==='Fiado')rCliInfo()}
function rCliSel(){const v=$('#cliSel').value;$('#cliSel').innerHTML='<option value="">Escolha o cliente…</option>'+DB.clientes.slice().sort((a,b)=>a.nome.localeCompare(b.nome)).map(c=>`<option value="${c.id}">${esc(c.nome)}</option>`).join('');$('#cliSel').value=v}
function rCliInfo(){const c=C($('#cliSel').value);$('#cliInfo').textContent=c?`Deve ${brl(deve(c.id))} · limite ${brl(c.lim)} · disponível ${brl(Math.max(0,c.lim-deve(c.id)))}`:'Cadastre clientes na aba Clientes.'}
$('#cliSel').onchange=rCliInfo;
let editQ=()=>{const i=cart.findIndex(x=>x.pid===lastPid);const inp=$(`#cartB input[data-i="${i<0?cart.length-1:i}"]`);if(inp){inp.focus();inp.select()}};
$('#cartB').addEventListener('focusin',e=>{if(e.target.matches('input'))e.target.select()});
$('#cartB').addEventListener('keydown',e=>{if(e.target.matches('input')&&e.key==='Enter'){e.preventDefault();e.target.blur();$('#busca').focus()}});
$('#cartB').onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.i,x=cart[i],st=pesavel(x.un)?0.1:1;lastPid=x.pid;
  if(b.dataset.a==='+')x.q=r3(x.q+st);if(b.dataset.a==='-')x.q=r3(x.q-st);if(b.dataset.a==='x'||x.q<=0)cart.splice(i,1);rCart()};
$('#cartB').onchange=e=>{const i=+e.target.dataset.i,q=parseFloat(e.target.value.replace(',','.'));if(q>0){cart[i].q=r3(q);lastPid=cart[i].pid}else cart.splice(i,1);rCart()};
$('#desc').oninput=()=>{descAut=false;rCart()};$('#receb').oninput=rPag;
$('#pay').onclick=e=>{const b=e.target.closest('button');if(!b)return;forma=b.dataset.p;rPag();(forma==='Fiado'?$('#cliSel'):$('#receb')).focus()};
$('#pags').onclick=e=>{const b=e.target.closest('[data-rp]');if(b){pags.splice(+b.dataset.rp,1);rPag()}};
function validaFiado(v){const c=C($('#cliSel').value);if(!c){toast('Escolha o cliente do fiado');$('#cliSel').focus();return null}
  const ja=pags.filter(p=>p.cli===c.id).reduce((s,p)=>s+p.v,0);
  if(deve(c.id)+ja+v>c.lim+0.001){toast(`${c.nome} passaria do limite de ${brl(c.lim)}`);return null}return c}
$('#dividir').onclick=()=>{if(!cart.length)return toast('Nenhum item na venda');const f=falta();if(f<=0)return toast('Já está tudo pago');
  let v=r2(+$('#receb').value||0);if(!v)return toast('Digite quanto vai pagar nesta forma');if(v>=f)return toast('Esse valor já paga tudo: é só finalizar (F4)');
  const p={f:forma,v};if(forma==='Fiado'){const c=validaFiado(v);if(!c)return;p.cli=c.id}
  pags.push(p);$('#receb').value='';forma=forma==='Dinheiro'?'PIX':'Dinheiro';rPag();$('#receb').focus();toast('Agora escolha como paga o restante: '+brl(falta()))};
function finalizar(){
  if(!DB.caixa)return toast('Abra o caixa primeiro');
  if(!cart.length)return toast('Nenhum item na venda');
  const f=falta(),ps=pags.map(p=>({...p}));let troco=0;
  if(f>0){const r=r2(+$('#receb').value||0);
    if(forma==='Dinheiro'){if(r&&r<f)return toast(`Valor recebido menor que o que falta (${brl(f)}). Use Dividir para pagar parte em outra forma.`);troco=r?r2(r-f):0;ps.push({f:'Dinheiro',v:f})}
    else if(forma==='Fiado'){const c=validaFiado(f);if(!c)return;ps.push({f:'Fiado',v:f,cli:c.id})}
    else{if(r&&r<f)return toast(`Valor menor que o que falta (${brl(f)}). Use Dividir.`);ps.push({f:forma,v:f})}}
  const fiado=ps.find(p=>p.f==='Fiado');
  const its=cart.map(x=>({pid:x.pid,nome:x.nome,un:x.un,cat:x.cat,q:x.q,pr:linhaPr(x),cu:x.cu}));
  const v={id:uid(),n:DB.seq++,data:new Date().toISOString(),its,sub:sub(),desc:desc(),total:total(),pags:ps.map(p=>({f:p.f,v:p.v})),troco,status:'ok',op:user.nome,caixa:DB.caixa.id,cli:fiado?fiado.cli:undefined,receb:ps.filter(p=>p.f==='Dinheiro').reduce((s,p)=>s+p.v,0)+troco};
  v.its.forEach(x=>{const p=P(x.pid);if(p){p.est=r3(p.est-x.q);mov(p.id,'Venda',-x.q,'Venda nº '+v.n)}});
  DB.vendas.push(v);save();
  const s=cupomTxt(v);mostrarCupom(s);imprimir(s);
  cart=[];pags=[];forma='Dinheiro';descAut=false;$('#desc').value=0;$('#receb').value='';$('#cliSel').value='';rCart()}
const L=36,ln='-'.repeat(L),pad=(a,b)=>a+' '.repeat(Math.max(1,L-a.length-b.length))+b;
const centro=t=>' '.repeat(Math.max(0,Math.floor((L-t.length)/2)))+t;
function cab(){const l=DB.cfg.loja;let s=centro((l.nome||'Supermercado do Povo').toUpperCase())+'\n';
  if(l.cnpj)s+=centro('CNPJ '+l.cnpj)+'\n';if(l.end)s+=centro(l.end.slice(0,L))+'\n';if(l.tel)s+=centro('Tel. '+l.tel)+'\n';return s}
function cupomTxt(v){
  let s=`${cab()}${ln}\n${new Date(v.data).toLocaleString('pt-BR')}\n${ln}\n`;
  v.its.forEach(x=>{s+=x.nome.slice(0,L)+'\n'+pad(`  ${qf(x.q)} ${x.un} x ${brl(x.pr)}`,brl(x.q*x.pr))+'\n'});
  const vol=v.its.reduce((a,x)=>a+(pesavel(x.un)?1:x.q),0);
  s+=ln+'\n'+pad('Itens: '+v.its.length,'Volumes: '+qf(vol))+'\n'+pad('Subtotal',brl(v.sub))+'\n';if(v.desc)s+=pad('Desconto','-'+brl(v.desc))+'\n';
  s+=pad('TOTAL',brl(v.total))+'\n';
  v.pags.forEach(p=>s+=pad(p.f,brl(p.v))+'\n');
  if(v.troco)s+=pad('Recebido em dinheiro',brl(v.receb))+'\n'+pad('Troco',brl(v.troco))+'\n';
  if(v.cli){const c=C(v.cli);s+=ln+'\nFIADO: '+(c?c.nome:'')+'\n'+pad('Saldo devedor',brl(deve(v.cli)))+'\n\n\nAssinatura: ____________________\n'}
  s+=ln+'\n';if(DB.cfg.loja.rodape)s+=centro(DB.cfg.loja.rodape.slice(0,L))+'\n';return s}
function mostrarCupom(s){$('#cupom').textContent=s;$('#dC').showModal()}
function imprimir(t){$('#printArea').textContent=t;setTimeout(()=>{try{window.print()}catch(e){toast('Impressão não disponível aqui')}},120)}
$('#prC').onclick=()=>imprimir($('#cupom').textContent);
$('#cpC').onclick=()=>navigator.clipboard.writeText($('#cupom').textContent).then(()=>toast('Copiado'),()=>toast('Não foi possível copiar'));
$('#fin').onclick=finalizar;
$('#canc').onclick=()=>cart.length&&ask('Cancelar a venda em andamento? Os itens serão removidos.',()=>{cart=[];pags=[];descAut=false;$('#desc').value=0;$('#receb').value='';rCart();$('#busca').focus()});
$('#dC').addEventListener('close',()=>{if(DB.caixa&&location.hash.slice(1)!=='vendas')$('#busca').focus()});

/* consulta de preço */
$('#btConsulta').onclick=()=>{$('#consBusca').value='';$('#consRes').innerHTML='';$('#dCons').showModal();$('#consBusca').focus()};
$('#consBusca').addEventListener('keydown',e=>{if(e.key!=='Enter')return;e.preventDefault();const t=e.target.value.trim();const m=find(t);const b=balanca(t);
  const p=m[0]||(b&&b.p);e.target.select();
  if(!p){$('#consRes').innerHTML='<p>Produto não encontrado.</p>';return}
  $('#consRes').innerHTML=`<p style="margin:0;font-weight:600;font-size:20px">${esc(p.nome)}</p><div class="consulta">${brl(p.preco)} <small style="font-size:20px">/ ${esc(p.un)}</small></div>${p.atq>0&&p.atp>0?`<p style="margin:0">Atacado: ${brl(p.atp)} a partir de ${qf(p.atq)} ${esc(p.un)}</p>`:''}<p class="note">Estoque: ${qf(p.est)} ${esc(p.un)} · código ${esc(p.cod)}</p>`});
$('#btAjuda').onclick=()=>$('#dAjuda').showModal();

/* atalhos */
addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]'))return;
  const v=location.hash.slice(1)||'pdv';if(v!=='pdv'||!DB.caixa)return;
  const k=e.key,go=f=>{e.preventDefault();f()};
  if(k==='F1')go(()=>$('#dAjuda').showModal());
  else if(k==='F2')go(()=>$('#busca').focus());
  else if(k==='F3')go(editQ);
  else if(k==='F4')go(finalizar);
  else if(k==='F5')go(()=>{const fs=['Dinheiro','PIX','Débito','Crédito','Fiado'];forma=fs[(fs.indexOf(forma)+1)%fs.length];rPag();toast('Pagamento: '+forma)});
  else if(k==='F6')go(()=>{$('#desc').focus();$('#desc').select()});
  else if(k==='F7')go(()=>$('#btConsulta').click());
  else if(k==='F8')go(()=>$('#btSangria').click());
  else if(k==='F9')go(()=>$('#btFechar').click());
  else if(k==='Escape'&&cart.length)go(()=>$('#canc').click())});

/* ---------- Clientes / fiado ---------- */
function rCli(){const f=$('#fCli').value.toLowerCase();const L2=DB.clientes.filter(c=>!f||c.nome.toLowerCase().includes(f)).sort((a,b)=>deve(b.id)-deve(a.id));
  const tot=r2(DB.clientes.reduce((s,c)=>s+Math.max(0,deve(c.id)),0));
  $('#cliK').innerHTML=[['hot',brl(tot),'Total a receber do fiado'],['',DB.clientes.filter(c=>deve(c.id)>0).length,'Clientes devendo'],['',DB.clientes.length,'Clientes cadastrados']].map(k=>`<div class="kpi ${k[0]}"><b>${k[1]}</b><span>${k[2]}</span></div>`).join('');
  $('#tCli').innerHTML=L2.map(c=>{const d=deve(c.id);return`<tr><td><b>${esc(c.nome)}</b></td><td>${esc(c.tel)}</td><td class="num">${brl(c.lim)}</td><td class="num" style="color:${d>0?'var(--red)':'inherit'}"><b>${brl(d)}</b>${d>c.lim?' <span class="tag t-zero">acima do limite</span>':''}</td><td><button class="p mini" data-rec="${c.id}">Receber</button> <button class="g mini" data-hist="${c.id}">Extrato</button> <button class="g mini" data-ed="${c.id}">Editar</button></td></tr>`}).join('')||'<tr><td colspan="5" class="note">Nenhum cliente cadastrado.</td></tr>'}
$('#fCli').oninput=rCli;
let cliEd=null;
function openCli(c){cliEd=c?c.id:null;const f=$('#formCli');f.reset();$('#dClit').textContent=c?'Editar cliente':'Novo cliente';if(c){f.elements.nome.value=c.nome;f.elements.tel.value=c.tel||'';f.elements.lim.value=c.lim}$('#dCli').showModal()}
$('#novoCli').onclick=()=>openCli();
$('#formCli').addEventListener('submit',e=>{e.preventDefault();const f=e.target.elements;const d={nome:f.nome.value.trim(),tel:f.tel.value.trim(),lim:r2(+f.lim.value||0)};
  const fz=()=>{if(cliEd)Object.assign(C(cliEd),d);else DB.clientes.push({id:uid(),...d});save();$('#dCli').close();rCli();rCliSel();toast('Cliente salvo')};
  cliEd&&d.lim>C(cliEd).lim?auth('Aumentar o limite de fiado precisa do dono.',fz):fz()});
let cliRec=null;
$('#tCli').onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.ed)openCli(C(b.dataset.ed));
  if(b.dataset.rec){cliRec=b.dataset.rec;const c=C(cliRec);$('#formRec').reset();$('#recInfo').textContent=`${c.nome} deve ${brl(deve(c.id))}.`;$('#formRec').elements.v.value=Math.max(0,deve(c.id)).toFixed(2);$('#dRec').showModal()}
  if(b.dataset.hist){const c=C(b.dataset.hist);$('#hTit').textContent='Extrato de '+c.nome+' — deve '+brl(deve(c.id));
    const ev=[...vendasOk().filter(v=>v.cli===c.id).map(v=>({d:v.data,o:'Compra nº '+v.n+' (fiado)',v:v.pags.filter(p=>p.f==='Fiado').reduce((s,p)=>s+p.v,0)})),...DB.recebs.filter(r=>r.cli===c.id).map(r=>({d:r.data,o:'Pagamento ('+r.f+')',v:-r.v}))].sort((a,b)=>b.d.localeCompare(a.d));
    $('#hB').innerHTML=ev.map(x=>`<tr><td>${dataH(x.d)}</td><td>${esc(x.o)}</td><td class="num" style="color:${x.v<0?'var(--ok)':'inherit'}">${brl(x.v)}</td></tr>`).join('')||'<tr><td colspan="3" class="note">Sem movimentação.</td></tr>';$('#dHist').showModal()}};
$('#formRec').addEventListener('submit',e=>{e.preventDefault();const f=e.target.elements,v=r2(+f.v.value),c=C(cliRec);if(!(v>0))return;
  const r={id:uid(),cli:c.id,v,f:f.f.value,data:new Date().toISOString(),u:user.nome,caixa:DB.caixa?DB.caixa.id:null};DB.recebs.push(r);save();$('#dRec').close();rCli();
  const s=`${cab()}${ln}\nRECIBO DE PAGAMENTO - FIADO\n${new Date().toLocaleString('pt-BR')}\n${ln}\nCliente: ${c.nome}\n${pad('Valor pago',brl(v))}\n${pad('Forma',r.f)}\n${pad('Saldo restante',brl(deve(c.id)))}\n${ln}\n`;
  mostrarCupom(s);imprimir(s)});

/* ---------- Painel ---------- */
function bars(el,rows,fmt){const mx=Math.max(1,...rows.map(r=>Math.abs(r[1])));
  el.innerHTML=rows.length?rows.map(r=>`<div class="bar"><span>${esc(r[0])}</span><i style="width:${Math.abs(r[1])/mx*100}%"></i><span class="num">${fmt(r[1])}</span></div>`).join(''):'<p class="note">Sem dados ainda.</p>'}
const st=p=>p.est<=0?'<span class="tag t-zero">Zerado</span>':p.est<=p.min?'<span class="tag t-low">Baixo</span>':'<span class="tag t-ok">OK</span>';
const lucroV=v=>{const custo=v.its.reduce((s,x)=>s+x.q*(x.cu||0),0);return r2(v.total-custo)};
function rPainel(){const hoje=dkey(new Date()),vh=vendasOk().filter(v=>dkey(v.data)===hoje);const fat=vh.reduce((s,v)=>s+v.total,0),luc=vh.reduce((s,v)=>s+lucroV(v),0);
  const low=DB.prod.filter(p=>p.est<=p.min);
  $('#kpis').innerHTML=[['hot',brl(fat),'Faturamento hoje'],['',brl(luc),'Lucro bruto hoje'],['',vh.length,'Vendas hoje'],['',brl(vh.length?fat/vh.length:0),'Ticket médio'],['',low.length,'Produtos para repor']].map(k=>`<div class="kpi ${k[0]}"><b>${k[1]}</b><span>${k[2]}</span></div>`).join('');
  const d7=[];for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);const k=dkey(d);d7.push([i?d.toLocaleDateString('pt-BR',{weekday:'short',day:'2-digit'}):'Hoje',vendasOk().filter(v=>dkey(v.data)===k).reduce((s,v)=>s+v.total,0)])}
  bars($('#g7'),d7,brl);
  $('#repor').innerHTML=low.length?`<table class="stack"><thead><tr><th>Produto</th><th class="num">Atual</th><th class="num">Mínimo</th></tr></thead><tbody>${low.sort((a,b)=>a.est-b.est).map(p=>`<tr><td>${esc(p.nome)} ${st(p)}</td><td class="num">${qf(p.est)} ${esc(p.un)}</td><td class="num">${qf(p.min)}</td></tr>`).join('')}</tbody></table>`:'<p class="note">Tudo abastecido.</p>';
  const lim=new Date();lim.setDate(lim.getDate()+7);const lk=dkey(lim);
  const vc=DB.prod.filter(p=>p.val&&p.val<=lk&&p.est>0).sort((a,b)=>a.val.localeCompare(b.val));
  $('#vencer').innerHTML=vc.length?`<table class="stack"><thead><tr><th>Produto</th><th>Vence</th><th class="num">Estoque</th></tr></thead><tbody>${vc.map(p=>`<tr><td>${esc(p.nome)}</td><td>${p.val<hoje?'<span class="tag t-zero">Vencido</span> ':''}${new Date(p.val+'T12:00').toLocaleDateString('pt-BR')}</td><td class="num">${qf(p.est)} ${esc(p.un)}</td></tr>`).join('')}</tbody></table>`:'<p class="note">Nada vencendo nos próximos 7 dias.</p>';
  const fm={};vh.forEach(v=>v.pags.forEach(p=>fm[p.f]=(fm[p.f]||0)+p.v));bars($('#formas'),Object.entries(fm).sort((a,b)=>b[1]-a[1]),brl)}

/* ---------- Produtos ---------- */
function cats(){const c=[...new Set(DB.prod.map(p=>p.cat))].sort();$('#cats').innerHTML=c.map(x=>`<option value="${esc(x)}">`).join('');
  const cur=$('#fCat').value;$('#fCat').innerHTML='<option value="">Todas as categorias</option>'+c.map(x=>`<option ${x===cur?'selected':''}>${esc(x)}</option>`).join('')}
function rProd(){cats();const f=$('#fP').value.toLowerCase(),c=$('#fCat').value;
  const L2=DB.prod.filter(p=>(!c||p.cat===c)&&(!f||(p.nome+' '+p.cod+' '+p.cat).toLowerCase().includes(f))).sort((a,b)=>a.nome.localeCompare(b.nome));
  $('#tP').innerHTML=L2.slice(0,500).map(p=>`<tr><td>${esc(p.cod)}</td><td><b>${esc(p.nome)}</b>${p.atq>0&&p.atp>0?` <span class="tag t-ok">atacado ${qf(p.atq)}+ ${brl(p.atp)}</span>`:''}</td><td>${esc(p.cat)}</td><td class="num">${brl(p.custo)}</td><td class="num"><b>${brl(p.preco)}</b></td><td class="num">${p.custo?((p.preco/p.custo-1)*100).toFixed(0)+'%':'—'}</td><td class="num">${qf(p.est)} ${esc(p.un)} ${st(p)}</td><td><button class="g mini" data-e="${p.id}">Editar</button> <button class="g mini" data-d="${p.id}">Excluir</button></td></tr>`).join('')||'<tr><td colspan="8" class="note">Nenhum produto encontrado.</td></tr>'}
$('#fP').oninput=rProd;$('#fCat').onchange=rProd;
let editId=null;const fP=$('#formP');
function openP(p){editId=p?p.id:null;fP.reset();$('#dPt').textContent=p?'Editar produto':'Novo produto';$('#lEst').style.display=p?'none':'grid';
  if(p)['cod','cat','nome','un','min','custo','preco','val'].forEach(k=>fP.elements[k].value=p[k]??'');if(p){fP.elements.atq.value=p.atq||'';fP.elements.atp.value=p.atp||''}
  margem();$('#dP').showModal();fP.elements.cod.focus()}
function margem(){const c=+fP.elements.custo.value,v=+fP.elements.preco.value;$('#marg').textContent=c&&v?`Margem sobre o custo: ${((v/c-1)*100).toFixed(1)}% · Lucro por unidade: ${brl(v-c)}`:''}
fP.oninput=margem;
$('#novoP').onclick=()=>openP();
$('#tP').onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.e)openP(P(b.dataset.e));
  if(b.dataset.d){const p=P(b.dataset.d);ask(`Excluir "${p.nome}"? O histórico de vendas continua guardado.`,()=>{DB.prod=DB.prod.filter(x=>x.id!==p.id);save();rProd();toast('Produto excluído')})}};
fP.addEventListener('submit',e=>{e.preventDefault();const g=k=>fP.elements[k].value.trim();
  const dup=DB.prod.find(p=>p.cod===g('cod')&&p.id!==editId);if(dup)return toast('Já existe produto com esse código: '+dup.nome);
  const d={cod:g('cod'),cat:g('cat'),nome:g('nome'),un:g('un'),min:+g('min')||0,custo:+g('custo')||0,preco:+g('preco')||0,atq:+g('atq')||0,atp:+g('atp')||0,val:g('val')};
  if(editId){const p=P(editId);if(p.preco!==d.preco)mov(p.id,'Preço',0,`${brl(p.preco)} → ${brl(d.preco)}`);Object.assign(p,d);toast('Produto atualizado')}
  else{const p={id:uid(),...d,est:+g('est')||0};DB.prod.push(p);if(p.est)mov(p.id,'Entrada',p.est,'Estoque inicial');toast('Produto cadastrado')}
  save();$('#dP').close();rProd()});
/* planilha */
const num=s=>{s=String(s??'').trim().replace(/[R$\s]/g,'');if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');return parseFloat(s)||0};
$('#impCsv').onclick=()=>$('#fileCsv').click();
$('#fileCsv').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;let t=await f.text();t=t.replace(/^﻿/,'');
  const linhas=t.split(/\r?\n/).filter(l=>l.trim());if(!linhas.length)return;const sep=(linhas[0].match(/;/g)||[]).length>=(linhas[0].match(/,/g)||[]).length?';':',';
  const split=l=>{const r=[];let cur='',q=false;for(const ch of l){if(ch==='"')q=!q;else if(ch===sep&&!q){r.push(cur);cur=''}else cur+=ch}r.push(cur);return r.map(x=>x.trim())};
  let rows=linhas.map(split);if(/c[oó]d/i.test(rows[0][0]))rows=rows.slice(1);
  let novos=0,atual=0;
  rows.forEach(r=>{const [cod,nome,cat,un,custo,preco,est,min]=r;if(!cod||!nome)return;
    const d={cod,nome,cat:cat||'Outros',un:['UN','KG','L','CX','PCT'].includes((un||'').toUpperCase())?un.toUpperCase():'UN',custo:num(custo),preco:num(preco),min:min?num(min):5};
    const p=DB.prod.find(x=>x.cod===cod);
    if(p){Object.assign(p,d);if(est!==undefined&&est!==''){const n=num(est);if(n!==p.est){mov(p.id,'Ajuste',r3(n-p.est),'Importação de planilha');p.est=n}}atual++}
    else{const np={id:uid(),...d,est:num(est),atq:0,atp:0,val:''};DB.prod.push(np);if(np.est)mov(np.id,'Entrada',np.est,'Importação de planilha');novos++}});
  save();rProd();toast(`Planilha importada: ${novos} novos, ${atual} atualizados`)};
function baixar(nome,conteudo,tipo){try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([conteudo],{type:tipo}));a.download=nome;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)}catch(e){toast('Download bloqueado neste navegador')}}
$('#expCsv').onclick=()=>{const q=s=>/[;"\n]/.test(s)?'"'+String(s).replace(/"/g,'""')+'"':s;const f=n=>String(n).replace('.',',');
  const t='codigo;nome;categoria;unidade;custo;preco;estoque;minimo\n'+DB.prod.map(p=>[q(p.cod),q(p.nome),q(p.cat),p.un,f(p.custo),f(p.preco),f(p.est),f(p.min)].join(';')).join('\n');
  baixar('produtos-'+dkey(new Date())+'.csv','﻿'+t,'text/csv;charset=utf-8')};

/* ---------- Estoque ---------- */
function rEst(){const f=$('#fE').value.toLowerCase(),s=$('#fSt').value;
  const vc=DB.prod.reduce((a,p)=>a+Math.max(0,p.est)*p.custo,0),vv=DB.prod.reduce((a,p)=>a+Math.max(0,p.est)*p.preco,0);
  $('#eK').innerHTML=[['hot',brl(vc),'Estoque a preço de custo'],['',brl(vv),'Estoque a preço de venda'],['',DB.prod.filter(p=>p.est>0&&p.est<=p.min).length,'Com estoque baixo'],['',DB.prod.filter(p=>p.est<=0).length,'Zerados']].map(k=>`<div class="kpi ${k[0]}"><b>${k[1]}</b><span>${k[2]}</span></div>`).join('');
  const L2=DB.prod.filter(p=>(!f||p.nome.toLowerCase().includes(f)||p.cod.includes(f))&&(!s||(s==='zero'?p.est<=0:p.est>0&&p.est<=p.min))).sort((a,b)=>(a.est/(a.min||1))-(b.est/(b.min||1)));
  $('#tE').innerHTML=L2.slice(0,500).map(p=>`<tr><td><b>${esc(p.nome)}</b> <small class="note">${esc(p.cod)}</small></td><td class="num">${qf(p.est)} ${esc(p.un)}</td><td class="num">${qf(p.min)}</td><td>${st(p)}</td><td class="num">${brl(Math.max(0,p.est)*p.custo)}</td><td><button class="g mini" data-m="${p.id}">Movimentar</button></td></tr>`).join('')||'<tr><td colspan="6" class="note">Nada encontrado.</td></tr>';
  $('#tM').innerHTML=DB.movs.slice(0,50).map(m=>{const p=P(m.pid);return`<tr><td>${dataH(m.data)}</td><td>${esc(p?p.nome:'(excluído)')}</td><td>${esc(m.tipo)}</td><td class="num" style="color:${m.qtd<0?'var(--red)':'var(--ok)'}">${m.tipo==='Preço'?'':(m.qtd>0?'+':'')+qf(m.qtd)}</td><td>${esc(m.mot)}</td></tr>`}).join('')||'<tr><td colspan="5" class="note">Nenhuma movimentação ainda.</td></tr>'}
$('#fE').oninput=rEst;$('#fSt').onchange=rEst;
const fM=$('#formM');
function openM(pid){fM.reset();fM.elements.pid.innerHTML=DB.prod.slice().sort((a,b)=>a.nome.localeCompare(b.nome)).map(p=>`<option value="${p.id}">${esc(p.nome)} (atual: ${qf(p.est)} ${esc(p.un)})</option>`).join('');if(pid)fM.elements.pid.value=pid;lq();$('#mBusca').value='';$('#dM').showModal();(pid?fM.elements.qtd:$('#mBusca')).focus()}
$('#mBusca').addEventListener('keydown',e=>{if(e.key!=='Enter')return;e.preventDefault();const t=e.target.value.trim().toLowerCase();if(!t)return;
  const p=DB.prod.find(x=>x.cod.toLowerCase()===t)||DB.prod.find(x=>x.nome.toLowerCase().includes(t));if(!p)return toast('Produto não encontrado: '+t);
  fM.elements.pid.value=p.id;e.target.value='';toast(p.nome+' selecionado');fM.elements.qtd.focus()});
const lq=()=>$('#lQ').textContent=fM.elements.tipo.value==='Ajuste'?'Quantidade contada (novo saldo)':'Quantidade';
fM.elements.tipo.onchange=lq;
$('#movE').onclick=()=>openM();$('#tE').onclick=e=>{const b=e.target.closest('[data-m]');if(b)openM(b.dataset.m)};
fM.addEventListener('submit',e=>{e.preventDefault();const p=P(fM.elements.pid.value),t=fM.elements.tipo.value,q=+fM.elements.qtd.value,m=fM.elements.mot.value.trim();
  if(!p||!(q>=0))return;const d=t==='Entrada'?q:t==='Saída'?-q:r3(q-p.est);
  const fz=()=>{p.est=r3(p.est+d);mov(p.id,t,d,m||'—');save();$('#dM').close();rEst();toast(`${p.nome}: estoque agora ${qf(p.est)} ${p.un}`)};
  t==='Entrada'?fz():auth(t+' de estoque precisa da autorização do dono.',fz)});

/* ---------- Vendas ---------- */
$('#fD').value=dkey(new Date());
function rVendas(){const d=$('#fD').value;const L2=DB.vendas.filter(v=>dkey(v.data)===d).sort((a,b)=>b.n-a.n);const o=L2.filter(v=>v.status==='ok');
  const t=o.reduce((s,v)=>s+v.total,0);
  $('#vK').innerHTML=[['hot',brl(t),'Total do dia'],['',brl(o.reduce((s,v)=>s+lucroV(v),0)),'Lucro bruto do dia'],['',o.length,'Vendas concluídas'],['',L2.length-o.length,'Canceladas']].map(k=>`<div class="kpi ${k[0]}"><b>${k[1]}</b><span>${k[2]}</span></div>`).join('');
  $('#tV').innerHTML=L2.map(v=>`<tr style="${v.status!=='ok'?'opacity:.55':''}"><td>${v.n}</td><td>${hora(v.data)}</td><td class="num">${v.its.length}</td><td>${esc(v.pags.map(p=>p.f).join(' + '))}</td><td class="num"><b>${brl(v.total)}</b></td><td>${v.status==='ok'?'<span class="tag t-ok">Concluída</span>':'<span class="tag t-zero">Cancelada</span>'}</td><td><button class="g mini" data-c="${v.id}">Cupom</button> ${v.status==='ok'?`<button class="g mini" data-x="${v.id}">Cancelar</button>`:''}</td></tr>`).join('')||'<tr><td colspan="7" class="note">Nenhuma venda nesse dia.</td></tr>';
  $('#tCx').innerHTML=DB.caixas.slice(0,30).map(c=>`<tr><td>${dataH(c.abertura)}</td><td>${dataH(c.fechamento)}</td><td class="num">${brl(c.vendido)}</td><td class="num">${brl(c.esperado)}</td><td class="num">${brl(c.contado)}</td><td class="num" style="color:${c.dif<0?'var(--red)':'var(--ok)'}"><b>${brl(c.dif)}</b></td></tr>`).join('')||'<tr><td colspan="6" class="note">Nenhum caixa fechado ainda.</td></tr>'}
$('#fD').onchange=rVendas;
$('#tV').onclick=e=>{const b=e.target.closest('button');if(!b)return;const v=DB.vendas.find(x=>x.id===(b.dataset.c||b.dataset.x));
  if(b.dataset.c)mostrarCupom(cupomTxt(v));
  if(b.dataset.x)(ask(`Cancelar a venda nº ${v.n} (${brl(v.total)})? Os produtos voltam para o estoque.`,()=>{v.status='cancelada';v.canceladaPor=user.nome;
    v.its.forEach(x=>{const p=P(x.pid);if(p){p.est=r3(p.est+x.q);mov(p.id,'Estorno',x.q,'Cancelamento venda nº '+v.n)}});save();rVendas();toast('Venda cancelada e estoque devolvido')}))};

/* ---------- Relatórios ---------- */
function periodo(){const v=$('#rPer').value,i=new Date();i.setHours(0,0,0,0);
  if(v==='7')i.setDate(i.getDate()-6);else if(v==='30')i.setDate(i.getDate()-29);else if(v==='mes')i.setDate(1);return i}
function rRel(){const ini=periodo();const vs=vendasOk().filter(v=>new Date(v.data)>=ini);
  const fat=vs.reduce((s,v)=>s+v.total,0),luc=vs.reduce((s,v)=>s+lucroV(v),0),desc=vs.reduce((s,v)=>s+(v.desc||0),0);
  $('#rK').innerHTML=[['hot',brl(fat),'Faturamento'],['',brl(luc),'Lucro bruto'],['',fat?(luc/fat*100).toFixed(1)+'%':'—','Margem média'],['',vs.length,'Vendas'],['',brl(vs.length?fat/vs.length:0),'Ticket médio'],['',brl(desc),'Descontos dados']].map(k=>`<div class="kpi ${k[0]}"><b>${k[1]}</b><span>${k[2]}</span></div>`).join('');
  const cat={},dia={},pr={};
  vs.forEach(v=>{const dk=new Date(v.data).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'});dia[dk]=(dia[dk]||0)+v.total;const f=v.sub?v.total/v.sub:1;
    v.its.forEach(x=>{const fx=x.q*x.pr*f,lx=fx-x.q*(x.cu||0);cat[x.cat||'Outros']=(cat[x.cat||'Outros']||0)+lx;
      const k=x.pid;pr[k]??={nome:x.nome,un:x.un,q:0,fat:0,luc:0};pr[k].q+=x.q;pr[k].fat+=fx;pr[k].luc+=lx})});
  bars($('#rCat'),Object.entries(cat).sort((a,b)=>b[1]-a[1]),brl);bars($('#rDia'),Object.entries(dia).slice(-14),brl);
  const arr=Object.values(pr).sort((a,b)=>b.fat-a.fat);const tot=arr.reduce((s,x)=>s+x.fat,0)||1;let ac=0;
  $('#rAbc').innerHTML=arr.map(x=>{ac+=x.fat;const pc=ac/tot*100,cl=pc<=80.0001||ac-x.fat===0?'A':pc<=95?'B':'C';return`<tr><td>${esc(x.nome)}</td><td class="num">${qf(r3(x.q))} ${esc(x.un)}</td><td class="num">${brl(x.fat)}</td><td class="num">${brl(x.luc)}</td><td class="num">${pc.toFixed(1)}%</td><td class="abc-${cl}">${cl}</td></tr>`}).join('')||'<tr><td colspan="6" class="note">Sem vendas no período.</td></tr>';
  const vendidos=new Set(Object.keys(pr));const par=DB.prod.filter(p=>p.est>0&&!vendidos.has(p.id)).sort((a,b)=>b.est*b.custo-a.est*a.custo);
  $('#rPar').innerHTML=par.map(p=>`<tr><td>${esc(p.nome)}</td><td class="num">${qf(p.est)} ${esc(p.un)}</td><td class="num">${brl(p.est*p.custo)}</td></tr>`).join('')||'<tr><td colspan="3" class="note">Todos os produtos com estoque venderam no período.</td></tr>'}
$('#rPer').onchange=rRel;

/* ---------- Configurações ---------- */
function rCfg(){const l=DB.cfg.loja,f=$('#fLoja').elements;['nome','cnpj','end','tel','rodape'].forEach(k=>f[k].value=l[k]||'');
  const g=$('#fRegras').elements;g.balDig.value=String(DB.cfg.balDig);g.balTipo.value=DB.cfg.balTipo}

$('#fLoja').addEventListener('submit',e=>{e.preventDefault();const f=e.target.elements;['nome','cnpj','end','tel','rodape'].forEach(k=>DB.cfg.loja[k]=f[k].value.trim());save();show();toast('Dados da loja salvos')});
$('#fRegras').addEventListener('submit',e=>{e.preventDefault();const g=e.target.elements;DB.cfg.balDig=+g.balDig.value;DB.cfg.balTipo=g.balTipo.value;save();toast('Regras salvas')});
$('#bkBaixar').onclick=()=>baixar('backup-supermercado-'+dkey(new Date())+'.json',JSON.stringify(DB),'application/json');
$('#bkRest').onclick=()=>$('#bkFile').click();
$('#bkFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;let d;try{d=JSON.parse(await f.text());if(!Array.isArray(d.prod))throw 0}catch(x){return toast('Esse arquivo não é um backup do sistema')}
  ask(`Restaurar o backup "${f.name}"? Os dados atuais serão substituídos.`,()=>{DB=migrar(d);save();toast('Backup restaurado');show()})};
$('#zerar').onclick=()=>ask('Apagar TODOS os produtos, vendas, clientes e caixas? Faça um backup antes. As configurações ficam.',()=>{
  DB={...DB,prod:[],vendas:[],movs:[],seq:1,clientes:[],recebs:[],caixas:[],caixa:null};save();cart=[];pags=[];show();toast('Sistema zerado')});

/* ---------- Início ---------- */
show();
}

if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
