# Versión 4 — Personalización del banner

1. En el proyecto de Supabase existente, ejecuta supabase/upgrade-v4-branding.sql en SQL Editor. Requiere el esquema inicial; es independiente de upgrade-v3.sql y no borra los datos anteriores.
2. Render conserva el comando de construcción y la carpeta dist. No requiere nuevas claves ni variables de entorno.
3. Inicia sesión como administrador y abre Administración > Logos institucionales.
4. Agrega una imagen PNG/JPG/WEBP (máx. 5 MB de entrada) o una URL HTTPS. Los archivos se reescalan y comprimen en el navegador, y se almacenan en la configuración pública de Supabase; no usan el bucket privado de evidencias.
5. Ordena, renombra, sustituye o quita los logos. Pulsa Guardar y publicar. Los cambios del borrador no se publican automáticamente. Recargar descarta el borrador previa confirmación.
6. Abre la página en otra ventana o recarga para comprobar el banner publicado. La lista vacía oculta el banner. Restaurar originales recupera el conjunto inicial como borrador.
7. Prueba sin sesión: se puede consultar únicamente la configuración pública de logos, no editarla. No subas imágenes privadas ni datos personales. El administrador autorizado puede publicar la lista completa; si dos administradores guardan al mismo tiempo, prevalece el último guardado.
8. Hasta 24 logos y aproximadamente 2 MB de configuración total. Las imágenes externas siguen dependiendo de sus respectivos servidores; es preferible subir archivos locales. La interfaz conserva los logos originales si no puede leer la configuración de Supabase.

Diseño: paleta crema #faf8f1, verde bosque #14432a y lima #b7d954, tipografías Fraunces y Outfit, inspiradas en los estilos del repositorio AgroScan. El menú, módulos y lógica existente se conservan.
Pruebas pendientes: ejecución de SQL, inicio de sesión y publicación desde navegador real.
