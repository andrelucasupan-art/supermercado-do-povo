/* Supermercado do Povo — RETAGUARDA (produtos, entradas, estoque, vendas, relatórios) */
{
const {$,esc,brl,qf,r2,r3,dkey,hora,dataH,pesavel,sa,ls,toast,ask,db,erroTxt,q,todos,telaLogin,sair,cupom,mostrarCupom,imprimir,relogio}=SP;
let PROD=[],CONF={loja:{},balanca:{digitos:4,tipo:'preco'}};
relogio();
$('#sair').onclick=()=>ask('Sair deste computador? Vai precisar do e-mail e da senha para entrar de novo.',sair);
const P=id=>PROD.find(p=>p.id===id);
const num=p=>({...p,custo:+p.custo,preco:+p.preco,estoque:+p.estoque,minimo:+p.minimo,atacado_qtd:+p.atacado_qtd,atacado_preco:+p.atacado_preco});
async function carregarProdutos(){PROD=(await todos('produtos','*','nome')).map(num);return PROD}
const ativos=()=>PROD.filter(p=>p.ativo);
const st=p=>p.estoque<=0?'<span class="tag t-zero">Zerado</span>':p.estoque<=p.minimo?'<span class="tag t-low">Baixo</span>':'<span class="tag t-ok">OK</span>';
function bars(el,rows,fmt){const mx=Math.max(1,...rows.map(r=>Math.abs(r[1])));
  el.innerHTML=rows.length?rows.map(r=>`<div class="bar"><span>${esc(r[0])}</span><i style="width:${Math.abs(r[1])/mx*100}%"></i><span class="num">${fmt(r[1])}</span></div>`).join(''):'<p class="note">Sem dados ainda.</p>'}
const kpis=(el,arr)=>el.innerHTML=arr.map(k=>`<div class="kpi ${k[0]}"><b>${k[1]}</b><span>${k[2]}</span></div>`).join('');
const lucroV=v=>r2(+v.total-v.itens.reduce((s,x)=>s+x.qtd*(x.custo||0),0));
const inicioDia=d=>{const x=new Date(d);x.setHours(0,0,0,0);return x};
async function vendasDesde(ini,fim){return todos('vendas','*','criado_em',x=>{x=x.gte('criado_em',ini.toISOString());return fim?x.lt('criado_em',fim.toISOString()):x})}
const falha=e=>toast(erroTxt(e));

/* ---------- navegação ---------- */
const views=['painel','produtos','entradas','estoque','vendas','relatorios','config'];
let atual='painel';
async function show(){let v=location.hash.slice(1);if(!views.includes(v))v='painel';atual=v;
  document.querySelectorAll('.view').forEach(s=>s.classList.toggle('on',s.id==='v-'+v));
  document.querySelectorAll('#nav button').forEach(b=>b.dataset.v===v?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  try{await({painel:rPainel,produtos:rProd,entradas:rEnt,estoque:rEst,vendas:rVendas,relatorios:rRel,config:rCfg})[v]()}catch(e){falha(e)}}
$('#nav').onclick=e=>{const b=e.target.closest('button');if(b)location.hash=b.dataset.v};
addEventListener('hashchange',show);
document.addEventListener('click',e=>{if(e.target.closest('[data-recarregar]'))show()});

async function iniciar(){
  try{CONF=(await q(db.from('config').select('*').eq('id',1).maybeSingle()))||CONF;$('#hNome').textContent=CONF.loja?.nome||'Supermercado do Povo';await carregarProdutos()}catch(e){falha(e)}
  show();
  let t=null;const ag=()=>{clearTimeout(t);t=setTimeout(async()=>{await carregarProdutos();if(['painel','estoque','vendas'].includes(atual)&&!document.querySelector('dialog[open]'))show()},1500)};
  try{db.channel('retaguarda').on('postgres_changes',{event:'*',schema:'public',table:'produtos'},ag).subscribe()}catch(e){}
  setInterval(()=>{if(atual==='painel'&&!document.querySelector('dialog[open]'))show()},60000)}
telaLogin('Retaguarda',iniciar);

/* ---------- Painel ---------- */
async function rPainel(){
  const hoje=inicioDia(new Date()),ini7=new Date(hoje);ini7.setDate(ini7.getDate()-6);
  const [vs]=await Promise.all([vendasDesde(ini7),carregarProdutos()]);const ok=vs.filter(v=>v.status==='ok');
  const vh=ok.filter(v=>new Date(v.criado_em)>=hoje);const fat=vh.reduce((s,v)=>s+ +v.total,0),luc=vh.reduce((s,v)=>s+lucroV(v),0);
  const low=ativos().filter(p=>p.estoque<=p.minimo);
  kpis($('#kpis'),[['hot',brl(fat),'Faturamento hoje'],['',brl(luc),'Lucro bruto hoje'],['',vh.length,'Vendas hoje'],['',brl(vh.length?fat/vh.length:0),'Ticket médio'],['',low.length,'Produtos para repor']]);
  const d7=[];for(let i=6;i>=0;i--){const d=new Date(hoje);d.setDate(d.getDate()-i);const k=dkey(d);d7.push([i?d.toLocaleDateString('pt-BR',{weekday:'short',day:'2-digit'}):'Hoje',ok.filter(v=>dkey(v.criado_em)===k).reduce((s,v)=>s+ +v.total,0)])}
  bars($('#g7'),d7,brl);
  $('#repor').innerHTML=low.length?`<table class="stack"><thead><tr><th>Produto</th><th class="num">Atual</th><th class="num">Mínimo</th></tr></thead><tbody>${low.sort((a,b)=>a.estoque-b.estoque).slice(0,40).map(p=>`<tr><td>${esc(p.nome)} ${st(p)}</td><td class="num">${qf(p.estoque)} ${esc(p.unidade)}</td><td class="num">${qf(p.minimo)}</td></tr>`).join('')}</tbody></table>`:'<p class="note">Tudo abastecido.</p>';
  const lim=new Date();lim.setDate(lim.getDate()+7);const lk=dkey(lim),hk=dkey(new Date());
  const vc=ativos().filter(p=>p.validade&&p.validade<=lk&&p.estoque>0).sort((a,b)=>a.validade.localeCompare(b.validade));
  $('#vencer').innerHTML=vc.length?`<table class="stack"><thead><tr><th>Produto</th><th>Vence</th><th class="num">Estoque</th></tr></thead><tbody>${vc.map(p=>`<tr><td>${esc(p.nome)}</td><td>${p.validade<hk?'<span class="tag t-zero">Vencido</span> ':''}${new Date(p.validade+'T12:00').toLocaleDateString('pt-BR')}</td><td class="num">${qf(p.estoque)} ${esc(p.unidade)}</td></tr>`).join('')}</tbody></table>`:'<p class="note">Nada vencendo nos próximos 7 dias.</p>';
  const fm={};vh.forEach(v=>v.pagamentos.forEach(p=>fm[p.forma]=(fm[p.forma]||0)+ +p.valor));bars($('#formas'),Object.entries(fm).sort((a,b)=>b[1]-a[1]),brl)}

/* ---------- Produtos ---------- */
function cats(){const c=[...new Set(PROD.map(p=>p.categoria))].sort();$('#cats').innerHTML=c.map(x=>`<option value="${esc(x)}">`).join('');
  const cur=$('#fCat').value;$('#fCat').innerHTML='<option value="">Todas as categorias</option>'+c.map(x=>`<option ${x===cur?'selected':''}>${esc(x)}</option>`).join('')}
async function rProd(recarregar=true){if(recarregar)await carregarProdutos();cats();const f=sa($('#fP').value),c=$('#fCat').value,at=$('#fAtivo').value==='1';
  const L2=PROD.filter(p=>p.ativo===at&&(!c||p.categoria===c)&&(!f||sa(p.nome+' '+p.codigo+' '+p.categoria).includes(f)));
  $('#tP').innerHTML=L2.slice(0,500).map(p=>`<tr><td>${esc(p.codigo)}</td><td><b>${esc(p.nome)}</b>${p.atacado_qtd>0&&p.atacado_preco>0?` <span class="tag t-ok">atacado ${qf(p.atacado_qtd)}+ ${brl(p.atacado_preco)}</span>`:''}</td><td>${esc(p.categoria)}</td><td class="num">${brl(p.custo)}</td><td class="num"><b>${brl(p.preco)}</b></td><td class="num">${p.custo?((p.preco/p.custo-1)*100).toFixed(0)+'%':'—'}</td><td class="num">${qf(p.estoque)} ${esc(p.unidade)} ${st(p)}</td><td><button class="g mini" data-e="${p.id}">Editar</button> <button class="g mini" data-et="${p.id}">Etiqueta</button> <button class="g mini" data-at="${p.id}">${p.ativo?'Desativar':'Reativar'}</button></td></tr>`).join('')||'<tr><td colspan="8" class="note">Nenhum produto encontrado.</td></tr>'}
$('#fP').oninput=()=>rProd(false);$('#fCat').onchange=()=>rProd(false);$('#fAtivo').onchange=()=>rProd(false);
let editId=null,aposSalvar=null;const fP=$('#formP');
function openP(p,depois){editId=p?p.id:null;aposSalvar=depois||null;fP.reset();cats();$('#dPt').textContent=p?'Editar produto':'Novo produto';
  if(p)['codigo','categoria','nome','unidade','minimo','custo','preco','validade'].forEach(k=>fP.elements[k].value=p[k]??'');
  if(p){fP.elements.atacado_qtd.value=p.atacado_qtd||'';fP.elements.atacado_preco.value=p.atacado_preco||''}
  margem();$('#dP').showModal();fP.elements.codigo.focus()}
function margem(){const c=+fP.elements.custo.value,v=+fP.elements.preco.value;$('#marg').textContent=c&&v?`Margem sobre o custo: ${((v/c-1)*100).toFixed(1)}% · Lucro por unidade: ${brl(v-c)}`:''}
fP.oninput=margem;
$('#novoP').onclick=()=>openP();
$('#tP').onclick=async e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.e)openP(P(b.dataset.e));
  if(b.dataset.et){addEt(P(b.dataset.et));abrirEt()}
  if(b.dataset.at){const p=P(b.dataset.at);const fz=async()=>{try{await q(db.from('produtos').update({ativo:!p.ativo}).eq('id',p.id));toast(p.ativo?'Produto desativado: não aparece mais no caixa':'Produto reativado');rProd()}catch(x){falha(x)}};
    p.ativo?ask(`Desativar "${p.nome}"? Ele some do caixa, mas o histórico continua guardado.`,fz):fz()}};
fP.addEventListener('submit',async e=>{e.preventDefault();const g=k=>fP.elements[k].value.trim();
  const d={codigo:g('codigo'),categoria:g('categoria')||'Outros',nome:g('nome'),unidade:g('unidade'),minimo:+g('minimo')||0,custo:+g('custo')||0,preco:+g('preco')||0,atacado_qtd:+g('atacado_qtd')||0,atacado_preco:+g('atacado_preco')||0,validade:g('validade')||null};
  try{let p;if(editId)p=await q(db.from('produtos').update(d).eq('id',editId).select().single());else p=await q(db.from('produtos').insert(d).select().single());
    $('#dP').close();toast(editId?'Produto atualizado. O caixa já recebe o novo preço.':'Produto cadastrado');await carregarProdutos();
    if(aposSalvar)aposSalvar(num(p));else rProd(false)}catch(x){falha(x)}});
/* etiquetas de preço */
let ET=[];const ETK='sp_rt_etq';
const etLer=()=>{try{return JSON.parse(localStorage.getItem(ETK))||[]}catch(e){return []}};
const etGravar=()=>{try{localStorage.setItem(ETK,JSON.stringify(ET.map(i=>({id:i.id,copias:i.copias}))))}catch(e){}};
ET=etLer();
function rEt(){ET=ET.filter(i=>P(i.id));
  $('#etB').innerHTML=ET.map((i,n)=>{const p=P(i.id);return `<tr><td><b>${esc(p.nome)}</b><br><span class="note">${esc(p.codigo)}</span></td><td class="num">${brl(p.preco)}${p.unidade!=='UN'?' /'+esc(p.unidade.toLowerCase()):''}</td><td><input type="number" min="1" max="50" value="${i.copias}" data-n="${n}" style="min-height:36px"></td><td><button class="g mini" data-rm="${n}" type="button">Tirar</button></td></tr>`}).join('')||'<tr><td colspan="4" class="note">Nenhum produto na lista ainda.</td></tr>';
  $('#etPrev').innerHTML=ET.length?ET.map(i=>ETQ.html(P(i.id))).join(''):'<p class="note" style="margin:6px">As etiquetas aparecem aqui.</p>';
  const tot=ET.reduce((s,i)=>s+(+i.copias||1),0);$('#etImp').textContent=tot?`Imprimir ${tot} etiqueta${tot>1?'s':''}`:'Imprimir';etGravar()}
function addEt(p,silencio){if(!p)return;const ja=ET.find(i=>i.id===p.id);if(ja){if(!silencio)toast(p.nome+' já está na lista');return}ET.push({id:p.id,copias:1})}
async function abrirEt(){if(!PROD.length)await carregarProdutos();try{$('#etCorte').value=localStorage.getItem('sp_rt_etqcorte')||'1'}catch(e){}
  rEt();if(!$('#dEt').open)$('#dEt').showModal();$('#etBusca').value='';$('#etSug').hidden=true;$('#etBusca').focus()}
$('#etqAbrir').onclick=async()=>{await carregarProdutos();abrirEt()};
const etAchar=t=>{const f=sa(t);return ativos().filter(p=>sa(p.nome+' '+p.codigo).includes(f)).slice(0,8)};
$('#etBusca').oninput=()=>{const t=$('#etBusca').value.trim();if(t.length<2){$('#etSug').hidden=true;return}
  const r=etAchar(t);$('#etSug').innerHTML=r.map(p=>`<li><button type="button" data-id="${p.id}"><span>${esc(p.nome)}</span><b>${brl(p.preco)}</b></button></li>`).join('')||'<li class="note" style="padding:8px">Nenhum produto encontrado</li>';$('#etSug').hidden=false};
$('#etBusca').onkeydown=e=>{if(e.key!=='Enter')return;e.preventDefault();const t=$('#etBusca').value.trim();if(!t)return;
  const p=ativos().find(x=>x.codigo===t)||(etAchar(t).length===1?etAchar(t)[0]:null);
  if(p){addEt(p);rEt();$('#etBusca').value='';$('#etSug').hidden=true}else toast('Escolha o produto na lista')};
$('#etSug').onclick=e=>{const b=e.target.closest('button[data-id]');if(!b)return;addEt(P(b.dataset.id));rEt();$('#etBusca').value='';$('#etSug').hidden=true;$('#etBusca').focus()};
$('#etB').oninput=e=>{const n=e.target.dataset.n;if(n!=null){ET[n].copias=Math.max(1,Math.min(50,parseInt(e.target.value)||1));
  $('#etPrev').innerHTML=ET.map(i=>ETQ.html(P(i.id))).join('');const tot=ET.reduce((s,i)=>s+i.copias,0);$('#etImp').textContent=`Imprimir ${tot} etiqueta${tot>1?'s':''}`;etGravar()}};
$('#etB').onclick=e=>{const b=e.target.closest('button[data-rm]');if(b){ET.splice(+b.dataset.rm,1);rEt()}};
$('#etLimpar').onclick=()=>{ET=[];rEt()};
$('#etHoje').onclick=async()=>{try{const h=inicioDia(new Date()).toISOString();
    const mv=await q(db.from('movimentos').select('produto_id').eq('tipo','Preço').gte('criado_em',h));
    const ids=new Set(mv.map(m=>m.produto_id));ativos().forEach(p=>{if(new Date(p.criado_em)>=new Date(h))ids.add(p.id)});
    const antes=ET.length;ativos().filter(p=>ids.has(p.id)).forEach(p=>addEt(p,true));rEt();
    toast(ET.length>antes?`${ET.length-antes} produto(s) adicionado(s)`:'Nenhum produto novo ou com preço alterado hoje')}catch(x){falha(x)}};
$('#etCorte').onchange=()=>{try{localStorage.setItem('sp_rt_etqcorte',$('#etCorte').value)}catch(e){}};
$('#etImp').onclick=()=>{if(!ET.length){toast('Coloque pelo menos um produto na lista');return}
  ETQ.imprimir(ET.map(i=>({produto:P(i.id),copias:i.copias})),$('#etCorte').value==='1')};
/* planilha */
const nv=s=>{s=String(s??'').trim().replace(/[R$\s]/g,'');if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');return parseFloat(s)||0};
$('#impCsv').onclick=()=>$('#fileCsv').click();
$('#fileCsv').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;let t=await f.text();t=t.replace(/^﻿/,'');
  const linhas=t.split(/\r?\n/).filter(l=>l.trim());if(!linhas.length)return;const sep=(linhas[0].match(/;/g)||[]).length>=(linhas[0].match(/,/g)||[]).length?';':',';
  const split=l=>{const r=[];let cur='',qq=false;for(const ch of l){if(ch==='"')qq=!qq;else if(ch===sep&&!qq){r.push(cur);cur=''}else cur+=ch}r.push(cur);return r.map(x=>x.trim())};
  let rows=linhas.map(split);if(/c[oó]d/i.test(rows[0][0]))rows=rows.slice(1);
  toast('Importando planilha…');await carregarProdutos();
  const lotes=[],ajustes=[];let novos=0,atual2=0;
  for(const r of rows){const [codigo,nome,categoria,un,custo,preco,est,min]=r;if(!codigo||!nome)continue;
    const d={codigo,nome,categoria:categoria||'Outros',unidade:['UN','KG','L','CX','PCT'].includes((un||'').toUpperCase())?un.toUpperCase():'UN',custo:nv(custo),preco:nv(preco),minimo:min?nv(min):5};
    const p=PROD.find(x=>x.codigo===codigo);if(p)atual2++;else novos++;lotes.push(d);
    if(est!==undefined&&est!=='')ajustes.push({codigo,est:nv(est),antes:p?p.estoque:0})}
  try{for(let i=0;i<lotes.length;i+=500)await q(db.from('produtos').upsert(lotes.slice(i,i+500),{onConflict:'codigo'}));
    await carregarProdutos();
    const mapa=new Map(PROD.map(x=>[x.codigo,x]));const fazer=ajustes.filter(a=>{const p=mapa.get(a.codigo);return p&&a.est!==p.estoque});
    toast(`Produtos salvos. Acertando o estoque de ${fazer.length} produtos… não feche esta tela`);
    for(let i=0;i<fazer.length;i++){const a=fazer[i];await q(db.rpc('movimentar_estoque',{p_produto:mapa.get(a.codigo).id,p_tipo:'Ajuste',p_qtd:a.est,p_motivo:'Importação de planilha'}));
      if(i%20===19)toast(`Acertando o estoque: ${i+1} de ${fazer.length}… não feche esta tela`)}
    toast(`Planilha importada: ${novos} novos, ${atual2} atualizados`);rProd()}catch(x){falha(x)}};
function baixar(nome,conteudo,tipo){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([conteudo],{type:tipo}));a.download=nome;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)}
$('#expCsv').onclick=()=>{const qq=s=>/[;"\n]/.test(s)?'"'+String(s).replace(/"/g,'""')+'"':s;const f=n=>String(n).replace('.',',');
  baixar('produtos-'+dkey(new Date())+'.csv','﻿codigo;nome;categoria;unidade;custo;preco;estoque;minimo\n'+PROD.filter(p=>p.ativo).map(p=>[qq(p.codigo),qq(p.nome),qq(p.categoria),p.unidade,f(p.custo),f(p.preco),f(p.estoque),f(p.minimo)].join(';')).join('\n'),'text/csv;charset=utf-8')};

/* ---------- Entradas ---------- */
async function rEnt(){
  const [notas,sem]=await Promise.all([q(db.from('notas').select('*').order('criado_em',{ascending:false}).limit(100)),q(db.from('movimentos').select('*').eq('tipo','Entrada').is('nota_id',null).order('criado_em',{ascending:false}).limit(50))]);
  $('#forns').innerHTML=[...new Set(notas.map(n=>n.fornecedor))].map(f=>`<option value="${esc(f)}">`).join('');
  $('#tN').innerHTML=notas.map(n=>`<tr><td><b>${esc(n.numero)}</b></td><td>${esc(n.fornecedor)}</td><td>${n.data_emissao?new Date(n.data_emissao+'T12:00').toLocaleDateString('pt-BR'):'—'}</td><td class="num">${+n.valor_total?brl(n.valor_total):'—'}</td><td>${dataH(n.criado_em)}</td><td><button class="g mini" data-nota="${n.id}">Ver produtos</button></td></tr>`).join('')||'<tr><td colspan="6" class="note">Nenhuma nota lançada ainda.</td></tr>';
  $('#tES').innerHTML=sem.map(m=>`<tr><td>${dataH(m.criado_em)}</td><td>${esc(m.produto_nome)}</td><td class="num" style="color:var(--ok)">+${qf(m.qtd)}</td><td>${esc(m.motivo||'—')}</td></tr>`).join('')||'<tr><td colspan="4" class="note">Nenhuma entrada sem nota ainda.</td></tr>'}
$('#tN').onclick=async e=>{const b=e.target.closest('[data-nota]');if(!b)return;
  try{const [n,its]=await Promise.all([q(db.from('notas').select('*').eq('id',b.dataset.nota).single()),q(db.from('movimentos').select('*').eq('nota_id',b.dataset.nota).order('criado_em'))]);
    $('#niT').textContent=`NF ${n.numero} — ${n.fornecedor}`;
    $('#niB').innerHTML=its.map(m=>`<tr><td>${esc(m.produto_nome)}</td><td class="num">${qf(m.qtd)}</td><td class="num">${m.custo!=null?brl(m.custo):'—'}</td></tr>`).join('');$('#dNI').showModal()}catch(x){falha(x)}};
/* nota */
let NI=[];const fN=$('#formNota');
$('#entNota').onclick=async()=>{await carregarProdutos();NI=[];fN.reset();rNI();$('#dNota').showModal();fN.elements.numero.focus()};
function rNI(){
  $('#nB').innerHTML=NI.map((x,i)=>{const p=P(x.pid);return`<tr><td><b>${esc(p.nome)}</b><br><small class="note">${esc(p.codigo)} · estoque ${qf(p.estoque)} ${esc(p.unidade)} · custo atual ${brl(p.custo)}</small></td><td><input data-ni="${i}" data-k="qtd" type="number" step="0.001" min="0" value="${x.qtd}"></td><td><input data-ni="${i}" data-k="custo" type="number" step="0.01" min="0" value="${x.custo}" placeholder="${p.custo.toFixed(2)}"></td><td class="num">${brl((+x.qtd||0)*(+x.custo||p.custo))}</td><td><button type="button" class="g mini" data-rni="${i}">Tirar</button></td></tr>`}).join('')||'<tr><td colspan="5" class="note">Bipe ou digite os produtos da nota acima.</td></tr>';
  const tot=NI.reduce((s,x)=>s+(+x.qtd||0)*(+x.custo||P(x.pid).custo),0),vn=+fN.elements.valor_total.value||0;
  $('#nTot').textContent=NI.length?`${NI.length} produto(s) · total pelos custos: ${brl(tot)}${vn?` · valor da nota: ${brl(vn)}${Math.abs(vn-tot)>0.009?` (diferença ${brl(vn-tot)})`:' (confere)'}`:''}`:''}
function addNI(p){if(!p)return;const ja=NI.find(x=>x.pid===p.id);if(ja){toast(p.nome+' já está na nota');return}
  NI.push({pid:p.id,qtd:'',custo:''});rNI();const inp=$(`#nB input[data-ni="${NI.length-1}"][data-k="qtd"]`);inp&&inp.focus()}
$('#nBusca').addEventListener('keydown',e=>{if(e.key!=='Enter')return;e.preventDefault();const t=sa(e.target.value.trim());if(!t)return;
  const p=ativos().find(x=>sa(x.codigo)===t)||ativos().find(x=>sa(x.nome).includes(t));
  if(!p)return ask(`Produto "${e.target.value.trim()}" não encontrado. Cadastrar agora?`,()=>{const cod=/^\d+$/.test(e.target.value.trim())?e.target.value.trim():'';openP(null,np=>{addNI(np)});if(cod)fP.elements.codigo.value=cod});
  e.target.value='';addNI(p)});
$('#nNovoP').onclick=()=>openP(null,np=>addNI(np));
$('#nB').addEventListener('input',e=>{const i=e.target.dataset.ni;if(i==null)return;NI[+i][e.target.dataset.k]=e.target.value;
  const p=P(NI[+i].pid),x=NI[+i];e.target.closest('tr').cells[3].textContent=brl((+x.qtd||0)*(+x.custo||p.custo));
  const tot=NI.reduce((s,y)=>s+(+y.qtd||0)*(+y.custo||P(y.pid).custo),0),vn=+fN.elements.valor_total.value||0;
  $('#nTot').textContent=`${NI.length} produto(s) · total pelos custos: ${brl(tot)}${vn?` · valor da nota: ${brl(vn)}${Math.abs(vn-tot)>0.009?` (diferença ${brl(vn-tot)})`:' (confere)'}`:''}`});
$('#nB').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('input')){e.preventDefault();if(e.target.dataset.k==='qtd')e.target.closest('tr').querySelector('[data-k=custo]').focus();else $('#nBusca').focus()}});
$('#nB').onclick=e=>{const b=e.target.closest('[data-rni]');if(b){NI.splice(+b.dataset.rni,1);rNI()}};
fN.elements.valor_total.oninput=rNI;
fN.addEventListener('submit',async e=>{e.preventDefault();const f=fN.elements;
  if(!NI.length)return toast('Adicione os produtos da nota');
  const sem=NI.find(x=>!(+x.qtd>0));if(sem)return toast('Falta a quantidade de '+P(sem.pid).nome);
  const nota={numero:f.numero.value.trim(),fornecedor:f.fornecedor.value.trim(),data_emissao:f.data_emissao.value||null,valor_total:f.valor_total.value||0,obs:f.obs.value.trim()};
  try{await q(db.rpc('lancar_nota',{p_nota:nota,p_itens:NI.map(x=>({produto_id:x.pid,qtd:+x.qtd,custo:x.custo===''?null:+x.custo}))}));
    $('#dNota').close();toast(`Nota ${nota.numero} lançada: ${NI.length} produto(s) entraram no estoque`);NI=[];await carregarProdutos();rEnt()}catch(x){falha(x)}});

/* ---------- Importar XML da NF-e ---------- */
const tx=(el,tag)=>{const e=el&&el.getElementsByTagNameNS('*',tag)[0];return e?e.textContent.trim():''};
function lerNFe(texto){const x=new DOMParser().parseFromString(texto,'text/xml');
  if(x.getElementsByTagName('parsererror').length)throw Error('Esse arquivo não é um XML válido');
  const inf=x.getElementsByTagNameNS('*','infNFe')[0];if(!inf)throw Error('Esse arquivo não é de uma nota fiscal eletrônica (NF-e)');
  const ide=inf.getElementsByTagNameNS('*','ide')[0],emit=inf.getElementsByTagNameNS('*','emit')[0],tot=inf.getElementsByTagNameNS('*','ICMSTot')[0];
  const itens=[...inf.getElementsByTagNameNS('*','det')].map(d=>{const p=d.getElementsByTagNameNS('*','prod')[0];
    const ean=[tx(p,'cEAN'),tx(p,'cEANTrib')].find(v=>/^\d{8,14}$/.test(v))||'';
    return{cprod:tx(p,'cProd'),ean,nome:tx(p,'xProd'),un:(tx(p,'uCom')||'UN').toUpperCase(),qtd:+tx(p,'qCom')||0,vun:+tx(p,'vUnCom')||0}});
  if(!itens.length)throw Error('A nota não tem produtos');
  return{chave:(inf.getAttribute('Id')||'').replace(/^NFe/,''),numero:tx(ide,'nNF'),data:(tx(ide,'dhEmi')||tx(ide,'dEmi')).slice(0,10),
    fornecedor:tx(emit,'xFant')||tx(emit,'xNome'),cnpj:tx(emit,'CNPJ')||tx(emit,'CPF'),valor:+tx(tot,'vNF')||0,itens}}
let NFX=null,XR=[];
const rotulo=p=>`${p.nome} · ${p.codigo}`;
const deRotulo=v=>{v=String(v||'').trim();if(!v)return null;const c=v.split(' · ').pop();return PROD.find(p=>p.codigo===c)||PROD.find(p=>sa(p.nome)===sa(v))||null};
const embalagem=un=>!['UN','UND','UNID','KG','L','LT','G','ML'].includes(un);
$('#entXml').onclick=()=>$('#fileXml').click();
$('#fileXml').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  let nf;try{nf=lerNFe(await f.text())}catch(x){return toast(x.message)}
  try{
    if(nf.chave){const ja=await q(db.from('notas').select('id,criado_em').eq('chave',nf.chave).maybeSingle());if(ja)return toast(`A nota ${nf.numero} já foi lançada em ${dataH(ja.criado_em)}`)}
    await carregarProdutos();cats();
    const maps=nf.cnpj?await q(db.from('produto_fornecedor').select('*').eq('cnpj',nf.cnpj)):[];
    NFX=nf;XR=nf.itens.map(it=>{const m=maps.find(x=>x.codigo_fornecedor===it.cprod);
      const p=(m&&P(m.produto_id))||(it.ean&&PROD.find(x=>x.codigo===it.ean))||null;
      return{it,pid:p?p.id:null,fator:m?+m.fator:1,custo:'',preco:'',cat:'',lembrado:!!m}});
    $('#prodlist').innerHTML=PROD.filter(p=>p.ativo).map(p=>`<option value="${esc(rotulo(p))}">`).join('');
    $('#xCab').innerHTML=`<b>NF ${esc(nf.numero)}</b> · ${esc(nf.fornecedor)} · CNPJ ${esc(nf.cnpj)} · emitida em ${nf.data?new Date(nf.data+'T12:00').toLocaleDateString('pt-BR'):'—'} · valor ${brl(nf.valor)} · ${nf.itens.length} produto(s)`;
    rXml();$('#dXml').showModal()}catch(x){falha(x)}};
const custoX=r=>r.custo!==''?+r.custo:r2(r.it.vun/(+r.fator||1));
function rXml(){
  $('#xB').innerHTML=XR.map((r,i)=>{const p=r.pid?P(r.pid):null,it=r.it,ent=r3(it.qtd*(+r.fator||1));
    return`<tr class="${p?'':'novo'}"><td><b>${esc(it.nome)}</b><small>${it.ean?'Cód. barras '+esc(it.ean):'Sem código de barras'} · cód. fornecedor ${esc(it.cprod)}</small><small>${qf(it.qtd)} ${esc(it.un)} × ${brl(it.vun)}</small></td>
    <td><input data-x="${i}" data-k="prod" list="prodlist" value="${p?esc(rotulo(p)):''}" placeholder="(novo produto)"><small>${p?(r.lembrado?'Ligado pelas notas anteriores':'Encontrado pelo código de barras'):'<b style="color:var(--warn)">Será cadastrado como novo</b>'}</small></td>
    <td><input data-x="${i}" data-k="fator" type="number" min="0.001" step="0.001" value="${r.fator}">${embalagem(it.un)&&+r.fator===1&&!r.lembrado?`<small style="color:var(--warn)">Vem em ${esc(it.un)}: confira</small>`:''}</td>
    <td class="num"><b>${qf(ent)}</b> ${p?esc(p.unidade):(it.un==='KG'?'KG':'UN')}</td>
    <td><input data-x="${i}" data-k="custo" type="number" min="0" step="0.01" value="${r.custo}" placeholder="${custoX({...r,custo:''}).toFixed(2)}"></td>
    <td>${p?'<small>—</small>':`<span class="lbl">Preço de venda (R$)</span><input data-x="${i}" data-k="preco" type="number" min="0" step="0.01" value="${r.preco}" required><span class="lbl">Categoria</span><input data-x="${i}" data-k="cat" list="cats" value="${esc(r.cat)}" placeholder="Outros">`}</td></tr>`}).join('');
  const tot=XR.reduce((s,r)=>s+r.it.qtd*r.it.vun,0),novos=XR.filter(r=>!r.pid).length;
  $('#xTot').textContent=`Produtos: ${brl(tot)} · nota: ${brl(NFX.valor)}${novos?` · ${novos} produto(s) novo(s) para cadastrar`:''}`}
$('#xB').addEventListener('change',e=>{const i=e.target.dataset.x;if(i==null)return;const r=XR[+i],k=e.target.dataset.k;
  if(k==='prod'){const p=deRotulo(e.target.value);if(e.target.value.trim()&&!p){toast('Escolha um produto da lista ou deixe vazio para cadastrar como novo');e.target.value=''}r.pid=p?p.id:null;r.lembrado=false}
  else r[k]=e.target.value;rXml()});
$('#formXml').addEventListener('submit',async e=>{e.preventDefault();
  const faltaPreco=XR.find(r=>!r.pid&&!(+r.preco>0));if(faltaPreco)return toast('Falta o preço de venda de: '+faltaPreco.it.nome);
  const ruim=XR.find(r=>!(+r.fator>0));if(ruim)return toast('Unidades por embalagem inválidas em: '+ruim.it.nome);
  const btn=e.target.querySelector('[value=ok]');btn.disabled=true;
  try{
    for(const r of XR.filter(x=>!x.pid)){const it=r.it;let cod=it.ean||('F'+String(NFX.cnpj).slice(-4)+'-'+it.cprod);
      const ex=PROD.find(p=>p.codigo===cod);if(ex){r.pid=ex.id;continue}
      const np=await q(db.from('produtos').insert({codigo:cod,nome:it.nome,categoria:(r.cat||'').trim()||'Outros',unidade:it.un==='KG'?'KG':'UN',custo:custoX(r),preco:+r.preco,minimo:0}).select().single());
      PROD.push(num(np));r.pid=np.id}
    if(NFX.cnpj){const mp=[];XR.forEach(r=>{if(!mp.find(m=>m.codigo_fornecedor===r.it.cprod))mp.push({cnpj:NFX.cnpj,codigo_fornecedor:r.it.cprod,produto_id:r.pid,fator:+r.fator})});
      await q(db.from('produto_fornecedor').upsert(mp,{onConflict:'cnpj,codigo_fornecedor'}))}
    await q(db.rpc('lancar_nota',{p_nota:{numero:NFX.numero,fornecedor:NFX.fornecedor,data_emissao:NFX.data||null,valor_total:NFX.valor,chave:NFX.chave,cnpj:NFX.cnpj,obs:'Importada do XML'},
      p_itens:XR.map(r=>({produto_id:r.pid,qtd:r3(r.it.qtd*(+r.fator||1)),custo:custoX(r)}))}));
    $('#dXml').close();toast(`Nota ${NFX.numero} importada: ${XR.length} produto(s) entraram no estoque`);NFX=null;XR=[];await carregarProdutos();rEnt()
  }catch(x){falha(x)}finally{btn.disabled=false}});

/* ---------- Estoque ---------- */
async function rEst(){await carregarProdutos();rEstLista();
  const movs=await q(db.from('movimentos').select('*').order('criado_em',{ascending:false}).limit(80));
  $('#tM').innerHTML=movs.map(m=>`<tr><td>${dataH(m.criado_em)}</td><td>${esc(m.produto_nome||'—')}</td><td>${esc(m.tipo)}</td><td class="num" style="color:${m.qtd<0?'var(--red)':'var(--ok)'}">${m.tipo==='Preço'?'':(m.qtd>0?'+':'')+qf(m.qtd)}</td><td>${esc(m.motivo||'—')}</td></tr>`).join('')||'<tr><td colspan="5" class="note">Nenhuma movimentação ainda.</td></tr>'}
function rEstLista(){const f=sa($('#fE').value),s=$('#fSt').value,A=ativos();
  kpis($('#eK'),[['hot',brl(A.reduce((a,p)=>a+Math.max(0,p.estoque)*p.custo,0)),'Estoque a preço de custo'],['',brl(A.reduce((a,p)=>a+Math.max(0,p.estoque)*p.preco,0)),'Estoque a preço de venda'],['',A.filter(p=>p.estoque>0&&p.estoque<=p.minimo).length,'Com estoque baixo'],['',A.filter(p=>p.estoque<=0).length,'Zerados']]);
  const L2=A.filter(p=>(!f||sa(p.nome).includes(f)||p.codigo.includes(f))&&(!s||(s==='zero'?p.estoque<=0:p.estoque>0&&p.estoque<=p.minimo))).sort((a,b)=>(a.estoque/(a.minimo||1))-(b.estoque/(b.minimo||1)));
  $('#tE').innerHTML=L2.slice(0,500).map(p=>`<tr><td><b>${esc(p.nome)}</b> <small class="note">${esc(p.codigo)}</small></td><td class="num">${qf(p.estoque)} ${esc(p.unidade)}</td><td class="num">${qf(p.minimo)}</td><td>${st(p)}</td><td class="num">${brl(Math.max(0,p.estoque)*p.custo)}</td><td><button class="g mini" data-m="${p.id}">Movimentar</button></td></tr>`).join('')||'<tr><td colspan="6" class="note">Nada encontrado.</td></tr>'}
$('#fE').oninput=rEstLista;$('#fSt').onchange=rEstLista;
const fM=$('#formM');
function openM(pid,tipo){fM.reset();fM.elements.pid.innerHTML=ativos().map(p=>`<option value="${p.id}">${esc(p.nome)} (atual: ${qf(p.estoque)} ${esc(p.unidade)})</option>`).join('');
  if(pid)fM.elements.pid.value=pid;fM.elements.tipo.value=tipo||'Saída';$('#dMt').textContent=tipo==='Entrada'?'Entrada sem nota':'Movimentar estoque';lq();$('#mBusca').value='';$('#dM').showModal();(pid?fM.elements.qtd:$('#mBusca')).focus()}
$('#mBusca').addEventListener('keydown',e=>{if(e.key!=='Enter')return;e.preventDefault();const t=sa(e.target.value.trim());if(!t)return;
  const p=ativos().find(x=>sa(x.codigo)===t)||ativos().find(x=>sa(x.nome).includes(t));if(!p)return toast('Produto não encontrado: '+e.target.value);
  fM.elements.pid.value=p.id;e.target.value='';toast(p.nome+' selecionado');fM.elements.qtd.focus()});
const lq=()=>$('#lQ').textContent=fM.elements.tipo.value==='Ajuste'?'Quantidade contada (novo saldo)':'Quantidade';
fM.elements.tipo.onchange=lq;
$('#movE').onclick=async()=>{await carregarProdutos();openM(null,'Saída')};
$('#entSem').onclick=async()=>{await carregarProdutos();openM(null,'Entrada')};
$('#tE').onclick=e=>{const b=e.target.closest('[data-m]');if(b)openM(b.dataset.m,'Saída')};
fM.addEventListener('submit',async e=>{e.preventDefault();const p=P(fM.elements.pid.value),t=fM.elements.tipo.value,qq=+fM.elements.qtd.value,m=fM.elements.mot.value.trim();
  if(!p||!(qq>=0))return;
  try{const novo=await q(db.rpc('movimentar_estoque',{p_produto:p.id,p_tipo:t,p_qtd:qq,p_motivo:m}));$('#dM').close();toast(`${p.nome}: estoque agora ${qf(novo)} ${p.unidade}`);show()}catch(x){falha(x)}});

/* ---------- Vendas ---------- */
$('#fD').value=dkey(new Date());$('#fD').onchange=show;
let VD=[];
async function rVendas(){const d=new Date($('#fD').value+'T00:00'),f=new Date(d);f.setDate(f.getDate()+1);
  const [vs,cxs]=await Promise.all([vendasDesde(d,f),q(db.from('caixas').select('*').eq('status','fechado').order('fechado_em',{ascending:false}).limit(30))]);
  VD=vs.sort((a,b)=>b.numero-a.numero);const ok=VD.filter(v=>v.status==='ok');
  kpis($('#vK'),[['hot',brl(ok.reduce((s,v)=>s+ +v.total,0)),'Total do dia'],['',brl(ok.reduce((s,v)=>s+lucroV(v),0)),'Lucro bruto do dia'],['',ok.length,'Vendas concluídas'],['',VD.length-ok.length,'Canceladas']]);
  $('#tV').innerHTML=VD.map(v=>`<tr style="${v.status!=='ok'?'opacity:.55':''}"><td>${v.numero}</td><td>${hora(v.criado_em)}</td><td class="num">${v.itens.length}</td><td>${esc(v.pagamentos.map(p=>p.forma).join(' + '))}</td><td class="num"><b>${brl(v.total)}</b></td><td>${v.status==='ok'?'<span class="tag t-ok">Concluída</span>':'<span class="tag t-zero">Cancelada</span>'}</td><td><button class="g mini" data-c="${v.id}">Cupom</button> ${v.status==='ok'?`<button class="g mini" data-x="${v.id}">Cancelar</button>`:''}</td></tr>`).join('')||'<tr><td colspan="7" class="note">Nenhuma venda nesse dia.</td></tr>';
  $('#tCx').innerHTML=cxs.map(c=>`<tr><td>${esc(c.terminal)}</td><td>${dataH(c.aberto_em)}</td><td>${dataH(c.fechado_em)}</td><td class="num">${brl(c.vendido)}</td><td class="num">${brl(c.esperado)}</td><td class="num">${brl(c.contado)}</td><td class="num" style="color:${+c.diferenca<0?'var(--red)':'var(--ok)'}"><b>${brl(c.diferenca)}</b></td></tr>`).join('')||'<tr><td colspan="7" class="note">Nenhum caixa fechado ainda.</td></tr>'}
$('#tV').onclick=e=>{const b=e.target.closest('button');if(!b)return;const v=VD.find(x=>x.id===(b.dataset.c||b.dataset.x));
  if(b.dataset.c)mostrarCupom(cupom(v,CONF.loja));
  if(b.dataset.x)ask(`Cancelar a venda nº ${v.numero} (${brl(v.total)})? Os produtos voltam para o estoque.`,async()=>{try{await q(db.rpc('cancelar_venda',{p_id:v.id}));toast('Venda cancelada e estoque devolvido');rVendas()}catch(x){falha(x)}})};
$('#prC').onclick=()=>imprimir($('#cupom').textContent);

/* ---------- Relatórios ---------- */
function periodo(){const v=$('#rPer').value,i=inicioDia(new Date());if(v==='7')i.setDate(i.getDate()-6);else if(v==='30')i.setDate(i.getDate()-29);else if(v==='mes')i.setDate(1);return i}
async function rRel(){const ini=periodo();const [todasV]=await Promise.all([vendasDesde(ini),carregarProdutos()]);const vs=todasV.filter(v=>v.status==='ok');
  const fat=vs.reduce((s,v)=>s+ +v.total,0),luc=vs.reduce((s,v)=>s+lucroV(v),0),de=vs.reduce((s,v)=>s+ +v.desconto,0);
  kpis($('#rK'),[['hot',brl(fat),'Faturamento'],['',brl(luc),'Lucro bruto'],['',fat?(luc/fat*100).toFixed(1)+'%':'—','Margem média'],['',vs.length,'Vendas'],['',brl(vs.length?fat/vs.length:0),'Ticket médio'],['',brl(de),'Descontos dados']]);
  const cat={},dia={},pr={};
  vs.forEach(v=>{const dk=new Date(v.criado_em).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'});dia[dk]=(dia[dk]||0)+ +v.total;const f=+v.subtotal?v.total/v.subtotal:1;
    v.itens.forEach(x=>{const fx=x.qtd*x.preco*f,lx=fx-x.qtd*(x.custo||0),c=x.categoria||'Outros';cat[c]=(cat[c]||0)+lx;
      const k=x.produto_id;pr[k]??={nome:x.nome,un:x.unidade,q:0,fat:0,luc:0};pr[k].q+=+x.qtd;pr[k].fat+=fx;pr[k].luc+=lx})});
  bars($('#rCat'),Object.entries(cat).sort((a,b)=>b[1]-a[1]),brl);bars($('#rDia'),Object.entries(dia).slice(-14),brl);
  const arr=Object.values(pr).sort((a,b)=>b.fat-a.fat);const tot=arr.reduce((s,x)=>s+x.fat,0)||1;let ac=0;
  $('#rAbc').innerHTML=arr.slice(0,300).map(x=>{ac+=x.fat;const pc=ac/tot*100,cl=pc<=80.0001||ac-x.fat===0?'A':pc<=95?'B':'C';return`<tr><td>${esc(x.nome)}</td><td class="num">${qf(r3(x.q))} ${esc(x.un)}</td><td class="num">${brl(x.fat)}</td><td class="num">${brl(x.luc)}</td><td class="num">${pc.toFixed(1)}%</td><td class="abc-${cl}">${cl}</td></tr>`}).join('')||'<tr><td colspan="6" class="note">Sem vendas no período.</td></tr>';
  const vendidos=new Set(Object.keys(pr));const par=ativos().filter(p=>p.estoque>0&&!vendidos.has(p.id)).sort((a,b)=>b.estoque*b.custo-a.estoque*a.custo);
  $('#rPar').innerHTML=par.slice(0,300).map(p=>`<tr><td>${esc(p.nome)}</td><td class="num">${qf(p.estoque)} ${esc(p.unidade)}</td><td class="num">${brl(p.estoque*p.custo)}</td></tr>`).join('')||'<tr><td colspan="3" class="note">Todos os produtos com estoque venderam no período.</td></tr>'}
$('#rPer').onchange=show;

/* ---------- Configurações ---------- */
async function rCfg(){CONF=(await q(db.from('config').select('*').eq('id',1).maybeSingle()))||CONF;
  const f=$('#fLoja').elements;['nome','cnpj','endereco','telefone','rodape'].forEach(k=>f[k].value=CONF.loja?.[k]||'');
  const g=$('#fBal').elements;g.digitos.value=String(CONF.balanca?.digitos||4);g.tipo.value=CONF.balanca?.tipo||'preco'}
$('#fLoja').addEventListener('submit',async e=>{e.preventDefault();const f=e.target.elements;const loja={};['nome','cnpj','endereco','telefone','rodape'].forEach(k=>loja[k]=f[k].value.trim());
  try{await q(db.from('config').update({loja}).eq('id',1));CONF.loja=loja;$('#hNome').textContent=loja.nome||'Supermercado do Povo';toast('Dados da loja salvos. O caixa usa no próximo cupom.')}catch(x){falha(x)}});
$('#fBal').addEventListener('submit',async e=>{e.preventDefault();const g=e.target.elements;const balanca={digitos:+g.digitos.value,tipo:g.tipo.value};
  try{await q(db.from('config').update({balanca}).eq('id',1));CONF.balanca=balanca;toast('Configuração da balança salva')}catch(x){falha(x)}});
$('#bkBaixar').onclick=async()=>{toast('Preparando backup…');
  try{const out={gerado_em:new Date().toISOString()};for(const t of ['produtos','notas','movimentos','caixas','caixa_movs','vendas'])out[t]=await todos(t,'*',t==='caixas'?'aberto_em':'criado_em');
    out.config=CONF;baixar('backup-supermercado-'+dkey(new Date())+'.json',JSON.stringify(out),'application/json');toast('Backup baixado')}catch(x){falha(x)}};
}
