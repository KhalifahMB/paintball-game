// Shared CORS — must list EVERY custom header browser sends
export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-player-token, x-paintball-client',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Access-Control-Max-Age': '86400',
};
export function handleOptions(req) {
  if (req.method === 'OPTIONS')
    return new Response(null, { status: 204, headers: corsHeaders });
  return null;
}
