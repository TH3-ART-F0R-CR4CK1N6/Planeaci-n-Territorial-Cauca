# Conectar la administración a Supabase
El planeador funciona como sitio estático. No necesita un servidor Node ni un plan de pago para empezar; revisa los límites del plan Free en https://supabase.com/pricing.

## 1. Crear proyecto y esquema
1. Crea un proyecto en https://supabase.com/dashboard.
2. Abre SQL Editor y ejecuta el archivo `supabase/schema.sql` completo.
3. En Authentication, habilita el proveedor Email. Desactiva el registro público si solo los administradores deben tener cuenta.
4. En Authentication > Users crea e invita o confirma manualmente la cuenta del administrador. Copia su UUID.
5. En SQL Editor ejecuta (sustituyendo el UUID):
   ```sql
   insert into public.planner_admins (user_id)
   values ('UUID-DEL-USUARIO') on conflict do nothing;
   ```

## 2. Configurar el frontend
Abre `assets/supabase-config.js` y completa los dos valores con la URL HTTPS del proyecto y su clave pública **publishable** (o **anon** heredada). Nunca uses claves secret, service_role, contraseñas ni tokens privados en GitHub. Los valores públicos pueden estar en el cliente porque el acceso se restringe por RLS. Despliega la carpeta completa, incluyendo assets.

## 3. Comprobar
- Sin configuración: el panel avisa que la conexión está pendiente; no se simula una autenticación.
- Inicia sesión en Administración. Solo una cuenta incluida en planner_admins tiene acceso.
- Prueba Guardar en la nube y Cargar respaldo con datos de prueba.
- Comprueba que una cuenta que no esté en planner_admins no pueda leer ni modificar planner_state y que el rol anon tampoco pueda hacerlo.
- El respaldo contiene el estado de las tres sedes. Un nuevo guardado sustituye el anterior; no hay sincronización automática, resolución de conflictos ni historial. No compartas la cuenta de administrador.
- Al cargar un respaldo, se trabaja con una copia en memoria. Al salir se restaura la vista local anterior. La sesión no persiste después de recargar la página.
- El planeador original sigue disponible como herramienta local y sus datos iniciales incluidos en el HTML son públicos. Este panel no convierte el sitio completo en privado. No incluyas información personal o reservada en el código del repositorio. Si se necesita acceso privado a todo el planeador, habrá que migrar los datos iniciales a la base de datos y restringir la vista.

## 4. Encuestas
Selecciona un archivo XLSX, XLS o CSV de hasta 10 MB y 20.000 filas de respuestas, con encabezados en la primera fila y hasta 250 columnas. Escoge hoja, pregunta y visualización. Los resultados se procesan en el navegador; no se suben a Supabase ni se conservan al recargar. Las categorías se cuentan según el contenido completo de cada celda (no se separan respuestas múltiples ni se interpreta texto libre). El CSV exporta las frecuencias completas. Evita analizar o compartir columnas con datos identificables. El analizador requiere cargar SheetJS desde su CDN; la autenticación usa el CDN de Supabase.
