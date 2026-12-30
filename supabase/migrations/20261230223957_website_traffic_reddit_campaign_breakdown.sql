CREATE OR REPLACE FUNCTION public.website_traffic_report(p_workspace uuid, p_days integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  today_start timestamptz := date_trunc('day', now(), 'America/Denver');
begin
  if p_workspace is distinct from 'a6e5e1d8-72a9-4c78-adc6-29b41e26c61f'::uuid or not exists (
    select 1 from public.workspace_members where workspace_id = p_workspace and user_id = auth.uid()
  ) then raise exception 'Cheese Louise HQ access required' using errcode = '42501'; end if;
  if p_days is null or p_days not in (7,30) then raise exception 'Choose 7 or 30 days'; end if;
  return (
    with recent as (
      select * from public.website_events where occurred_at >= (today_start at time zone 'America/Denver' - make_interval(days => p_days-1)) at time zone 'America/Denver'
    ), visits as (
      select distinct on(session_id) session_id, source, campaign from recent where event = 'page_view' order by session_id, occurred_at, id
    )
    select jsonb_build_object(
      'visitors', (select count(distinct visitor) from recent where event = 'page_view'),
      'sessions', (select count(*) from visits),
      'views', (select count(*) from recent where event = 'page_view'),
      'cards', (select count(*) from recent where event = 'bingo_card_started'),
      'clicks', (select count(*) from recent where event = 'episode_link_clicked'),
      'previousVisitors', (select count(distinct visitor) from public.website_events
        where event = 'page_view'
          and occurred_at >= (today_start at time zone 'America/Denver' - make_interval(days => 2*p_days-1)) at time zone 'America/Denver'
          and occurred_at < (today_start at time zone 'America/Denver' - make_interval(days => p_days-1)) at time zone 'America/Denver'),
      'hosts', coalesce((select jsonb_object_agg(host, visitors) from
        (select host, count(distinct visitor) visitors from recent where event = 'page_view' group by host) h), '{}'::jsonb),
      'sources', coalesce((select jsonb_agg(to_jsonb(s) order by sessions desc, source) from
        (select source, campaign, count(*) sessions from visits group by 1,2 order by 3 desc,1,2 limit 8) s), '[]'::jsonb),
      'reddit_campaigns', coalesce((select jsonb_agg(to_jsonb(r) order by r.sessions desc,r.pageviews desc,r.campaign) from (
        select coalesce(nullif(campaign,''),'(untagged)') campaign,
          count(*) filter(where event='page_view') pageviews,
          count(distinct session_id) filter(where event='page_view') sessions,
          count(*) filter(where event='bingo_card_started') cards,
          count(*) filter(where event='episode_link_clicked') clicks
        from recent
        where lower(source) in ('reddit','reddit.com','redd.it') or lower(source) like '%.reddit.com'
        group by 1
      ) r), '[]'::jsonb),
      'suggestions', coalesce((select jsonb_agg(to_jsonb(t) order by received_at desc) from
        (select trope, movie, received_at from public.website_trope_suggestions order by received_at desc limit 20) t), '[]'::jsonb),
      'cocktail_suggestions', coalesce((select jsonb_agg(to_jsonb(c) order by received_at desc) from
        (select name, movie, ingredients, method, received_at from public.website_cocktail_suggestions order by received_at desc limit 20) c), '[]'::jsonb)
    )
  );
end $function$
;
