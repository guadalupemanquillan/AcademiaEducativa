const express = require('express');
const path = require('path');
const fs = require('fs');
const https = require('https');
const http = require('http');
const connectDB = require('./server.js');

const app = express();

// ----- Configuración de puertos -----
const HTTPS_PORT = 443;
const HTTP_PORT = 8080;

// ----- Certificados SSL (Let's Encrypt) -----
// const options = {
//   key: fs.readFileSync('/etc/letsencrypt/live/academia.trami.es/privkey.pem'),
//   cert: fs.readFileSync('/etc/letsencrypt/live/academia.trami.es/fullchain.pem')
// };

// ----- Middleware CORS -----
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', 'http://localhost:4200');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  res.header('Access-Control-Allow-Credentials', true);

  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
  } else {
    next();
  }
});

app.use(express.json());

// ----- Rutas de la API -----
const mainRouter = require('./routes/index.routes.js');
app.use('/api/', mainRouter);

// ----- Servir frontend Angular/React -----
// app.use(express.static(process.env.PUBLIC_HTML, { maxAge: 86400000 }));

// ----- Catch-all para SPA -----
// app.get('*', (req, res) => {
//   res.sendFile(path.join(process.env.PUBLIC_HTML, 'index.html'));
// });

// ----- Conectar DB y levantar servidor HTTPS -----
async function startServer() {
  await connectDB();

  // Servidor HTTP para desarrollo (sin SSL)
  http.createServer(app).listen(HTTP_PORT, '0.0.0.0', () => {
    console.log(`🚀 Servidor HTTP escuchando en puerto ${HTTP_PORT} (desarrollo)`);
  });

  // Servidor HTTPS para producción (descomenta cuando tengas certificados)
  // https.createServer(
  //   options,
  //   app).listen(HTTPS_PORT, '0.0.0.0', () => {
  //   console.log(`🚀 Servidor HTTPS escuchando en puerto ${HTTPS_PORT}`);
  // });

  // Servidor HTTP que redirige a HTTPS
  // http.createServer((req, res) => {
  //   res.writeHead(301, { "Location": `https://${req.headers.host}${req.url}` });
  //   res.end();
  // }).listen(HTTP_PORT, () => {
  //   console.log(`⚡ Servidor HTTP escuchando en puerto ${HTTP_PORT} y redirigiendo a HTTPS`);
  // });
}

startServer();
