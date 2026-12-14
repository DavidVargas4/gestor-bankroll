const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const dinero = (n) => 'L ' + Number(n).toLocaleString('es-HN', { maximumFractionDigits: 2 });

const fechaCorta = (f) => new Date(f).toLocaleString('es-HN', { dateStyle: 'short', timeStyle: 'short' });

function usuarioActual() {
  try { return JSON.parse(localStorage.getItem('usuario')) || {}; } catch { return {}; }
}

// Llama a la API con el token. Si el token venció, vuelve al login.
async function api(url, opciones = {}) {
  const respuesta = await fetch(url, {
    method: opciones.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${localStorage.getItem('token')}`
    },
    body: opciones.body ? JSON.stringify(opciones.body) : undefined
  });

  if (respuesta.status === 401) {
    localStorage.clear();
    window.location.href = '/pages/login.html';
    throw new Error('Sesión vencida');
  }

  const data = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) throw new Error(data.error || 'Error del servidor');
  return data;
}

// Muestra un mensaje en el cuadro de alerta de la pantalla (o del formulario)
function avisar(texto, tipo = 'danger', id = 'alerta') {
  const caja = document.getElementById(id);
  if (!caja) return alert(texto);
  caja.textContent = texto;
  caja.className = `alert alert-${tipo}`;
  if (id === 'alerta') window.scrollTo(0, 0);
}

// Descarga un archivo enviando el token (para el CSV)
async function descargar(url, nombre) {
  const r = await fetch(url, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
  if (!r.ok) throw new Error('No se pudo descargar el archivo');
  const blob = await r.blob();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(a.href);
}