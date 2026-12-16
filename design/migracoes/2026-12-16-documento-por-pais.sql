-- Documento por país no cadastro (16/12/2026). Aplicada no TESTE; na PRODUÇÃO só no dia da publicação, com "pode subir".
-- 1) A entrada no bolão ("precisa informar o documento"): brasileiro = CPF de 11 dígitos; quem não é brasileiro = documento do país OU CPF (estrangeiro também pode tirar CPF).
create or replace function public.rpc_participante_precisa_cpf(p_bolao_participante_id uuid)
returns boolean language sql stable security definer set search_path to 'public', 'pg_temp'
as $$
  select coalesce((
    select case when coalesce(pp.pais, p.pais, 'BR') = 'BR'
                then regexp_replace(coalesce(bp.cpf, ''), '\D', '', 'g') !~ '^\d{11}$'
                else coalesce(pp.doc_ultimos, '') = '' and regexp_replace(coalesce(bp.cpf, ''), '\D', '', 'g') !~ '^\d{11}$' end
      from public.bolao_participantes bp
      left join public.perfis p on p.id = bp.participante_user_id
      left join public.participante_perfil pp on pp.user_id = bp.participante_user_id
     where bp.id = p_bolao_participante_id and bp.participante_user_id = auth.uid() and bp.deleted_at is null
  ), false);
$$;
revoke all on function public.rpc_participante_precisa_cpf(uuid) from public, anon;
grant execute on function public.rpc_participante_precisa_cpf(uuid) to authenticated;
-- 2) Liga o cadastro de outros países (as colunas e as funções rpc_participante_salvar_perfil_pais / obter_perfil_pais já existem na produção desde 16/10).
insert into public.app_flags (chave, ativo) values ('multipais', true) on conflict (chave) do update set ativo = true;
-- 3) O app só é liberado para maiores de 18 anos: o servidor recusa data de nascimento de menor (rpc_participante_salvar_perfil_pais).
--    Aplicar com o texto completo da função (a versão com a checagem está na migração "perfil_pais_somente_maiores_de_18" do TESTE; copiar de lá).

-- 4) Organizador: de cada participante, o país e se já tem documento (CPF válido no bolão, ou documento do país no cadastro de quem não é brasileiro).
--    Usada pelo selo "Sem CPF / Sem documento" e pelo aviso da tela Participantes.
create or replace function public.rpc_bolao_participantes_documento(p_bolao_id uuid)
returns table(bolao_participante_id uuid, pais text, tem_documento boolean)
language sql stable security definer set search_path to 'public', 'pg_temp'
as $$
  select bp.id,
         coalesce(pp.pais, p.pais, 'BR'),
         case when coalesce(pp.pais, p.pais, 'BR') = 'BR'
              then regexp_replace(coalesce(bp.cpf, ''), '\D', '', 'g') ~ '^\d{11}$'
              else coalesce(pp.doc_ultimos, '') <> '' or regexp_replace(coalesce(bp.cpf, ''), '\D', '', 'g') ~ '^\d{11}$' end
    from public.bolao_participantes bp
    join public.boloes b on b.id = bp.bolao_id
    left join public.perfis p on p.id = bp.participante_user_id
    left join public.participante_perfil pp on pp.user_id = bp.participante_user_id
   where bp.bolao_id = p_bolao_id and bp.deleted_at is null and b.deleted_at is null and b.user_id = auth.uid();
$$;
revoke all on function public.rpc_bolao_participantes_documento(uuid) from public, anon;
grant execute on function public.rpc_bolao_participantes_documento(uuid) to authenticated;
