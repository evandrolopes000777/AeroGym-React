export function lerUsuarioDaSessao() {
  try { return JSON.parse(sessionStorage.getItem('aerogym.usuario') || 'null') }
  catch { return null }
}
