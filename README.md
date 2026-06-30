# Panel profesional de imágenes — listo para Vercel

Este proyecto administra pares de imágenes. Cada registro contiene exactamente:

```json
{
  "imagen1": { "url": "...", "publicId": "..." },
  "imagen2": { "url": "...", "publicId": "..." }
}
```

## Despliegue automático

El proyecto ya incluye:

- `package.json` con todas las librerías necesarias.
- `package-lock.json` para una instalación reproducible.
- `vercel.json` con el comando automático de instalación y compilación.
- `scripts/build.js` para preparar la interfaz.
- Carpeta `api/` detectada automáticamente como Vercel Functions.
- Node.js `22.x` fijado para evitar actualizaciones inesperadas de versión principal.

Al desplegarlo, Vercel ejecuta automáticamente:

```text
npm ci --omit=dev --no-audit --no-fund
npm run build
```

No debes escribir esos comandos manualmente ni configurar Build Settings.

## Credenciales integradas

Cloudinary ya está configurado dentro de `api/imagenes.js`, por lo que no debes crear variables de Cloudinary en Vercel.

La conexión de MongoDB ya está integrada en `lib/db.js`. No necesitas agregar variables de entorno para desplegar este paquete en Vercel.

Cuando esa conexión esté colocada, solo subes el proyecto a Vercel. Vercel instalará las librerías y compilará el panel automáticamente.

## Funciones

- Crear un registro con dos imágenes obligatorias.
- Listar todos los pares desde `GET /api/imagenes`.
- Reemplazar solamente la imagen 1, solamente la imagen 2 o ambas.
- Conservar la imagen que no se reemplace.
- Eliminar el registro de la interfaz y MongoDB.
- Eliminar también sus dos archivos de Cloudinary.
- Subida directa firmada: el API Secret permanece únicamente en el servidor.

## API

```text
GET    /api/imagenes
POST   /api/imagenes
POST   /api/imagenes?action=firma
PUT    /api/imagenes?id=ID_DEL_REGISTRO
DELETE /api/imagenes?id=ID_DEL_REGISTRO
```

## Desarrollo local opcional

```bash
npm install
npm run dev
```
