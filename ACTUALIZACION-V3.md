# Actualización V3 — Dashboard, encuestas y evidencias

## Activar Supabase (solo una vez)
En el proyecto Supabase existente abre SQL Editor > New query, copia el contenido completo de `supabase/upgrade-v3.sql` y pulsa Run. No vuelvas a crear tu administrador ni cambies tu clave pública. La migración añade tablas y un bucket privado sin borrar los respaldos de `planner_state`. Si falta el esquema inicial, ejecuta primero `supabase/schema.sql`.

## Render
Conserva el comando actual:
```sh
mkdir -p dist && cp *.html dist/index.html && cp -r assets dist/
```
Publish Directory: `dist`. La página pública de respuesta está dentro de assets para no afectar el comodín del comando. No hacen falta variables de entorno nuevas.

## Pruebas después de desplegar
1. Abre el inicio. Cambia de sede y verifica indicadores de aforo proyectado, stands y tareas. Prueba navegación y edición en los módulos originales.
2. Inicia sesión como administrador en Administración. Si el acceso falla, revisa el mensaje de diagnóstico; no compartas contraseña.
3. En Crear encuestas, crea un borrador de dos preguntas de selección única. Publícalo y copia el enlace. Ábrelo en una ventana incógnita; envía una respuesta. Regresa y pulsa Resultados. Cierra la encuesta y verifica que el enlace ya no acepte respuestas.
4. En Evidencias selecciona sede y categoría, sube un PDF o JPG de prueba, actualiza, descarga y elimina. En una ventana sin sesión no debe poder accederse al bucket privado.
5. Prueba un usuario autenticado que no esté en planner_admins: no debe poder consultar ni modificar encuestas ni evidencias.

## Alcance
- Los indicadores se derivan del plan en memoria (no de registros reales de asistencia); se actualizan al editar datos o cargar respaldo.
- La autenticación original y el respaldo manual siguen vigentes. La vista local del planeador permanece pública.
- Encuestas: hasta 12 preguntas obligatorias de selección única, 2–10 opciones cada una. Publicar/cerrar, enlace independiente y resultados agregados. No hay edición de preguntas después de crear la encuesta, control de respuestas duplicadas ni CAPTCHA; úsala inicialmente en eventos controlados, no para votaciones vinculantes. No pidas datos personales en las preguntas ni en las opciones. El servidor valida las opciones y solo acepta respuestas cuando está publicada. No se permite leer respuestas al público.
- Evidencias: bucket pt-evidencias privado; JPG, PNG, WEBP y PDF, 10 MB por archivo, carpetas de sede/categoría, descarga y eliminación. Lista de hasta 100 archivos recientes por carpeta. Vigila los límites del plan gratuito. No hay recuperación automática tras borrar un archivo.
- Las encuestas creadas en la plataforma y las evidencias se guardan directamente en Supabase; el análisis de Excel sigue siendo temporal y local.
- No se ha ejecutado la migración en el proyecto real ni probado con credenciales reales desde este entorno.
