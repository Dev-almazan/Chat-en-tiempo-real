# Chat en tiempo real

Aplicación de chat en tiempo real construida con Node.js, Express, Handlebars y Socket.IO. Los mensajes se envían a través de una conexión en tiempo real y se muestran a todos los usuarios conectados.

## Requisitos

- Node.js 18.x
- npm

## Instalación y ejecución local

Desde la carpeta raíz del proyecto, instala las dependencias y arranca el servidor:

```bash
npm ci
npm start
```

Cuando aparezca `Servidor iniciado correctamente`, abre [http://localhost:8080](http://localhost:8080) en el navegador.

Para detener el servidor, vuelve a la terminal y presiona `Ctrl+C`.

## Probar el chat como usuario final en dos navegadores

1. Arranca el servidor con `npm start` y deja abierta la terminal.
2. Abre `http://localhost:8080` en un navegador.
3. Abre la misma dirección en un segundo navegador. También puedes usar una ventana privada o de incógnito como segunda sesión.
4. Cuando se solicite, escribe un nombre distinto en cada sesión.
5. Envía un mensaje desde una ventana y confirma que aparece en las dos.
6. Responde desde el segundo navegador y confirma que el primer usuario también recibe el mensaje.
7. Recarga una de las páginas y verifica que se muestran los mensajes enviados durante la ejecución actual del servidor.

Ambas ventanas deben conectarse al mismo servidor. No cierres la terminal mientras haces la prueba.

## Cómo funciona la comunicación en tiempo real

El navegador crea una conexión Socket.IO con el servidor Express. Socket.IO utiliza WebSocket cuando está disponible y puede recurrir a otros transportes compatibles para mantener la conexión.

- Al conectarse, el navegador solicita un nombre y emite `new user connected`.
- El servidor responde a esa sesión con `message history` y notifica a los demás usuarios mediante `show notification new user`.
- Al enviar el formulario, el navegador emite `chat message`; el servidor comparte el mensaje con todos mediante `broadcast new message`.

El historial se conserva únicamente en memoria mientras el proceso del servidor está activo. Al reiniciar el servidor, se pierde.

## Vista en línea

También puedes probar la versión publicada: [https://chat-en-tiempo-real-924929611301.northamerica-northeast1.run.app/]. Ábrela en dos navegadores o sesiones diferentes para probar la interacción entre usuarios.
