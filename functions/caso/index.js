export function onRequestGet() {
  return new Response(null, { status: 302, headers: { location: "/" } });
}
