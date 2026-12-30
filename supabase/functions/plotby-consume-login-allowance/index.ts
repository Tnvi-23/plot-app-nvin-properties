import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (status: number, body: Record<string, unknown>) => new Response(JSON.stringify(body), { status, headers: { ...headers, 'Content-Type': 'application/json' } });

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers });
  if (request.method !== 'POST') return json(405, { allowed: false, code: 'METHOD_NOT_ALLOWED' });
  const body = await request.json().catch(() => ({}));
  const deviceId = typeof body.deviceId === 'string' ? body.deviceId.trim() : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const userId = typeof body.userId === 'string' ? body.userId : null;
  if (deviceId.length < 16 || !phone || !userId) return json(400, { allowed: false, code: 'INVALID_REQUEST' });
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) return json(500, { allowed: false, code: 'SERVER_NOT_CONFIGURED' });
  const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await admin.rpc('consume_plotby_login_allowance', { p_device_id: deviceId, p_phone: phone, p_user_id: userId });
  if (error) return json(500, { allowed: false, code: 'RATE_LIMIT_CHECK_FAILED' });
  const result = Array.isArray(data) ? data[0] : data;
  return json(200, { allowed: result?.allowed === true, remainingSeconds: Number(result?.remaining_seconds || 0), successfulLogins: Number(result?.successful_logins || 0) });
});
