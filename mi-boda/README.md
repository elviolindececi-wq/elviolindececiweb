# Private Wedding Experience · Mi boda (fase 2, MVP privado)

Portal privado de parejas (`/mi-boda/`) y panel de Ceci (`/mi-boda/admin/`) para elviolindececi.com.
Backend: Supabase, proyecto **Web Ceci** (`otpuehfoxrlhjskncebz`). Sitio estático en GitHub Pages: no hay servidor propio.

## Qué incluye
- Acceso por invitación individual: un solo uso, vence, se puede revocar y solo funciona con el mismo correo verificado y con la reserva confirmada.
- Panel de Ceci: alta y edición de parejas (fecha con zona horaria, paquete Signature/Ensemble, servicios, beneficios, estado), portada privada, invitaciones (enlace para WhatsApp o correo), integrantes, tareas del journey, cuestionario y carta de bienvenida (general o por pareja). Filtros por estado y paquete.
- Portal: dashboard (nombres, portada, fecha, cuenta regresiva, paquete, estado, progreso, próximas tareas), Welcome Experience (se puede releer), Before the First Note (8 preguntas, guardado automático, se continúa desde otro dispositivo, envío a Ceci), Our Wedding Journey (progreso = tareas aplicables completadas).

## Base de datos
1. `supabase/001_private_wedding_experience.sql`: tablas `pwe_*`, RLS, funciones y bucket privado `pwe-private`.
2. `supabase/002_grants.sql`: permisos de la API (los proyectos nuevos no los dan por defecto).
Ambos ya están aplicados en Web Ceci. La cuenta elviolindececi@gmail.com queda como admin automáticamente al crear su usuario. Para sumar a alguien del equipo:
`insert into pwe_admins(user_id, role) select id, 'admin' from auth.users where email = 'correo@ejemplo.com';`

## Pruebas
- `supabase/tests/cases.py`: 44 pruebas de aislamiento y permisos sobre Postgres local (`stub.sql` simula Supabase).
- `supabase/tests/remote_isolation_test.sql`: 13 pruebas en el proyecto real, dentro de una transacción que se deshace sola.
- `supabase/tests/e2e.py` + `mockapi.py`: recorrido completo del panel y el portal con Playwright.

## Pendiente antes de usarlo con parejas reales
- **SMTP propio** (Authentication → Emails → SMTP Settings): sin esto Supabase solo envía correos a miembros del proyecto y con límite muy bajo. Con SMTP también se pueden personalizar en español los correos de acceso.
- **Keep-alive**: el plan gratis pausa el proyecto tras 7 días sin uso; programar un ping como el de Tu Boda Organizada.
- Fases siguientes: banda sonora, reuniones, documentos y pagos, recomendador del Journal, posboda (carta «Ayer se casaron», QR de reseñas), automatizaciones.
