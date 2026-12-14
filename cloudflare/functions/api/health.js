export async function onRequestGet() {
  return Response.json({
    status: 'ok',
    service: 'REI LEAD TO DEAL API',
    timestamp: new Date().toISOString()
  }, { headers: { 'Cache-Control': 'no-store' } });
}
