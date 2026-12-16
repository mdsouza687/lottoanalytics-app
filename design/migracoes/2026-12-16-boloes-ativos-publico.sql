-- Entrada do app (Figma, 16/12/2026): número público "Bolões ativos" = total de bolões ativos de todos os organizadores.
-- Mesmo critério da aba "Ativos" de Meus bolões: não removido e não encerrado (semana_fim + 13h, horário de Brasília).
-- Função NOVA (a rpc_estatisticas_publicas continua igual, então o app antigo não quebra).
-- Aplicada no banco de TESTE em 16/12/2026. NO BANCO DE PRODUÇÃO: aplicar ANTES de publicar o visual novo.
create or replace function public.rpc_boloes_ativos_publico()
returns bigint language sql stable security definer set search_path to 'public', 'pg_temp'
as $$
  select count(*)::bigint from public.boloes b
  where b.deleted_at is null and b.status = 'ativo'
    and not (b.semana_fim is not null and (to_date(b.semana_fim, 'DD/MM/YYYY')::timestamp + interval '13 hours') <= (now() at time zone 'America/Sao_Paulo'));
$$;
revoke all on function public.rpc_boloes_ativos_publico() from public;
grant execute on function public.rpc_boloes_ativos_publico() to anon, authenticated;
