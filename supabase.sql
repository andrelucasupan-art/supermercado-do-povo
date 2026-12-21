-- =====================================================================
--  Supermercado do Povo — banco de dados (Supabase)
--  Cole tudo no Supabase: SQL Editor → New query → Run.
--  Pode rodar de novo sem perder dados (só cria o que falta).
-- =====================================================================

-- ---------- Tabelas ----------
create table if not exists produtos (
  id            uuid primary key default gen_random_uuid(),
  codigo        text not null unique,
  nome          text not null,
  categoria     text not null default 'Outros',
  unidade       text not null default 'UN' check (unidade in ('UN','KG','L','CX','PCT')),
  custo         numeric(12,2) not null default 0,
  preco         numeric(12,2) not null default 0,
  estoque       numeric(12,3) not null default 0,
  minimo        numeric(12,3) not null default 0,
  atacado_qtd   numeric(12,3) not null default 0,
  atacado_preco numeric(12,2) not null default 0,
  validade      date,
  ativo         boolean not null default true,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table if not exists notas (
  id           uuid primary key default gen_random_uuid(),
  numero       text not null,
  fornecedor   text not null,
  data_emissao date,
  valor_total  numeric(12,2) not null default 0,
  obs          text,
  criado_em    timestamptz not null default now()
);

-- importação de XML: chave da nota (não deixa lançar a mesma nota duas vezes) e CNPJ do fornecedor
alter table notas add column if not exists chave text unique;
alter table notas add column if not exists cnpj text;

-- lembra qual produto do mercado é cada código do fornecedor, e quantas unidades vêm na embalagem
create table if not exists produto_fornecedor (
  id                uuid primary key default gen_random_uuid(),
  cnpj              text not null,
  codigo_fornecedor text not null,
  produto_id        uuid not null references produtos(id) on delete cascade,
  fator             numeric(12,3) not null default 1 check (fator > 0),
  unique (cnpj, codigo_fornecedor)
);

create table if not exists movimentos (
  id           uuid primary key default gen_random_uuid(),
  produto_id   uuid references produtos(id) on delete set null,
  produto_nome text,
  tipo         text not null,          -- Entrada, Saída, Ajuste, Venda, Estorno, Preço
  qtd          numeric(12,3) not null default 0,
  custo        numeric(12,2),
  motivo       text,
  nota_id      uuid references notas(id) on delete set null,
  venda_id     uuid,
  criado_em    timestamptz not null default now()
);
create index if not exists movimentos_criado on movimentos(criado_em desc);
create index if not exists movimentos_nota on movimentos(nota_id);

create table if not exists caixas (
  id            uuid primary key default gen_random_uuid(),
  terminal      text not null default 'Caixa 1',
  aberto_em     timestamptz not null default now(),
  fechado_em    timestamptz,
  troco_inicial numeric(12,2) not null default 0,
  status        text not null default 'aberto' check (status in ('aberto','fechado')),
  vendido       numeric(12,2),
  esperado      numeric(12,2),
  contado       numeric(12,2),
  diferenca     numeric(12,2),
  por_forma     jsonb
);

create table if not exists caixa_movs (
  id        uuid primary key default gen_random_uuid(),
  caixa_id  uuid not null references caixas(id) on delete cascade,
  tipo      text not null check (tipo in ('Sangria','Suprimento')),
  valor     numeric(12,2) not null check (valor > 0),
  motivo    text,
  criado_em timestamptz not null default now()
);

create table if not exists vendas (
  id                uuid primary key,                       -- gerado no caixa (permite vender sem internet)
  numero            bigint generated always as identity,
  caixa_id          uuid references caixas(id),
  criado_em         timestamptz not null default now(),
  itens             jsonb not null,                         -- [{produto_id,nome,unidade,categoria,qtd,preco,custo}]
  subtotal          numeric(12,2) not null,
  desconto          numeric(12,2) not null default 0,
  total             numeric(12,2) not null,
  pagamentos        jsonb not null,                         -- [{forma,valor}]
  recebido_dinheiro numeric(12,2) not null default 0,
  troco             numeric(12,2) not null default 0,
  status            text not null default 'ok' check (status in ('ok','cancelada')),
  cancelada_em      timestamptz
);
create index if not exists vendas_criado on vendas(criado_em desc);
create index if not exists vendas_caixa on vendas(caixa_id);

create table if not exists config (
  id      int primary key default 1 check (id = 1),
  loja    jsonb not null default '{"nome":"Supermercado do Povo","cnpj":"","endereco":"","telefone":"","rodape":""}',
  balanca jsonb not null default '{"digitos":4,"tipo":"preco"}'
);
insert into config (id) values (1) on conflict (id) do nothing;

-- ---------- Histórico de preço e data de atualização ----------
create or replace function produtos_antes_update() returns trigger language plpgsql as $$
begin
  new.atualizado_em := now();
  if new.preco is distinct from old.preco then
    insert into movimentos(produto_id, produto_nome, tipo, qtd, motivo)
    values (new.id, new.nome, 'Preço', 0,
            'R$ ' || replace(to_char(old.preco,'FM999990.00'),'.',',') || ' → R$ ' || replace(to_char(new.preco,'FM999990.00'),'.',','));
  end if;
  return new;
end $$;
drop trigger if exists trg_produtos_update on produtos;
create trigger trg_produtos_update before update on produtos
  for each row execute function produtos_antes_update();

-- ---------- Venda: grava, baixa o estoque e registra (tudo de uma vez) ----------
create or replace function finalizar_venda(v jsonb) returns jsonb language plpgsql as $$
declare
  vid uuid := (v->>'id')::uuid;
  num bigint;
  it  jsonb;
begin
  -- aceita listas enviadas como texto
  if jsonb_typeof(v->'itens') = 'string' then v := jsonb_set(v, '{itens}', (v->>'itens')::jsonb); end if;
  if jsonb_typeof(v->'pagamentos') = 'string' then v := jsonb_set(v, '{pagamentos}', (v->>'pagamentos')::jsonb); end if;
  if jsonb_typeof(v->'itens') <> 'array' or jsonb_array_length(v->'itens') = 0 then raise exception 'Venda sem itens'; end if;
  select numero into num from vendas where id = vid;          -- já enviada antes (internet caiu no meio)
  if found then return jsonb_build_object('id', vid, 'numero', num, 'repetida', true); end if;

  insert into vendas(id, caixa_id, criado_em, itens, subtotal, desconto, total, pagamentos, recebido_dinheiro, troco)
  values (vid, nullif(v->>'caixa_id','')::uuid, coalesce((v->>'criado_em')::timestamptz, now()), v->'itens',
          (v->>'subtotal')::numeric, coalesce((v->>'desconto')::numeric,0), (v->>'total')::numeric,
          v->'pagamentos', coalesce((v->>'recebido_dinheiro')::numeric,0), coalesce((v->>'troco')::numeric,0))
  returning numero into num;

  for it in select * from jsonb_array_elements(v->'itens') loop
    update produtos set estoque = estoque - (it->>'qtd')::numeric where id = (it->>'produto_id')::uuid;
    insert into movimentos(produto_id, produto_nome, tipo, qtd, motivo, venda_id)
    values ((it->>'produto_id')::uuid, it->>'nome', 'Venda', -(it->>'qtd')::numeric, 'Venda nº ' || num, vid);
  end loop;
  return jsonb_build_object('id', vid, 'numero', num);
end $$;

-- ---------- Cancelar venda: devolve ao estoque ----------
create or replace function cancelar_venda(p_id uuid) returns void language plpgsql as $$
declare r vendas; it jsonb;
begin
  select * into r from vendas where id = p_id for update;
  if not found then raise exception 'Venda não encontrada'; end if;
  if r.status = 'cancelada' then return; end if;
  update vendas set status = 'cancelada', cancelada_em = now() where id = p_id;
  for it in select * from jsonb_array_elements(r.itens) loop
    update produtos set estoque = estoque + (it->>'qtd')::numeric where id = (it->>'produto_id')::uuid;
    insert into movimentos(produto_id, produto_nome, tipo, qtd, motivo, venda_id)
    values ((it->>'produto_id')::uuid, it->>'nome', 'Estorno', (it->>'qtd')::numeric, 'Cancelamento da venda nº ' || r.numero, p_id);
  end loop;
end $$;

-- ---------- Entrada, saída ou ajuste avulso (sem nota) ----------
create or replace function movimentar_estoque(p_produto uuid, p_tipo text, p_qtd numeric, p_motivo text)
returns numeric language plpgsql as $$
declare atual numeric; nome_p text; dif numeric;
begin
  if p_tipo not in ('Entrada','Saída','Ajuste') then raise exception 'Tipo inválido'; end if;
  if p_qtd < 0 then raise exception 'Quantidade inválida'; end if;
  select estoque, nome into atual, nome_p from produtos where id = p_produto for update;
  if not found then raise exception 'Produto não encontrado'; end if;
  dif := case p_tipo when 'Entrada' then p_qtd when 'Saída' then -p_qtd else p_qtd - atual end;
  update produtos set estoque = estoque + dif where id = p_produto;
  insert into movimentos(produto_id, produto_nome, tipo, qtd, motivo) values (p_produto, nome_p, p_tipo, dif, nullif(p_motivo,''));
  return atual + dif;
end $$;

-- ---------- Entrada com nota fiscal (vários produtos de uma vez) ----------
-- p_nota:  {numero, fornecedor, data_emissao, valor_total, obs}
-- p_itens: [{produto_id, qtd, custo}]   custo > 0 atualiza o custo do produto
create or replace function lancar_nota(p_nota jsonb, p_itens jsonb) returns uuid language plpgsql as $$
declare nid uuid; it jsonb; nome_p text; c numeric;
begin
  if coalesce(trim(p_nota->>'numero'),'') = '' or coalesce(trim(p_nota->>'fornecedor'),'') = '' then
    raise exception 'Informe o número da nota e o fornecedor';
  end if;
  if jsonb_array_length(p_itens) = 0 then raise exception 'A nota não tem produtos'; end if;
  if nullif(p_nota->>'chave','') is not null and exists (select 1 from notas where chave = p_nota->>'chave') then
    raise exception 'Essa nota já foi lançada antes';
  end if;
  insert into notas(numero, fornecedor, data_emissao, valor_total, obs, chave, cnpj)
  values (trim(p_nota->>'numero'), trim(p_nota->>'fornecedor'), nullif(p_nota->>'data_emissao','')::date,
          coalesce(nullif(p_nota->>'valor_total','')::numeric,0), nullif(p_nota->>'obs',''),
          nullif(p_nota->>'chave',''), nullif(p_nota->>'cnpj',''))
  returning id into nid;
  for it in select * from jsonb_array_elements(p_itens) loop
    c := nullif(it->>'custo','')::numeric;
    update produtos set estoque = estoque + (it->>'qtd')::numeric,
                        custo = case when c > 0 then c else custo end
     where id = (it->>'produto_id')::uuid
     returning nome into nome_p;
    if nome_p is null then raise exception 'Produto da nota não encontrado'; end if;
    insert into movimentos(produto_id, produto_nome, tipo, qtd, custo, motivo, nota_id)
    values ((it->>'produto_id')::uuid, nome_p, 'Entrada', (it->>'qtd')::numeric, c,
            'NF ' || trim(p_nota->>'numero') || ' — ' || trim(p_nota->>'fornecedor'), nid);
  end loop;
  return nid;
end $$;

-- ---------- Resumo e fechamento do caixa ----------
create or replace function resumo_caixa(p_caixa uuid) returns jsonb language plpgsql stable as $$
declare cx caixas; por jsonb; vendido numeric; n int; din numeric; sang numeric; sup numeric;
begin
  select * into cx from caixas where id = p_caixa;
  if not found then raise exception 'Caixa não encontrado'; end if;
  select coalesce(jsonb_object_agg(forma, total),'{}'::jsonb) into por from (
    select p->>'forma' forma, sum((p->>'valor')::numeric) total
      from vendas v, jsonb_array_elements(v.pagamentos) p
     where v.caixa_id = p_caixa and v.status = 'ok' group by 1) x;
  select coalesce(sum(total),0), count(*) into vendido, n from vendas where caixa_id = p_caixa and status = 'ok';
  din := coalesce((por->>'Dinheiro')::numeric, 0);
  select coalesce(sum(valor) filter (where tipo='Sangria'),0), coalesce(sum(valor) filter (where tipo='Suprimento'),0)
    into sang, sup from caixa_movs where caixa_id = p_caixa;
  return jsonb_build_object('troco_inicial', cx.troco_inicial, 'por_forma', por, 'vendido', vendido, 'vendas', n,
    'sangrias', sang, 'suprimentos', sup, 'esperado', cx.troco_inicial + din + sup - sang, 'aberto_em', cx.aberto_em);
end $$;

create or replace function fechar_caixa(p_caixa uuid, p_contado numeric) returns jsonb language plpgsql as $$
declare r jsonb;
begin
  r := resumo_caixa(p_caixa);
  update caixas set status='fechado', fechado_em=now(), vendido=(r->>'vendido')::numeric, esperado=(r->>'esperado')::numeric,
         contado=p_contado, diferenca=p_contado-(r->>'esperado')::numeric, por_forma=r->'por_forma'
   where id = p_caixa and status = 'aberto';
  return r || jsonb_build_object('contado', p_contado, 'diferenca', p_contado-(r->>'esperado')::numeric, 'fechado_em', now());
end $$;

-- ---------- Segurança: só quem entrou com o e-mail do mercado ----------
do $$
declare t text;
begin
  foreach t in array array['produtos','notas','movimentos','caixas','caixa_movs','vendas','config','produto_fornecedor'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists "mercado" on %I', t);
    execute format('create policy "mercado" on %I for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;

revoke execute on function finalizar_venda(jsonb), cancelar_venda(uuid), movimentar_estoque(uuid,text,numeric,text),
  lancar_nota(jsonb,jsonb), resumo_caixa(uuid), fechar_caixa(uuid,numeric) from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke execute on function finalizar_venda(jsonb), cancelar_venda(uuid), movimentar_estoque(uuid,text,numeric,text), lancar_nota(jsonb,jsonb), resumo_caixa(uuid), fechar_caixa(uuid,numeric) from anon';
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    execute 'grant execute on function finalizar_venda(jsonb), cancelar_venda(uuid), movimentar_estoque(uuid,text,numeric,text), lancar_nota(jsonb,jsonb), resumo_caixa(uuid), fechar_caixa(uuid,numeric) to authenticated';
  end if;
end $$;

-- ---------- Atualização ao vivo: preço mudou na retaguarda, o caixa recebe ----------
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table produtos;
    exception when duplicate_object then null;
    end;
  end if;
end $$;
