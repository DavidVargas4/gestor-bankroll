const alerta = document.getElementById('alerta');

function mostrarAlerta(texto, tipo) {
  alerta.textContent = texto;
  alerta.className = `alert alert-${tipo}`;
}

async function enviar(url, datos) {
  const respuesta = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(datos)
  });
  const data = await respuesta.json();
  return { ok: respuesta.ok, data };
}

// Iniciar sesión
document.getElementById('form-login').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const { ok, data } = await enviar('/login', {
      correo: document.getElementById('login-correo').value,
      contrasena: document.getElementById('login-contrasena').value
    });

    if (!ok) return mostrarAlerta(data.error, 'danger');

    // Guardamos el token y los datos del usuario en el navegador
    localStorage.setItem('token', data.token);
    localStorage.setItem('usuario', JSON.stringify(data.usuario));
    window.location.href = '/pages/inicio.html';
  } catch (error) {
    mostrarAlerta('No se pudo conectar con el servidor', 'danger');
  }
});

// Registro
document.getElementById('form-registro').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const { ok, data } = await enviar('/registro', {
      nombre: document.getElementById('reg-nombre').value,
      correo: document.getElementById('reg-correo').value,
      contrasena: document.getElementById('reg-contrasena').value
    });

    if (!ok) return mostrarAlerta(data.error, 'danger');

    mostrarAlerta('Cuenta creada. Ya puedes iniciar sesión.', 'success');
    e.target.reset();
    bootstrap.Tab.getOrCreateInstance(document.querySelector('[data-bs-target="#tab-login"]')).show();
  } catch (error) {
    mostrarAlerta('No se pudo conectar con el servidor', 'danger');
  }
});