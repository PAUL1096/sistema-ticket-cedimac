# CEDIMAC - Sistema de Registro de Solicitudes de Soporte Tecnico

Sistema web para registrar, dar seguimiento y generar reportes de las solicitudes de soporte tecnico que el equipo CEDIMAC atiende de las 13 direcciones zonales.

## Requisitos

- [Node.js](https://nodejs.org/) version 18 o superior

## Instalacion

1. Descargar o clonar este repositorio:
   ```
   git clone https://github.com/TU_USUARIO/sistema-ticket-cedimac.git
   cd sistema-ticket-cedimac
   ```

2. Instalar dependencias:
   ```
   npm install
   ```

3. Compilar el frontend:
   ```
   npm run build
   ```

4. Iniciar el servidor:
   ```
   npm start
   ```

5. Abrir en el navegador: `http://localhost:3000`

## Acceso desde otras PCs en la red

Una vez iniciado el servidor en la PC principal:

1. Verificar la IP de la PC servidor (ejecutar `ipconfig` en CMD)
2. Desde las otras PCs, abrir el navegador y acceder a: `http://[IP-DEL-SERVIDOR]:3000`
   - Ejemplo: `http://192.168.1.50:3000`
3. Asegurar que el firewall de Windows permita conexiones en el puerto 3000

### Configurar excepcion en el Firewall (PC servidor)

```
netsh advfirewall firewall add rule name="CEDIMAC" dir=in action=allow protocol=TCP localport=3000
```

## Uso

### Modulos

- **Dashboard**: Resumen de solicitudes del mes, metricas por zonal y categoria
- **Nueva Solicitud**: Registrar una nueva consulta/solicitud de soporte
- **Solicitudes**: Lista de todas las solicitudes con filtros y busqueda
- **Catalogos**: Gestionar solicitantes, estaciones y direcciones zonales
- **Reportes**: Generar reportes por fecha, zonal, categoria. Exportar a CSV

### Flujo de trabajo

1. Recibir consulta de una direccion zonal (telefono, WhatsApp, correo, etc.)
2. Registrar la solicitud en el sistema con todos los datos
3. Adjuntar evidencias (capturas de pantalla, correos, etc.)
4. Atender la solicitud y cambiar el estado (pendiente -> en proceso -> resuelto)
5. Generar reportes mensuales como evidencia del trabajo realizado

## Datos

- Base de datos: `data/cedimac.db` (SQLite)
- Evidencias: `data/evidencias/` (archivos adjuntos organizados por ticket)

## Desarrollo

```
npm run dev
```

Esto inicia tanto el servidor backend (puerto 3000) como el frontend de desarrollo Vite (puerto 5173) con hot reload.
