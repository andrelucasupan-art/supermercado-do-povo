/* Supermercado do Povo — sistema de caixa e estoque */
new MutationObserver(()=>{for(const c of document.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}).observe(document,{childList:true,subtree:true})

{
const KEY='sp_sistema_v1';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const brl=v=>(+v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const qf=(v,un)=>un==='KG'||un==='L'?(+v).toLocaleString('pt-BR',{maximumFractionDigits:3}):(+v).toLocaleString('pt-BR',{maximumFractionDigits:3});
const r2=v=>Math.round(v*100)/100;
const dkey=d=>{d=new Date(d);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const hora=d=>new Date(d).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
const dataH=d=>new Date(d).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const toast=m=>{const t=$('#toast');t.textContent=m;t.style.display='block';clearTimeout(toast.h);toast.h=setTimeout(()=>t.style.display='none',2600)};

/* ---------- Dados (camada única: trocar por Supabase depois) ---------- */
const seedP=[
 ['7896006716112','Arroz Tipo 1 5kg','Mercearia','UN',21.9,27.99,40,10],
 ['7896102502121','Feijão Carioca 1kg','Mercearia','UN',6.2,8.49,60,15],
 ['7891910000197','Açúcar Cristal 1kg','Mercearia','UN',3.6,4.79,50,12],
 ['7896005800027','Café Torrado 500g','Mercearia','UN',14.5,19.9,25,8],
 ['7891107101621','Óleo de Soja 900ml','Mercearia','UN',5.4,7.29,36,10],
 ['7896079900128','Macarrão Espaguete 500g','Mercearia','UN',3.1,4.49,4,10],
 ['7891000100103','Leite Integral 1L','Laticínios','UN',4.3,5.69,48,24],
 ['7891000053508','Margarina 500g','Laticínios','UN',6.9,9.49,18,6],
 ['2000001','Queijo Coalho','Laticínios','KG',32,44.9,6.5,2],
 ['2000002','Carne Moída','Açougue','KG',29,38.9,12.4,5],
 ['2000003','Frango Inteiro','Açougue','KG',10.5,14.99,0,4],
 ['2000004','Banana Prata','Hortifruti','KG',3.2,5.49,22,8],
 ['2000005','Tomate','Hortifruti','KG',4.8,7.99,9,6],
 ['7891024134702','Refrigerante Cola 2L','Bebidas','UN',6.8,9.99,30,12],
 ['7896045504831','Água Mineral 500ml','Bebidas','UN',0.9,2.0,96,24],
 ['7891150019508','Sabão em Pó 1kg','Limpeza','UN',9.8,13.9,14,6],
 ['7891024036013','Detergente 500ml','Limpeza','UN',1.6,2.49,3,10],
 ['7896090701025','Papel Higiênico 12un','Higiene','PCT',13.9,19.9,20,6],
 ['7891024132104','Creme Dental 90g','Higiene','UN',2.7,4.29,26,8],
 ['7898080640017','Pão Francês','Padaria','KG',9,15.9,8,3]
].map(a=>({id:uid(),cod:a[0],nome:a[1],cat:a[2],un:a[3],custo:a[4],preco:a[5],est:a[6],min:a[7]}));

function seedVendas(P){
  const V=[];const formas=['Dinheiro','PIX','PIX','Débito','Crédito'];let n=1;
  for(let d=6;d>=1;d--){const k=4+((d*7)%5);
    for(let i=0;i<k;i++){const dt=new Date();dt.setDate(dt.getDate()-d);dt.setHours(8+((i*3+d)%11),(i*17)%60);
      const its=[];for(let j=0;j<2+(i+d)%4;j++){const p=P[(i*5+j*3+d)%P.length];const q=p.un==='KG'?r2(0.4+((i+j)%3)*0.35):1+((i+j)%3);its.push({pid:p.id,nome:p.nome,un:p.un,q,pr:p.preco})}
      const sub=r2(its.reduce((s,x)=>s+x.q*x.pr,0));V.push({id:uid(),n:n++,data:dt.toISOString(),its,sub,desc:0,total:sub,forma:formas[(i+d)%5],status:'ok'})}}
  return V}

let DB;
function load(){try{DB=JSON.parse(localStorage.getItem(KEY))}catch(e){DB=null}
  if(!DB||!DB.prod){DB={prod:seedP,vendas:[],movs:[],seq:1};DB.vendas=seedVendas(DB.prod);DB.seq=DB.vendas.length+1}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(DB))}catch(e){}}
load();
const P=id=>DB.prod.find(p=>p.id===id);
function mov(pid,tipo,qtd,mot){DB.movs.unshift({id:uid(),data:new Date().toISOString(),pid,tipo,qtd,mot})}

/* ---------- Navegação ---------- */
const views=['pdv','painel','produtos','estoque','vendas'];
function show(){const v=views.includes(location.hash.slice(1))?location.hash.slice(1):'pdv';
  document.querySelectorAll('.view').forEach(s=>s.classList.toggle('on',s.id==='v-'+v));
  document.querySelectorAll('#nav button').forEach(b=>b.dataset.v===v?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  ({pdv:rCart,painel:rPainel,produtos:rProd,estoque:rEst,vendas:rVendas})[v]();
  if(v==='pdv')setTimeout(()=>$('#busca').focus(),0)}
$('#nav').onclick=e=>{const b=e.target.closest('button');if(b)location.hash=b.dataset.v};
addEventListener('hashchange',show);
const tick=()=>$('#clock').textContent=new Date().toLocaleString('pt-BR',{weekday:'short',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});tick();setInterval(tick,20000);

/* ---------- Confirmação ---------- */
let xFn=null;
function ask(msg,fn){$('#xMsg').textContent=msg;xFn=fn;$('#dX').showModal()}
$('#xOk').onclick=()=>{$('#dX').close();xFn&&xFn()};
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());

/* ---------- PDV ---------- */
let cart=[],forma='Dinheiro',sel=-1,matches=[],lastPid=null;
function parseBusca(v){const m=v.match(/^\s*([\d.,]+)\s*\*\s*(.+)$/);return m?{q:parseFloat(m[1].replace(',','.'))||1,t:m[2].trim()}:{q:null,t:v.trim()}}
function find(t){t=t.toLowerCase();if(!t)return[];
  const ex=DB.prod.filter(p=>p.cod===t);if(ex.length)return ex;
  return DB.prod.filter(p=>p.nome.toLowerCase().includes(t)||p.cod.startsWith(t)).slice(0,8)}
function rSug(){const {t}=parseBusca($('#busca').value);matches=find(t);const ul=$('#sugs');
  if(!t||!matches.length){ul.hidden=true;return}
  if(sel>=matches.length)sel=matches.length-1;
  ul.innerHTML=matches.map((p,i)=>`<li><button type="button" data-i="${i}" class="${i===sel?'act':''}"><span>${esc(p.nome)} <small style="opacity:.7">${esc(p.cod)}</small></span><span>${brl(p.preco)}/${esc(p.un)}</span></button></li>`).join('');ul.hidden=false}
function addP(p,q){if(!p)return;
  if(q==null)q=p.un==='KG'||p.un==='L'?null:1;
  if(q==null){const w=prompt2(p);return}
  const it=cart.find(x=>x.pid===p.id);if(it)it.q=r2c(it.q+q);else cart.push({pid:p.id,nome:p.nome,un:p.un,q,pr:p.preco});lastPid=p.id;
  if(p.est-totalNoCart(p.id)<0)toast('Atenção: '+p.nome+' com estoque insuficiente');
  $('#busca').value='';sel=-1;$('#sugs').hidden=true;rCart();$('#busca').focus()}
const r2c=v=>Math.round(v*1000)/1000;
function totalNoCart(pid){return cart.filter(x=>x.pid===pid).reduce((s,x)=>s+x.q,0)}
function prompt2(p){ // produto pesado: pede o peso no próprio campo
  $('#busca').value='';$('#busca').placeholder=`Peso de ${p.nome} em kg (ex.: 0,750) e Enter`;pend=p;$('#sugs').hidden=true}
let pend=null;
$('#busca').addEventListener('input',()=>{if(!pend){sel=-1;rSug()}});
$('#busca').addEventListener('keydown',e=>{
  if(pend&&e.key==='Enter'){e.preventDefault();const q=parseFloat($('#busca').value.replace(',','.'));const p=pend;pend=null;$('#busca').placeholder='Código de barras ou nome do produto (ex.: 3*arroz)';if(q>0)addP(p,r2c(q));else{ $('#busca').value='';toast('Peso inválido')}return}
  if(e.key==='ArrowDown'){e.preventDefault();sel=Math.min(sel+1,matches.length-1);rSug()}
  else if(e.key==='ArrowUp'){e.preventDefault();sel=Math.max(sel-1,0);rSug()}
  else if(e.key==='Enter'){e.preventDefault();const {q,t}=parseBusca($('#busca').value);const m=find(t);
    const p=sel>=0?matches[sel]:(m.length===1?m[0]:m.find(x=>x.cod===t));
    if(p)addP(p,q);else if(t)toast('Produto não encontrado: '+t)}});
$('#sugs').onclick=e=>{const b=e.target.closest('button');if(!b)return;const {q}=parseBusca($('#busca').value);addP(matches[+b.dataset.i],q)};
function sub(){return r2(cart.reduce((s,x)=>s+x.q*x.pr,0))}
function total(){return Math.max(0,r2(sub()-(+$('#desc').value||0)))}
function rCart(){
  $('#cartB').innerHTML=cart.map((x,i)=>`<tr class="${x.pid===lastPid?'last':''}"><td><b>${esc(x.nome)}</b></td><td><span class="q"><button type="button" data-a="-" data-i="${i}" aria-label="Diminuir">−</button><input data-i="${i}" value="${qf(x.q,x.un)}" aria-label="Quantidade"><button type="button" data-a="+" data-i="${i}" aria-label="Aumentar">+</button> <small>${esc(x.un)}</small></span></td><td class="num">${brl(x.pr)}</td><td class="num"><b>${brl(x.q*x.pr)}</b></td><td><button type="button" class="g mini" data-a="x" data-i="${i}">Remover</button></td></tr>`).join('');
  $('#cartE').style.display=cart.length?'none':'block';
  $('#tItens').textContent=cart.length;$('#tSub').textContent=brl(sub());$('#tTotal').textContent=brl(total());troco()}
function troco(){const r=+$('#receb').value||0;$('#troco').textContent=brl(Math.max(0,r-total()))}
$('#cartB').onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.i,x=cart[i],st=x.un==='KG'||x.un==='L'?0.1:1;
  lastPid=x.pid;if(b.dataset.a==='+')x.q=r2c(x.q+st);if(b.dataset.a==='-')x.q=r2c(x.q-st);if(b.dataset.a==='x'||x.q<=0)cart.splice(i,1);rCart()};
function editQtd(){const i=cart.findIndex(x=>x.pid===lastPid);const inp=$(`#cartB input[data-i="${i<0?cart.length-1:i}"]`);if(inp){inp.focus();inp.select()}}
$('#cartB').addEventListener('focusin',e=>{if(e.target.matches('input'))e.target.select()});
$('#cartB').addEventListener('keydown',e=>{if(e.target.matches('input')&&e.key==='Enter'){e.preventDefault();e.target.blur();$('#busca').focus()}});
$('#cartB').onchange=e=>{const i=+e.target.dataset.i,q=parseFloat(e.target.value.replace(',','.'));if(q>0){cart[i].q=r2c(q);lastPid=cart[i].pid}else cart.splice(i,1);rCart()};
$('#desc').oninput=rCart;$('#receb').oninput=troco;
$('#pay').onclick=e=>{const b=e.target.closest('button');if(!b)return;forma=b.dataset.p;
  $('#pay').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));$('#dinBox').style.display=forma==='Dinheiro'?'block':'none'};
function finalizar(){
  if(!cart.length)return toast('Nenhum item na venda');
  const t=total();const rec=+$('#receb').value||0;
  if(forma==='Dinheiro'&&rec&&rec<t)return toast('Valor recebido menor que o total');
  const v={id:uid(),n:DB.seq++,data:new Date().toISOString(),its:cart.map(x=>({...x})),sub:sub(),desc:+$('#desc').value||0,total:t,forma,receb:forma==='Dinheiro'?(rec||t):t,status:'ok'};
  v.its.forEach(x=>{const p=P(x.pid);if(p){p.est=r2c(p.est-x.q);mov(p.id,'Venda',-x.q,'Venda nº '+v.n)}});
  DB.vendas.push(v);save();cupom(v);setTimeout(imprimir,150);
  cart=[];$('#desc').value=0;$('#receb').value='';rCart()}
function cupom(v){const L=36,ln='-'.repeat(L),pad=(a,b)=>a+' '.repeat(Math.max(1,L-a.length-b.length))+b;
  let s=`      SUPERMERCADO DO POVO\n${ln}\n${new Date(v.data).toLocaleString('pt-BR')}\n${ln}\n`;
  v.its.forEach(x=>{s+=x.nome.slice(0,L)+'\n'+pad(`  ${qf(x.q,x.un)} ${x.un} x ${brl(x.pr)}`,brl(x.q*x.pr))+'\n'});
  const vol=v.its.reduce((a,x)=>a+(x.un==='UN'||x.un==='CX'||x.un==='PCT'?x.q:1),0);
  s+=ln+'\n'+pad('Itens: '+v.its.length,'Volumes: '+qf(vol))+'\n'+pad('Subtotal',brl(v.sub))+'\n';if(v.desc)s+=pad('Desconto','-'+brl(v.desc))+'\n';
  s+=pad('TOTAL',brl(v.total))+'\n'+pad('Pagamento',v.forma)+'\n';
  if(v.forma==='Dinheiro')s+=pad('Recebido',brl(v.receb))+'\n'+pad('Troco',brl(v.receb-v.total))+'\n';
  s+=ln;
  $('#cupom').textContent=s;$('#dC').showModal()}
function imprimir(){$('#printArea').textContent=$('#cupom').textContent;try{window.print()}catch(e){toast('Impressão não disponível aqui')}}
$('#prC').onclick=imprimir;
$('#cpC').onclick=()=>navigator.clipboard.writeText($('#cupom').textContent).then(()=>toast('Cupom copiado'),()=>toast('Não foi possível copiar'));
$('#fin').onclick=finalizar;
$('#canc').onclick=()=>cart.length&&ask('Cancelar a venda em andamento? Os itens serão removidos.',()=>{cart=[];rCart()});
$('#dC').addEventListener('close',()=>$('#busca').focus());
addEventListener('keydown',e=>{if(location.hash.slice(1)&&location.hash!=='#pdv')return;if(document.querySelector('dialog[open]'))return;
  if(e.key==='F2'){e.preventDefault();$('#busca').focus()}
  if(e.key==='F3'){e.preventDefault();editQtd()}
  if(e.key==='F4'){e.preventDefault();finalizar()}
  if(e.key==='Escape'&&cart.length){e.preventDefault();$('#canc').click()}});

/* ---------- Painel ---------- */
const ok=()=>DB.vendas.filter(v=>v.status==='ok');
function bars(el,rows,fmt){const mx=Math.max(1,...rows.map(r=>r[1]));
  el.innerHTML=rows.length?rows.map(r=>`<div class="bar"><span>${esc(r[0])}</span><i style="width:${r[1]/mx*100}%"></i><span class="num">${fmt(r[1])}</span></div>`).join(''):'<p class="note">Sem dados ainda.</p>'}
function rPainel(){const hoje=dkey(new Date()),vh=ok().filter(v=>dkey(v.data)===hoje);const fat=vh.reduce((s,v)=>s+v.total,0);
  const low=DB.prod.filter(p=>p.est<=p.min);
  $('#kpis').innerHTML=[['hot',brl(fat),'Faturamento hoje'],['',vh.length,'Vendas hoje'],['',brl(vh.length?fat/vh.length:0),'Ticket médio'],['',low.length,'Produtos para repor']].map(k=>`<div class="kpi ${k[0]}"><b>${k[1]}</b><span>${k[2]}</span></div>`).join('');
  const d7=[];for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);const k=dkey(d);d7.push([i?d.toLocaleDateString('pt-BR',{weekday:'short',day:'2-digit'}):'Hoje',ok().filter(v=>dkey(v.data)===k).reduce((s,v)=>s+v.total,0)])}
  bars($('#g7'),d7,brl);
  $('#repor').innerHTML=low.length?`<table class="stack"><thead><tr><th>Produto</th><th class="num">Atual</th><th class="num">Mínimo</th></tr></thead><tbody>${low.sort((a,b)=>a.est-b.est).map(p=>`<tr><td>${esc(p.nome)} ${st(p)}</td><td class="num">${qf(p.est)} ${esc(p.un)}</td><td class="num">${qf(p.min)}</td></tr>`).join('')}</tbody></table>`:'<p class="note">Tudo abastecido.</p>';
  const tp={};ok().forEach(v=>v.its.forEach(x=>tp[x.nome]=(tp[x.nome]||0)+x.q*x.pr));
  bars($('#top'),Object.entries(tp).sort((a,b)=>b[1]-a[1]).slice(0,6),brl);
  const fm={};ok().forEach(v=>fm[v.forma]=(fm[v.forma]||0)+v.total);bars($('#formas'),Object.entries(fm).sort((a,b)=>b[1]-a[1]),brl)}
const st=p=>p.est<=0?'<span class="tag t-zero">Zerado</span>':p.est<=p.min?'<span class="tag t-low">Baixo</span>':'<span class="tag t-ok">OK</span>';

/* ---------- Produtos ---------- */
function cats(){const c=[...new Set(DB.prod.map(p=>p.cat))].sort();$('#cats').innerHTML=c.map(x=>`<option value="${esc(x)}">`).join('');
  const cur=$('#fCat').value;$('#fCat').innerHTML='<option value="">Todas as categorias</option>'+c.map(x=>`<option ${x===cur?'selected':''}>${esc(x)}</option>`).join('')}
function rProd(){cats();const f=$('#fP').value.toLowerCase(),c=$('#fCat').value;
  const L=DB.prod.filter(p=>(!c||p.cat===c)&&(!f||(p.nome+' '+p.cod+' '+p.cat).toLowerCase().includes(f))).sort((a,b)=>a.nome.localeCompare(b.nome));
  $('#tP').innerHTML=L.map(p=>`<tr><td>${esc(p.cod)}</td><td><b>${esc(p.nome)}</b></td><td>${esc(p.cat)}</td><td class="num">${brl(p.custo)}</td><td class="num"><b>${brl(p.preco)}</b></td><td class="num">${p.custo?((p.preco/p.custo-1)*100).toFixed(0)+'%':'—'}</td><td class="num">${qf(p.est)} ${esc(p.un)} ${st(p)}</td><td><button class="g mini" data-e="${p.id}">Editar</button> <button class="g mini" data-d="${p.id}">Excluir</button></td></tr>`).join('')||'<tr><td colspan="8" class="note">Nenhum produto encontrado.</td></tr>'}
$('#fP').oninput=rProd;$('#fCat').onchange=rProd;
let editId=null;const fP=$('#formP');
function openP(p){editId=p?p.id:null;fP.reset();$('#dPt').textContent=p?'Editar produto':'Novo produto';$('#lEst').style.display=p?'none':'grid';
  if(p)['cod','cat','nome','un','min','custo','preco'].forEach(k=>fP.elements[k].value=p[k]);margem();$('#dP').showModal();fP.elements.cod.focus()}
function margem(){const c=+fP.elements.custo.value,v=+fP.elements.preco.value;$('#marg').textContent=c&&v?`Margem sobre o custo: ${((v/c-1)*100).toFixed(1)}% · Lucro por unidade: ${brl(v-c)}`:''}
fP.oninput=margem;
$('#novoP').onclick=()=>openP();
$('#tP').onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.e)openP(P(b.dataset.e));
  if(b.dataset.d){const p=P(b.dataset.d);ask(`Excluir "${p.nome}"? O histórico de vendas continua guardado.`,()=>{DB.prod=DB.prod.filter(x=>x.id!==p.id);save();rProd();toast('Produto excluído')})}};
fP.addEventListener('submit',e=>{e.preventDefault();const g=k=>fP.elements[k].value.trim();
  const dup=DB.prod.find(p=>p.cod===g('cod')&&p.id!==editId);if(dup)return toast('Já existe produto com esse código: '+dup.nome);
  const d={cod:g('cod'),cat:g('cat'),nome:g('nome'),un:g('un'),min:+g('min')||0,custo:+g('custo')||0,preco:+g('preco')||0};
  if(editId){Object.assign(P(editId),d);toast('Produto atualizado')}
  else{const p={id:uid(),...d,est:+g('est')||0};DB.prod.push(p);if(p.est)mov(p.id,'Entrada',p.est,'Estoque inicial');toast('Produto cadastrado')}
  save();$('#dP').close();rProd()});

/* ---------- Estoque ---------- */
function rEst(){const f=$('#fE').value.toLowerCase(),s=$('#fSt').value;
  const vc=DB.prod.reduce((a,p)=>a+Math.max(0,p.est)*p.custo,0),vv=DB.prod.reduce((a,p)=>a+Math.max(0,p.est)*p.preco,0);
  $('#eK').innerHTML=[['hot',brl(vc),'Estoque a preço de custo'],['',brl(vv),'Estoque a preço de venda'],['',DB.prod.filter(p=>p.est>0&&p.est<=p.min).length,'Com estoque baixo'],['',DB.prod.filter(p=>p.est<=0).length,'Zerados']].map(k=>`<div class="kpi ${k[0]}"><b>${k[1]}</b><span>${k[2]}</span></div>`).join('');
  const L=DB.prod.filter(p=>(!f||p.nome.toLowerCase().includes(f)||p.cod.includes(f))&&(!s||(s==='zero'?p.est<=0:p.est>0&&p.est<=p.min))).sort((a,b)=>(a.est/(a.min||1))-(b.est/(b.min||1)));
  $('#tE').innerHTML=L.map(p=>`<tr><td><b>${esc(p.nome)}</b> <small class="note">${esc(p.cod)}</small></td><td class="num">${qf(p.est)} ${esc(p.un)}</td><td class="num">${qf(p.min)}</td><td>${st(p)}</td><td class="num">${brl(Math.max(0,p.est)*p.custo)}</td><td><button class="g mini" data-m="${p.id}">Movimentar</button></td></tr>`).join('')||'<tr><td colspan="6" class="note">Nada encontrado.</td></tr>';
  $('#tM').innerHTML=DB.movs.slice(0,40).map(m=>{const p=P(m.pid);return`<tr><td>${dataH(m.data)}</td><td>${esc(p?p.nome:'(excluído)')}</td><td>${esc(m.tipo)}</td><td class="num" style="color:${m.qtd<0?'var(--red)':'var(--ok)'}">${m.qtd>0?'+':''}${qf(m.qtd)}</td><td>${esc(m.mot)}</td></tr>`}).join('')||'<tr><td colspan="5" class="note">Nenhuma movimentação ainda. Vendas finalizadas e entradas aparecem aqui.</td></tr>'}
$('#fE').oninput=rEst;$('#fSt').onchange=rEst;
const fM=$('#formM');
function openM(pid){fM.reset();fM.elements.pid.innerHTML=DB.prod.slice().sort((a,b)=>a.nome.localeCompare(b.nome)).map(p=>`<option value="${p.id}">${esc(p.nome)} (atual: ${qf(p.est)} ${esc(p.un)})</option>`).join('');if(pid)fM.elements.pid.value=pid;lq();$('#mBusca').value='';$('#dM').showModal();(pid?fM.elements.qtd:$('#mBusca')).focus()}
$('#mBusca').addEventListener('keydown',e=>{if(e.key!=='Enter')return;e.preventDefault();const t=e.target.value.trim().toLowerCase();if(!t)return;
  const p=DB.prod.find(x=>x.cod===t)||DB.prod.find(x=>x.nome.toLowerCase().includes(t));
  if(!p)return toast('Produto não encontrado: '+t);
  fM.elements.pid.value=p.id;e.target.value='';toast(p.nome+' selecionado');fM.elements.qtd.focus()});
const lq=()=>$('#lQ').textContent=fM.elements.tipo.value==='Ajuste'?'Quantidade contada (novo saldo)':'Quantidade';
fM.elements.tipo.onchange=lq;
$('#movE').onclick=()=>openM();$('#tE').onclick=e=>{const b=e.target.closest('[data-m]');if(b)openM(b.dataset.m)};
fM.addEventListener('submit',e=>{e.preventDefault();const p=P(fM.elements.pid.value),t=fM.elements.tipo.value,q=+fM.elements.qtd.value,m=fM.elements.mot.value.trim();
  if(!p||!(q>=0))return;let d=t==='Entrada'?q:t==='Saída'?-q:r2c(q-p.est);
  p.est=r2c(p.est+d);mov(p.id,t,d,m||'—');save();$('#dM').close();rEst();toast(`${p.nome}: estoque agora ${qf(p.est)} ${p.un}`)});

/* ---------- Vendas ---------- */
$('#fD').value=dkey(new Date());
function rVendas(){const d=$('#fD').value;const L=DB.vendas.filter(v=>dkey(v.data)===d).sort((a,b)=>b.n-a.n);const o=L.filter(v=>v.status==='ok');
  const t=o.reduce((s,v)=>s+v.total,0);
  $('#vK').innerHTML=[['hot',brl(t),'Total do dia'],['',o.length,'Vendas concluídas'],['',L.length-o.length,'Canceladas'],['',brl(o.length?t/o.length:0),'Ticket médio']].map(k=>`<div class="kpi ${k[0]}"><b>${k[1]}</b><span>${k[2]}</span></div>`).join('');
  $('#tV').innerHTML=L.map(v=>`<tr style="${v.status!=='ok'?'opacity:.55':''}"><td>${v.n}</td><td>${hora(v.data)}</td><td class="num">${v.its.length}</td><td>${esc(v.forma)}</td><td class="num"><b>${brl(v.total)}</b></td><td>${v.status==='ok'?'<span class="tag t-ok">Concluída</span>':'<span class="tag t-zero">Cancelada</span>'}</td><td><button class="g mini" data-c="${v.id}">Cupom</button> ${v.status==='ok'?`<button class="g mini" data-x="${v.id}">Cancelar</button>`:''}</td></tr>`).join('')||'<tr><td colspan="7" class="note">Nenhuma venda nesse dia.</td></tr>'}
$('#fD').onchange=rVendas;
$('#tV').onclick=e=>{const b=e.target.closest('button');if(!b)return;const v=DB.vendas.find(x=>x.id===(b.dataset.c||b.dataset.x));
  if(b.dataset.c)cupom(v);
  if(b.dataset.x)ask(`Cancelar a venda nº ${v.n} (${brl(v.total)})? Os produtos voltam para o estoque.`,()=>{v.status='cancelada';
    v.its.forEach(x=>{const p=P(x.pid);if(p){p.est=r2c(p.est+x.q);mov(p.id,'Estorno',x.q,'Cancelamento venda nº '+v.n)}});save();rVendas();toast('Venda cancelada e estoque devolvido')})};

show();
}

if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}))
