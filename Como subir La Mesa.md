# Cómo subir La Mesa

## 1. Sube los archivos

En la página principal del repositorio: **Add file → Upload files**. Arrastra todo lo que hay dentro de la carpeta `cambios La Mesa` y pulsa **Commit changes**. Solo se reemplaza lo que cambia.

## 2. Cambia el nombre del repositorio

**Settings → General → Repository name**: escribe `la-mesa` y pulsa **Rename**.

En un par de minutos el juego estará en <https://yoyanrv.github.io/la-mesa/>. **El enlace antiguo, `/tunte/`, deja de funcionar**: avisa a quien lo tenga guardado.

En **About** (la rueda dentada de la página principal), cambia también el enlace de la web.

## Si prefieres otro nombre

1. Cambia `COLECCION` en `src/coleccion.ts` y el título en `index.html`.
2. Ejecuta `npm run build`.
3. Cambia el nombre en el README.
4. Sube los cambios y usa ese nombre en el paso 2.
