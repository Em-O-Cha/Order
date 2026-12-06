-- สำรองข้อมูลที่อยู่ใน Supabase อย่างเดียว (6/12/69): Members LINE เรียกสัปดาห์ละครั้ง แล้วเขียนลงชีต "สำรองข้อมูล Supabase"
-- บัญชีสำรองคัดลอกชีตนั้นไปเก็บเอง · ค่าตั้งที่ชื่อมีคำว่า key / secret / token / password ไม่ถูกส่งออก
create or replace function public.backup_export()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'signup.requests',      coalesce((select jsonb_agg(to_jsonb(t) order by t.created_at) from signup.requests t), '[]'),
    'orders.requests',      coalesce((select jsonb_agg(to_jsonb(t) order by t.created_at) from orders.requests t), '[]'),
    'orders.card_payments', coalesce((select jsonb_agg(to_jsonb(t) order by t.created_at) from orders.card_payments t), '[]'),
    'orders.card_events',   coalesce((select jsonb_agg(to_jsonb(t) order by t.received_at) from orders.card_events t), '[]'),
    'loyalty.receipts',     coalesce((select jsonb_agg(to_jsonb(t) order by t.created_at) from loyalty.receipts t), '[]'),
    'loyalty.shipments',    coalesce((select jsonb_agg(to_jsonb(t) order by t.created_at) from loyalty.shipments t), '[]'),
    'booth.leads',          coalesce((select jsonb_agg(to_jsonb(t) order by t.created_at) from booth.leads t), '[]'),
    'booth.staff',          coalesce((select jsonb_agg(to_jsonb(t)) from booth.staff t), '[]'),
    'orders.settings',      coalesce((select jsonb_agg(to_jsonb(t)) from orders.settings t where t.key !~* '(key|secret|token|password)'), '[]'),
    'loyalty.settings',     coalesce((select jsonb_agg(to_jsonb(t)) from loyalty.settings t where t.key !~* '(key|secret|token|password)'), '[]'),
    'signup.settings',      coalesce((select jsonb_agg(to_jsonb(t)) from signup.settings t where t.key !~* '(key|secret|token|password)'), '[]')
  );
$$;
revoke all on function public.backup_export() from public, anon, authenticated;
grant execute on function public.backup_export() to service_role;
