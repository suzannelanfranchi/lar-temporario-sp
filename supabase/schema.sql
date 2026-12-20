-- Lar Temporário: etapa 1 (voluntários, busca por raio, pedidos com ficha e fotos)
-- Rode no Supabase: SQL Editor > New query > colar e executar.
create extension if not exists postgis;

-- ========== VOLUNTÁRIOS ==========
create table voluntarios (
  user_id uuid primary key references auth.users on delete cascade,
  nome text not null,
  bairro text not null,
  local geography(point,4326) not null,   -- nunca sai do banco
  tipos text[] not null default '{}',
  portes text[] not null default '{}',
  sexos text[] not null default '{}',
  ajuda text[] not null default '{}',
  duracao_max_dias int not null default 30 check (duracao_max_dias >= 0), -- 0 = até a adoção
  nao_aceita text[] not null default '{}',                                 -- ex.: 'Animal doente'
  disponivel boolean not null default true,                                -- botão "pausar"
  ong_confirmada boolean not null default false,                           -- só o admin altera
  pix text,
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);
create index on voluntarios using gist (local);

create table voluntarios_privado (       -- só o próprio dono enxerga
  user_id uuid primary key references auth.users on delete cascade,
  endereco text,
  whatsapp text
);

-- ========== PEDIDOS DE AJUDA ==========
create table pedidos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  tipo text not null, porte text not null, sexo text not null,
  idade text not null,        -- Filhote / Adulto / Idoso
  castrado text not null,     -- Sim / Não / Não sei
  vacinado text not null,
  convive text not null,      -- convive bem com outros animais?
  saude text not null,        -- Saudável / Doente ou ferido / Não sei
  descricao text not null,
  bairro text not null,
  local geography(point,4326) not null,
  fotos text[] not null default '{}' check (cardinality(fotos) <= 3),
  status text not null default 'aberto' check (status in ('aberto','encerrado')),
  criado_em timestamptz not null default now()
);
create index on pedidos using gist (local);

-- Sem políticas = ninguém acessa as tabelas direto. Tudo passa pelas funções abaixo.
alter table voluntarios enable row level security;
alter table voluntarios_privado enable row level security;
alter table pedidos enable row level security;
revoke all on voluntarios, voluntarios_privado, pedidos from anon, authenticated;

-- ========== FOTOS (Storage) ==========
insert into storage.buckets (id, name, public) values ('pedidos','pedidos',true) on conflict do nothing;
create policy "enviar fotos na propria pasta" on storage.objects for insert to authenticated
  with check (bucket_id = 'pedidos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "apagar fotos da propria pasta" on storage.objects for delete to authenticated
  using (bucket_id = 'pedidos' and (storage.foldername(name))[1] = auth.uid()::text);

-- ========== FUNÇÕES: VOLUNTÁRIOS ==========
create function salvar_voluntario(
  p_nome text, p_bairro text, p_lat float8, p_lng float8,
  p_tipos text[], p_portes text[], p_sexos text[], p_ajuda text[],
  p_duracao int, p_nao_aceita text[], p_disponivel boolean,
  p_pix text, p_endereco text, p_whatsapp text
) returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'não autenticado'; end if;
  insert into voluntarios (user_id,nome,bairro,local,tipos,portes,sexos,ajuda,duracao_max_dias,nao_aceita,disponivel,pix)
  values (auth.uid(),p_nome,p_bairro,st_setsrid(st_makepoint(p_lng,p_lat),4326)::geography,
          p_tipos,p_portes,p_sexos,p_ajuda,p_duracao,p_nao_aceita,p_disponivel,nullif(p_pix,''))
  on conflict (user_id) do update set nome=excluded.nome, bairro=excluded.bairro,
    local=excluded.local, tipos=excluded.tipos, portes=excluded.portes, sexos=excluded.sexos,
    ajuda=excluded.ajuda, duracao_max_dias=excluded.duracao_max_dias,
    nao_aceita=excluded.nao_aceita, disponivel=excluded.disponivel, pix=excluded.pix;
  insert into voluntarios_privado (user_id,endereco,whatsapp)
  values (auth.uid(),nullif(p_endereco,''),nullif(p_whatsapp,''))
  on conflict (user_id) do update set endereco=excluded.endereco, whatsapp=excluded.whatsapp;
end $$;

create function meu_cadastro() returns json language sql security definer set search_path = public as $$
  select json_build_object('nome',v.nome,'bairro',v.bairro,'tipos',v.tipos,'portes',v.portes,
    'sexos',v.sexos,'ajuda',v.ajuda,'duracao',v.duracao_max_dias,'nao_aceita',v.nao_aceita,
    'disponivel',v.disponivel,'pix',v.pix,'endereco',p.endereco,'whatsapp',p.whatsapp)
  from voluntarios v left join voluntarios_privado p using (user_id)
  where v.user_id = auth.uid();
$$;

-- Busca por raio: devolve só a distância, nunca coordenadas, endereço ou WhatsApp.
create function buscar_voluntarios(
  p_lat float8, p_lng float8, p_raio_km float8,
  p_tipos text[] default '{}', p_portes text[] default '{}', p_sexos text[] default '{}'
) returns table (user_id uuid, nome text, bairro text, distancia_km numeric,
                 tipos text[], portes text[], sexos text[], ajuda text[],
                 duracao_max_dias int, nao_aceita text[], pix text,
                 ong_confirmada boolean, tel_verificado boolean)
language sql stable security definer set search_path = public as $$
  with ponto as (select st_setsrid(st_makepoint(p_lng,p_lat),4326)::geography as g)
  select v.user_id, v.nome, v.bairro,
         round((st_distance(v.local, ponto.g)/1000)::numeric, 1),
         v.tipos, v.portes, v.sexos, v.ajuda, v.duracao_max_dias, v.nao_aceita, v.pix, v.ong_confirmada,
         exists(select 1 from auth.users u where u.id = v.user_id and u.phone_confirmed_at is not null)
  from voluntarios v, ponto
  where auth.uid() is not null and v.ativo and v.disponivel and v.user_id <> auth.uid()
    and st_dwithin(v.local, ponto.g, p_raio_km*1000)
    and (cardinality(p_tipos)=0  or v.tipos  && p_tipos)
    and (cardinality(p_portes)=0 or v.portes && p_portes)
    and (cardinality(p_sexos)=0  or v.sexos  && p_sexos)
  order by st_distance(v.local, ponto.g);
$$;

-- ========== FUNÇÕES: PEDIDOS ==========
create function criar_pedido(
  p_tipo text, p_porte text, p_sexo text, p_idade text, p_castrado text, p_vacinado text,
  p_convive text, p_saude text, p_descricao text, p_bairro text,
  p_lat float8, p_lng float8, p_fotos text[]
) returns uuid language plpgsql security definer set search_path = public as $$
declare novo uuid;
begin
  if auth.uid() is null then raise exception 'não autenticado'; end if;
  insert into pedidos (user_id,tipo,porte,sexo,idade,castrado,vacinado,convive,saude,descricao,bairro,local,fotos)
  values (auth.uid(),p_tipo,p_porte,p_sexo,p_idade,p_castrado,p_vacinado,p_convive,p_saude,p_descricao,p_bairro,
          st_setsrid(st_makepoint(p_lng,p_lat),4326)::geography, p_fotos)
  returning id into novo;
  return novo;
end $$;

create function listar_pedidos(p_lat float8, p_lng float8, p_raio_km float8)
returns table (id uuid, tipo text, porte text, sexo text, idade text, castrado text, vacinado text,
               convive text, saude text, descricao text, bairro text, distancia_km numeric,
               fotos text[], meu boolean, criado_em timestamptz)
language sql stable security definer set search_path = public as $$
  with ponto as (select st_setsrid(st_makepoint(p_lng,p_lat),4326)::geography as g)
  select p.id,p.tipo,p.porte,p.sexo,p.idade,p.castrado,p.vacinado,p.convive,p.saude,p.descricao,p.bairro,
         round((st_distance(p.local, ponto.g)/1000)::numeric, 1), p.fotos, p.user_id = auth.uid(), p.criado_em
  from pedidos p, ponto
  where auth.uid() is not null and p.status = 'aberto' and st_dwithin(p.local, ponto.g, p_raio_km*1000)
  order by p.criado_em desc;
$$;

create function encerrar_pedido(p_id uuid) returns void language sql security definer set search_path = public as $$
  update pedidos set status = 'encerrado' where id = p_id and user_id = auth.uid();
$$;


-- ========== PROCURA-SE (animais perdidos) ==========
create table procuras (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  nome text, tipo text not null, porte text not null, bairro text not null, descricao text not null,
  local geography(point,4326) not null,
  status text not null default 'aberto' check (status in ('aberto','encerrado')),
  criado_em timestamptz not null default now()
);
create index on procuras using gist (local);
alter table procuras enable row level security;
revoke all on procuras from anon, authenticated;

create function criar_procura(p_nome text, p_tipo text, p_porte text, p_bairro text, p_descricao text, p_lat float8, p_lng float8)
returns uuid language plpgsql security definer set search_path = public as $$
declare novo uuid;
begin
  if auth.uid() is null then raise exception 'não autenticado'; end if;
  insert into procuras (user_id,nome,tipo,porte,bairro,descricao,local)
  values (auth.uid(),nullif(p_nome,''),p_tipo,p_porte,p_bairro,p_descricao,st_setsrid(st_makepoint(p_lng,p_lat),4326)::geography)
  returning id into novo;
  return novo;
end $$;

create function listar_procuras(p_lat float8, p_lng float8, p_raio_km float8)
returns table (id uuid, nome text, tipo text, porte text, bairro text, descricao text, distancia_km numeric, meu boolean, criado_em timestamptz)
language sql stable security definer set search_path = public as $$
  with ponto as (select st_setsrid(st_makepoint(p_lng,p_lat),4326)::geography as g)
  select p.id,p.nome,p.tipo,p.porte,p.bairro,p.descricao, round((st_distance(p.local, ponto.g)/1000)::numeric,1),
         p.user_id = auth.uid(), p.criado_em
  from procuras p, ponto
  where auth.uid() is not null and p.status='aberto' and st_dwithin(p.local, ponto.g, p_raio_km*1000)
  order by p.criado_em desc;
$$;

create function encerrar_procura(p_id uuid) returns void language sql security definer set search_path = public as $$
  update procuras set status='encerrado' where id = p_id and user_id = auth.uid();
$$;

-- ========== SELOS DE CONFIANÇA ==========
create table solicitacoes_ong (
  user_id uuid primary key references auth.users on delete cascade,
  documento text not null,                       -- CNPJ ou link de comprovação
  status text not null default 'pendente' check (status in ('pendente','aprovada','recusada')),
  criado_em timestamptz not null default now()
);
alter table solicitacoes_ong enable row level security;
revoke all on solicitacoes_ong from anon, authenticated;

create function solicitar_selo_ong(p_documento text) returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'não autenticado'; end if;
  insert into solicitacoes_ong (user_id, documento) values (auth.uid(), p_documento)
  on conflict (user_id) do update set documento = excluded.documento, status = 'pendente';
end $$;

create function meu_status() returns json language sql security definer set search_path = public as $$
  select json_build_object(
    'tel_verificado', coalesce((select phone_confirmed_at is not null from auth.users where id = auth.uid()), false),
    'ong', case when exists (select 1 from voluntarios where user_id = auth.uid() and ong_confirmada) then 'ok'
                when exists (select 1 from solicitacoes_ong where user_id = auth.uid() and status = 'pendente') then 'analise'
                else '' end);
$$;

-- ========== PERMISSÕES ==========
revoke execute on function salvar_voluntario, meu_cadastro, buscar_voluntarios, criar_pedido, listar_pedidos, encerrar_pedido,
  criar_procura, listar_procuras, encerrar_procura, solicitar_selo_ong, meu_status from public, anon;
grant execute on function salvar_voluntario, meu_cadastro, buscar_voluntarios, criar_pedido, listar_pedidos, encerrar_pedido,
  criar_procura, listar_procuras, encerrar_procura, solicitar_selo_ong, meu_status to authenticated;
