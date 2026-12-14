(function () {
  if (!localStorage.getItem('token')) {
    window.location.href = '/pages/login.html';
    return;
  }

  let usuario = {};
  try { usuario = JSON.parse(localStorage.getItem('usuario')) || {}; } catch (e) {}

  const paginas = [
    { href: '/pages/inicio.html', icono: '🏠', texto: 'Inicio' },
    { href: '/pages/bankrolls.html', icono: '💰', texto: 'Bankrolls' },
    { href: '/pages/apuestas.html', icono: '🎯', texto: 'Apuestas' },
    { href: '/pages/tendencias.html', icono: '📈', texto: 'Tendencias' }
  ];
  if (usuario.rol === 'admin') {
    paginas.push({ href: '/pages/admin.html', icono: '⚙️', texto: 'Admin' });
  }

  const barra = document.createElement('nav');
  barra.className = 'barra-inferior fixed-bottom bg-white border-top d-flex';
  barra.innerHTML = paginas.map((p) =>
    `<a href="${p.href}" class="${location.pathname === p.href ? 'activo' : ''}">` +
    `<span class="icono">${p.icono}</span>${p.texto}</a>`
  ).join('');
  document.body.appendChild(barra);

  const salir = document.getElementById('btn-salir');
  if (salir) {
    salir.addEventListener('click', () => {
      localStorage.clear();
      window.location.href = '/pages/login.html';
    });
  }
})();