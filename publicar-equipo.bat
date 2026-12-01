@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Publicar panel del equipo en Vercel
where npx >/dev/null 2>&1 || (echo  Falta Node.js: instalalo desde https://nodejs.org y vuelve a abrir este archivo. & pause & exit /b 1)
echo.
echo  Publicando el panel del equipo en Vercel...
echo  Si es la primera vez: te pide iniciar sesion en el navegador y crear el proyecto (ponle jijas-equipo).
echo.
call npx --yes vercel@latest --prod
echo.
echo  Listo. La direccion de la pagina sale arriba (termina en .vercel.app).
pause
