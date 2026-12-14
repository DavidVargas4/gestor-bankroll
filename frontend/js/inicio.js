const token = localStorage.getItem('token');

async function cargarPerfil() {
  if (!token) return (window.location.href = '/pages/login.html');

  // Pedimos /perfil con el token para confirmar que sigue siendo válido
  const respuesta = await fetch('/perfil', {
    headers: { Authorization: `Bearer ${token}` }
  });

  if (!respuesta.ok) {
    localStorage.clear();
    return (window.location.href = '/pages/login.html');
  }

  const usuario = JSON.parse(localStorage.getItem('usuario'));
  document.getElementById('nombre-usuario').textContent = usuario.nombre;
}

document.getElementById('btn-salir').addEventListener('click', () => {
  localStorage.clear();
  window.location.href = '/pages/login.html';
});

cargarPerfil();