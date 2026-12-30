/* Supermercado do Povo — CAIXA (PDV)
   Vende mesmo sem internet: as vendas ficam numa fila e são enviadas quando a conexão volta. */
{
const {$,esc,brl,qf,r2,r3,dataH,pesavel,sa,uuid,ls,toast,ask,cfg,db,erroTxt,ehRede,q,todos,telaLogin,sair,precoUnit,balanca,ln,pad,cab,cupom,mostrarCupom,imprimir,relogio}=SP;
const TERM=cfg.terminal||'Caixa 1';
let PROD=ls.get('sp_cx_prod',[]), CONF=ls.get('sp_cx_conf',{loja:{},balanca:{digitos:4,tipo:'preco'}});
let CX=ls.get('sp_cx_caixa',null), FILA=ls.get('sp_cx_fila',[]), VLOC=ls.get('sp_cx_vendas',[]);
let online=navigator.onLine, erroFila='';
const salvarFila=()=>{ls.set('sp_cx_fila',FILA);rNet()}, salvarVloc=()=>ls.set('sp_cx_vendas',VLOC.slice(-300));
$('#hTerm').textContent=TERM;relogio();
$('#sair').onclick=()=>{if(FILA.length)return toast('Ainda há vendas para enviar. Espere a internet voltar antes de sair.');ask('Sair deste computador? Vai precisar do e-mail e da senha para entrar de novo.',sair)};

/* ---------- status da conexão ---------- */
function rNet(){const n=$('#net');n.className='net'+(erroFila?' err':online?'':' off');
  n.querySelector('span').textContent=erroFila?'Erro ao enviar: '+erroFila:!online?`Sem internet${FILA.length?' · '+FILA.length+' aguardando':''}`:FILA.length?`Enviando ${FILA.length}…`:'Conectado'}
addEventListener('online',()=>{online=true;rNet();sincronizar();carregar()});
addEventListener('offline',()=>{online=false;rNet()});

/* ---------- dados do servidor ---------- */
async function carregar(){
  try{
    const [prods,conf]=await Promise.all([todos('produtos','id,codigo,nome,categoria,unidade,custo,preco,estoque,atacado_qtd,atacado_preco','nome',x=>x.eq('ativo',true)),q(db.from('config').select('loja,balanca').eq('id',1).maybeSingle())]);
    PROD=prods.map(p=>({...p,custo:+p.custo,preco:+p.preco,estoque:+p.estoque,atacado_qtd:+p.atacado_qtd,atacado_preco:+p.atacado_preco}));ls.set('sp_cx_prod',PROD);
    if(conf){CONF=conf;ls.set('sp_cx_conf',CONF);$('#hNome').textContent=CONF.loja?.nome||'Supermercado do Povo'}
    online=true;rNet();return true
  }catch(e){if(ehRede(e)){online=false;rNet()}else toast(erroTxt(e));return false}}
async function conferirCaixa(){
  try{
    if(CX){const c=await q(db.from('caixas').select('id,status').eq('id',CX.id).maybeSingle());if(!c||c.status!=='aberto'){if(!FILA.length){CX=null;ls.set('sp_cx_caixa',null);VLOC=[];salvarVloc()}}}
    if(!CX){const c=await q(db.from('caixas').select('id,aberto_em,troco_inicial').eq('terminal',TERM).eq('status','aberto').order('aberto_em',{ascending:false}).limit(1));
      if(c.length){CX={id:c[0].id,aberto_em:c[0].aberto_em,troco:+c[0].troco_inicial};ls.set('sp_cx_caixa',CX)}}
  }catch(e){}}
let recarga=null;const agendar=()=>{clearTimeout(recarga);recarga=setTimeout(carregar,800)};

/* ---------- fila de envio ---------- */
let enviando=false;
async function sincronizar(){
  if(enviando||!FILA.length)return;enviando=true;
  try{
    while(FILA.length){const it=FILA[0];
      try{
        if(it.op==='venda'){const r=await q(db.rpc('finalizar_venda',{v:it.v}));const l=VLOC.find(x=>x.id===it.v.id);if(l){l.numero=r.numero;l.enviada=true;salvarVloc()}}
        else if(it.op==='mov'){await q(db.from('caixa_movs').upsert(it.row,{onConflict:'id',ignoreDuplicates:true}))}
        FILA.shift();erroFila='';online=true;salvarFila();
      }catch(e){if(ehRede(e)){online=false}else{erroFila=erroTxt(e)}rNet();break}
    }
  }finally{enviando=false}
  if(!FILA.length)agendar()}
setInterval(sincronizar,15000);

/* ---------- início ---------- */
async function iniciar(){
  rNet();if(PROD.length)mostrar();
  if(await carregar())await conferirCaixa();sincronizar();mostrar();
  try{db.channel('produtos').on('postgres_changes',{event:'*',schema:'public',table:'produtos'},agendar).subscribe()}catch(e){}
  setInterval(()=>{if(!FILA.length)carregar()},120000)}
function mostrar(){$('#carregando').hidden=true;const ab=!!CX;$('#cxFechado').hidden=ab;$('#cxAberto').hidden=!ab;
  if(ab){$('#cxHora').textContent=dataH(CX.aberto_em);rCart();setTimeout(()=>$('#busca').focus(),0)}else setTimeout(()=>$('#trocoIni').focus(),0)}
telaLogin('Caixa',iniciar);

/* ---------- abrir caixa ---------- */
$('#abrirCx').onclick=async()=>{const t=r2(+$('#trocoIni').value||0);$('#abrirCx').disabled=true;
  try{const c=await q(db.from('caixas').insert({terminal:TERM,troco_inicial:t}).select('id,aberto_em').single());
    CX={id:c.id,aberto_em:c.aberto_em,troco:t};ls.set('sp_cx_caixa',CX);VLOC=[];salvarVloc();toast('Caixa aberto com '+brl(t)+' de troco');mostrar()}
  catch(e){toast(ehRede(e)?'Para abrir o caixa precisa de internet. Verifique a conexão.':erroTxt(e))}
  finally{$('#abrirCx').disabled=false}};

/* ---------- venda ---------- */
let cart=[],forma='Dinheiro',pags=[],sel=-1,matches=[],lastPid=null,pend=null;
const P=id=>PROD.find(p=>p.id===id);
function find(t){t=sa(t);if(!t)return[];const ex=PROD.filter(p=>sa(p.codigo)===t);if(ex.length)return ex;
  return PROD.filter(p=>sa(p.nome).includes(t)||p.codigo.startsWith(t)).slice(0,8)}
function parseBusca(v){const m=v.match(/^\s*([\d.,]+)\s*\*\s*(.+)$/);return m?{q:parseFloat(m[1].replace(',','.'))||1,t:m[2].trim()}:{q:null,t:v.trim()}}
function rSug(){const {t}=parseBusca($('#busca').value);matches=find(t);const ul=$('#sugs');
  if(!t||!matches.length||/^\d{8,}$/.test(t)){ul.hidden=true;return}
  if(sel>=matches.length)sel=matches.length-1;
  ul.innerHTML=matches.map((p,i)=>`<li><button type="button" data-i="${i}" class="${i===sel?'act':''}"><span>${esc(p.nome)} <small style="opacity:.7">${esc(p.codigo)}</small></span><span>${brl(p.preco)}/${esc(p.unidade)}</span></button></li>`).join('');ul.hidden=false}
const phBusca='Bipe o código de barras ou digite o nome';
function addP(p,qq){if(!p)return;
  if(qq==null&&pesavel(p.unidade)){pend=p;$('#busca').value='';$('#busca').placeholder=`Peso de ${p.nome} em kg (ex.: 0,750) e Enter`;$('#sugs').hidden=true;return}
  if(qq==null)qq=1;
  const it=cart.find(x=>x.pid===p.id);if(it)it.q=r3(it.q+qq);else cart.push({pid:p.id,nome:p.nome,un:p.unidade,cat:p.categoria,q:qq,cu:p.custo});lastPid=p.id;
  const noCart=cart.filter(x=>x.pid===p.id).reduce((s,x)=>s+x.q,0);if(p.estoque-noCart<0)toast('Atenção: '+p.nome+' com estoque insuficiente no sistema');
  $('#busca').value='';sel=-1;$('#sugs').hidden=true;rCart();$('#busca').focus()}
$('#busca').addEventListener('input',()=>{if(!pend){sel=-1;rSug()}});
$('#busca').addEventListener('keydown',e=>{
  if(pend&&e.key==='Enter'){e.preventDefault();const qq=parseFloat($('#busca').value.replace(',','.'));const p=pend;pend=null;$('#busca').placeholder=phBusca;if(qq>0)addP(p,r3(qq));else{$('#busca').value='';toast('Peso inválido')}return}
  if(pend&&e.key==='Escape'){e.preventDefault();e.stopPropagation();pend=null;$('#busca').placeholder=phBusca;$('#busca').value='';return}
  if(e.key==='ArrowDown'){e.preventDefault();sel=Math.min(sel+1,matches.length-1);rSug()}
  else if(e.key==='ArrowUp'){e.preventDefault();sel=Math.max(sel-1,0);rSug()}
  else if(e.key==='Delete'&&!$('#busca').value&&cart.length){e.preventDefault();const i=cart.findIndex(x=>x.pid===lastPid);const x=cart.splice(i<0?cart.length-1:i,1)[0];lastPid=cart.length?cart[cart.length-1].pid:null;rCart();toast('Removido: '+x.nome)}
  else if(e.key==='Enter'){e.preventDefault();const {q:qq,t}=parseBusca($('#busca').value);if(!t)return;
    const m=find(t);const p=sel>=0?matches[sel]:(m.length===1?m[0]:m.find(x=>x.codigo===t));
    if(p)return addP(p,qq);const b=balanca(t,PROD,CONF.balanca);if(b)return addP(b.p,b.q);toast('Produto não encontrado: '+t+'. Cadastre na Retaguarda.')}});
$('#sugs').onclick=e=>{const b=e.target.closest('button');if(!b)return;const {q:qq}=parseBusca($('#busca').value);addP(matches[+b.dataset.i],qq)};
const linhaPr=x=>precoUnit(P(x.pid),x.q)||x.pr||0;
const sub=()=>r2(cart.reduce((s,x)=>s+x.q*linhaPr(x),0));
const desc=()=>Math.min(sub(),r2(+$('#desc').value||0));
const total=()=>Math.max(0,r2(sub()-desc()));
const pago=()=>r2(pags.reduce((s,p)=>s+p.valor,0));
const falta=()=>Math.max(0,r2(total()-pago()));
function rCart(){
  $('#cartB').innerHTML=cart.map((x,i)=>{const pr=linhaPr(x),p=P(x.pid),at=p&&pr<p.preco;return`<tr class="${x.pid===lastPid?'last':''}"><td><b>${esc(x.nome)}</b>${at?' <span class="tag t-ok">atacado</span>':''}</td><td><span class="q"><button type="button" data-a="-" data-i="${i}" aria-label="Diminuir">−</button><input data-i="${i}" value="${qf(x.q)}" aria-label="Quantidade"><button type="button" data-a="+" data-i="${i}" aria-label="Aumentar">+</button> <small>${esc(x.un)}</small></span></td><td class="num">${brl(pr)}</td><td class="num"><b>${brl(x.q*pr)}</b></td><td><button type="button" class="g mini" data-a="x" data-i="${i}">Remover</button></td></tr>`}).join('');
  $('#cartE').style.display=cart.length?'none':'block';
  const vol=cart.reduce((a,x)=>a+(pesavel(x.un)?1:x.q),0);
  $('#tItens').textContent=cart.length+' / '+qf(vol);$('#tSub').textContent=brl(sub());$('#tTotal').textContent=brl(total());rPag()}
function rPag(){
  $('#pay').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.p===forma));
  $('#pags').innerHTML=pags.map((p,i)=>`<li><span>${esc(p.forma)}</span><span>${brl(p.valor)} <button type="button" data-rp="${i}">tirar</button></span></li>`).join('');
  $('#restBox').hidden=!pags.length;$('#tRest').textContent=brl(falta());
  const din=forma==='Dinheiro';$('#lbReceb').textContent=din?'Valor recebido (R$)':'Valor nesta forma (R$) — vazio = o que falta';
  const r=+$('#receb').value||0;$('#trocoBox').hidden=!din;$('#troco').textContent=brl(din&&r>falta()?r-falta():0)}
const editQ=()=>{const i=cart.findIndex(x=>x.pid===lastPid);const inp=$(`#cartB input[data-i="${i<0?cart.length-1:i}"]`);if(inp){inp.focus();inp.select()}};
$('#cartB').addEventListener('focusin',e=>{if(e.target.matches('input'))e.target.select()});
$('#cartB').addEventListener('keydown',e=>{if(e.target.matches('input')&&e.key==='Enter'){e.preventDefault();e.target.blur();$('#busca').focus()}});
$('#cartB').onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.i,x=cart[i],st=pesavel(x.un)?0.1:1;lastPid=x.pid;
  if(b.dataset.a==='+')x.q=r3(x.q+st);if(b.dataset.a==='-')x.q=r3(x.q-st);if(b.dataset.a==='x'||x.q<=0)cart.splice(i,1);rCart()};
$('#cartB').onchange=e=>{const i=+e.target.dataset.i,qq=parseFloat(e.target.value.replace(',','.'));if(qq>0){cart[i].q=r3(qq);lastPid=cart[i].pid}else cart.splice(i,1);rCart()};
$('#desc').oninput=rCart;$('#receb').oninput=rPag;
const FORMA_TECLA={F5:'Dinheiro',F6:'PIX',F7:'Débito',F8:'Crédito'};
function escolherForma(f){forma=f;rPag();toast('Pagamento: '+f);if(cart.length){$('#receb').focus();$('#receb').select()}}
$('#pay').onclick=e=>{const b=e.target.closest('button');if(!b)return;forma=b.dataset.p;rPag();$('#receb').focus()};
// no campo do valor: Enter finaliza, + divide o pagamento
$('#receb').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();finalizar()}else if(e.key==='+'){e.preventDefault();$('#dividir').click()}});
$('#pags').onclick=e=>{const b=e.target.closest('[data-rp]');if(b){pags.splice(+b.dataset.rp,1);rPag()}};
$('#dividir').onclick=()=>{if(!cart.length)return toast('Nenhum item na venda');const f=falta();if(f<=0)return toast('Já está tudo pago');
  const v=r2(+$('#receb').value||0);if(!v)return toast('Digite quanto vai pagar nesta forma');if(v>=f)return toast('Esse valor já paga tudo: é só finalizar (F4)');
  pags.push({forma,valor:v});$('#receb').value='';forma=forma==='Dinheiro'?'PIX':'Dinheiro';rPag();$('#receb').focus();toast('Agora escolha como paga o restante: '+brl(falta()))};
function finalizar(){
  if(!CX)return toast('Abra o caixa primeiro');
  if(!cart.length)return toast('Nenhum item na venda');
  const f=falta(),ps=pags.map(p=>({...p}));let troco=0;
  if(f>0){const r=r2(+$('#receb').value||0);
    if(forma==='Dinheiro'){if(r&&r<f)return toast(`Valor recebido menor que o que falta (${brl(f)}). Use Dividir para pagar parte em outra forma.`);troco=r?r2(r-f):0;ps.push({forma:'Dinheiro',valor:f})}
    else{if(r&&r<f)return toast(`Valor menor que o que falta (${brl(f)}). Use Dividir.`);ps.push({forma,valor:f})}}
  const din=r2(ps.filter(p=>p.forma==='Dinheiro').reduce((s,p)=>s+p.valor,0));
  const v={id:uuid(),caixa_id:CX.id,criado_em:new Date().toISOString(),
    itens:cart.map(x=>({produto_id:x.pid,nome:x.nome,unidade:x.un,categoria:x.cat,qtd:x.q,preco:linhaPr(x),custo:x.cu})),
    subtotal:sub(),desconto:desc(),total:total(),pagamentos:ps,recebido_dinheiro:r2(din+troco),troco};
  v.itens.forEach(x=>{const p=P(x.produto_id);if(p)p.estoque=r3(p.estoque-x.qtd)});ls.set('sp_cx_prod',PROD);
  FILA.push({op:'venda',v});salvarFila();VLOC.push({...v,enviada:false});salvarVloc();
  const s=cupom(v,CONF.loja);mostrarCupom(s);imprimir(s);
  cart=[];pags=[];forma='Dinheiro';$('#desc').value=0;$('#receb').value='';rCart();sincronizar()}
$('#fin').onclick=finalizar;
$('#canc').onclick=()=>cart.length&&ask('Cancelar a venda em andamento? Os itens serão removidos.',()=>{cart=[];pags=[];$('#desc').value=0;$('#receb').value='';rCart();$('#busca').focus()});
$('#prC').onclick=()=>imprimir($('#cupom').textContent);
$('#dC').addEventListener('close',()=>{if(CX)$('#busca').focus()});
// no cupom: Enter (ou Esc) continua, F5 imprime de novo; bipar o próximo produto já fecha e começa a nova venda
$('#dC').addEventListener('keydown',e=>{
  if(e.key==='Enter'){e.preventDefault();$('#dC').close()}
  else if(e.key==='F5'){e.preventDefault();$('#prC').click()}
  else if(CX&&/^[0-9]$/.test(e.key)&&!e.ctrlKey&&!e.altKey){e.preventDefault();$('#dC').close();const b=$('#busca');b.focus();b.value+=e.key}});

/* ---------- consulta de preço ---------- */
$('#btConsulta').onclick=()=>{$('#consBusca').value='';$('#consRes').innerHTML='';$('#dCons').showModal();$('#consBusca').focus()};
$('#consBusca').addEventListener('keydown',e=>{if(e.key!=='Enter')return;e.preventDefault();const t=e.target.value.trim();const m=find(t);const b=balanca(t,PROD,CONF.balanca);
  const p=m[0]||(b&&b.p);e.target.select();
  if(!p){$('#consRes').innerHTML='<p>Produto não encontrado.</p>';return}
  $('#consRes').innerHTML=`<p style="margin:0;font-weight:600;font-size:20px">${esc(p.nome)}</p><div class="consulta">${brl(p.preco)} <small style="font-size:20px">/ ${esc(p.unidade)}</small></div>${p.atacado_qtd>0&&p.atacado_preco>0?`<p style="margin:0">Atacado: ${brl(p.atacado_preco)} a partir de ${qf(p.atacado_qtd)} ${esc(p.unidade)}</p>`:''}<p class="note">Estoque: ${qf(p.estoque)} ${esc(p.unidade)} · código ${esc(p.codigo)}</p>`});

/* ---------- vendas deste caixa ---------- */
$('#btVendas').onclick=()=>{
  $('#vB').innerHTML=VLOC.slice().reverse().map(v=>`<tr><td>${v.numero||'—'}</td><td>${SP.hora(v.criado_em)}</td><td>${esc(v.pagamentos.map(p=>p.forma).join(' + '))}</td><td class="num"><b>${brl(v.total)}</b>${v.enviada?'':' <span class="tag t-low">aguardando envio</span>'}</td><td><button class="g mini" data-cv="${v.id}">Cupom</button></td></tr>`).join('')||'<tr><td colspan="5" class="note">Nenhuma venda neste caixa ainda.</td></tr>';
  $('#dVendas').showModal()};
$('#vB').onclick=e=>{const b=e.target.closest('[data-cv]');if(!b)return;const v=VLOC.find(x=>x.id===b.dataset.cv);$('#dVendas').close();mostrarCupom(cupom(v,CONF.loja))};

/* ---------- sangria / suprimento ---------- */
$('#btSangria').onclick=()=>{$('#formSang').reset();$('#dSang').showModal()};
$('#formSang').addEventListener('submit',e=>{e.preventDefault();const f=e.target.elements,t=f.t.value,v=r2(+f.v.value),m=f.m.value.trim();if(!(v>0))return;
  FILA.push({op:'mov',row:{id:uuid(),caixa_id:CX.id,tipo:t,valor:v,motivo:m||null,criado_em:new Date().toISOString()}});salvarFila();sincronizar();$('#dSang').close();
  imprimir(`${cab(CONF.loja)}${ln}\n${t.toUpperCase()}\n${new Date().toLocaleString('pt-BR')}\n${pad('Valor',brl(v))}\n${m?'Motivo: '+m+'\n':''}\n\nAssinatura: ____________________\n`);toast(t+' de '+brl(v)+' registrada')});

/* ---------- fechar caixa ---------- */
let resumo=null;
$('#btFechar').onclick=async()=>{if(cart.length)return toast('Finalize ou cancele a venda antes de fechar o caixa');
  await sincronizar();if(FILA.length)return toast(`Há ${FILA.length} registro(s) esperando a internet. Para fechar o caixa, a conexão precisa voltar.`);
  $('#fechB').innerHTML='<tr><td class="note">Calculando…</td></tr>';$('#formFech').reset();$('#fechDif').textContent='';$('#dFech').showModal();
  try{resumo=await q(db.rpc('resumo_caixa',{p_caixa:CX.id}))}catch(e){$('#dFech').close();return toast(erroTxt(e))}
  const por=resumo.por_forma||{};
  const linhas=[['Troco inicial',resumo.troco_inicial],...['Dinheiro','PIX','Débito','Crédito'].map(f=>['Vendas em '+f,por[f]||0]),['Suprimentos',resumo.suprimentos],['Sangrias',-resumo.sangrias]];
  $('#fechB').innerHTML=linhas.map(l=>`<tr><td>${esc(l[0])}</td><td class="num">${brl(l[1])}</td></tr>`).join('')+`<tr><td><b>Dinheiro que deve ter na gaveta</b></td><td class="num"><b>${brl(resumo.esperado)}</b></td></tr>`;
  $('#formFech').elements.cont.focus()};
$('#formFech').elements.cont.oninput=e=>{if(!resumo)return;const d=r2((+e.target.value||0)-resumo.esperado);
  $('#fechDif').textContent=d===0?'Caixa batendo certinho.':d>0?`Sobrando ${brl(d)}.`:`Faltando ${brl(-d)}.`;$('#fechDif').style.color=d<0?'var(--red)':'var(--ok)'};
$('#formFech').addEventListener('submit',async e=>{e.preventDefault();if(!resumo)return;const cont=r2(+e.target.elements.cont.value||0);
  let r;try{r=await q(db.rpc('fechar_caixa',{p_caixa:CX.id,p_contado:cont}))}catch(x){return toast(erroTxt(x))}
  $('#dFech').close();const por=r.por_forma||{};
  let s=`${cab(CONF.loja)}${ln}\nFECHAMENTO DE CAIXA — ${TERM}\nAbertura:   ${new Date(r.aberto_em).toLocaleString('pt-BR')}\nFechamento: ${new Date(r.fechado_em).toLocaleString('pt-BR')}\n${ln}\n${pad('Vendas',String(r.vendas))}\n`;
  Object.entries(por).forEach(([f,v])=>s+=pad(f,brl(v))+'\n');
  s+=`${pad('TOTAL VENDIDO',brl(r.vendido))}\n${ln}\n${pad('Troco inicial',brl(r.troco_inicial))}\n${pad('Suprimentos',brl(r.suprimentos))}\n${pad('Sangrias','-'+brl(r.sangrias))}\n${pad('Esperado na gaveta',brl(r.esperado))}\n${pad('Contado',brl(r.contado))}\n${pad('Diferença',brl(r.diferenca))}\n${ln}\n`;
  CX=null;ls.set('sp_cx_caixa',null);VLOC=[];salvarVloc();resumo=null;mostrarCupom(s);imprimir(s);mostrar()});

/* ---------- atalhos ---------- */
$('#btAjuda').onclick=()=>$('#dAjuda').showModal();
addEventListener('keydown',e=>{if(!$('#login').hidden||!CX)return;if(document.querySelector('dialog[open]'))return;
  const k=e.key,go=f=>{e.preventDefault();f()};
  if(k==='F1')go(()=>$('#dAjuda').showModal());
  else if(k==='F2')go(()=>$('#busca').focus());
  else if(k==='F3')go(editQ);
  else if(k==='F4')go(finalizar);
  else if(FORMA_TECLA[k])go(()=>escolherForma(FORMA_TECLA[k]));
  else if(k==='F9')go(()=>{$('#desc').focus();$('#desc').select()});
  else if(k==='F10')go(()=>$('#btConsulta').click());
  else if(k==='F11')go(()=>$('#btSangria').click());
  else if(k==='F12')go(()=>$('#btFechar').click());
  else if(k==='Escape'&&cart.length)go(()=>$('#canc').click())});
}
if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
