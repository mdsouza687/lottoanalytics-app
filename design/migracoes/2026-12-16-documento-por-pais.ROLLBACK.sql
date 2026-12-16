-- Como desfazer a migração 2026-12-16-documento-por-pais.sql na PRODUÇÃO (versões que estavam no ar antes, lidas em 16/12/2026).
create or replace function public.rpc_participante_precisa_cpf(p_bolao_participante_id uuid)
returns boolean language sql stable security definer set search_path to 'public', 'pg_temp'
as $$
  select coalesce((
    select regexp_replace(coalesce(bp.cpf, ''), '\D', '', 'g') !~ '^\d{11}$'
    from public.bolao_participantes bp
    where bp.id = p_bolao_participante_id and bp.participante_user_id = auth.uid() and bp.deleted_at is null
  ), false);
$$;

create or replace function public.rpc_participante_salvar_perfil_pais(p_pais text, p_doc_tipo text, p_doc_ultimos text, p_doc_estado_emissor text, p_estado_residencia text, p_data_nascimento date, p_pag_tipo text, p_pag_valor text)
returns void language plpgsql security definer set search_path to 'public', 'pg_temp'
as $function$
begin
  if auth.uid() is null then raise exception 'não autenticado'; end if;
  if p_pais is null or p_pais not in ('BR','US','GB','ES','IT') then raise exception 'país inválido'; end if;
  if p_pais <> 'BR' and not public._flag_ativa('multipais') then raise exception 'Outros países ainda não estão habilitados'; end if;
  if p_data_nascimento is not null and (p_data_nascimento > current_date or p_data_nascimento < date '1900-01-01') then
    raise exception 'data de nascimento inválida';
  end if;
  update public.perfis set pais = p_pais, updated_at = now() where id = auth.uid();
  insert into public.participante_perfil(user_id, pais, doc_tipo, doc_ultimos, doc_estado_emissor, estado_residencia, data_nascimento, pix, pix_tipo, atualizado_em)
    values (auth.uid(), p_pais, nullif(p_doc_tipo,''), nullif(right(coalesce(p_doc_ultimos,''), 4),''), nullif(p_doc_estado_emissor,''), nullif(p_estado_residencia,''), p_data_nascimento, nullif(p_pag_valor,''), nullif(p_pag_tipo,''), now())
  on conflict (user_id) do update set
    pais = excluded.pais,
    doc_tipo = coalesce(excluded.doc_tipo, public.participante_perfil.doc_tipo),
    doc_ultimos = coalesce(excluded.doc_ultimos, public.participante_perfil.doc_ultimos),
    doc_estado_emissor = coalesce(excluded.doc_estado_emissor, public.participante_perfil.doc_estado_emissor),
    estado_residencia = coalesce(excluded.estado_residencia, public.participante_perfil.estado_residencia),
    data_nascimento = coalesce(excluded.data_nascimento, public.participante_perfil.data_nascimento),
    pix = coalesce(excluded.pix, public.participante_perfil.pix),
    pix_tipo = coalesce(excluded.pix_tipo, public.participante_perfil.pix_tipo),
    atualizado_em = now();
end;
$function$;

update public.app_flags set ativo = false where chave = 'multipais';   -- estava false
drop function if exists public.rpc_bolao_participantes_documento(uuid);  -- não existia
