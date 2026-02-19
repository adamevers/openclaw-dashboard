const https = require('https');
const http = require('http');
const fs = require('fs');
const httpProxy = require('http-proxy');

// Create a proxy server
const proxy = httpProxy.createProxyServer({});

// SSL certificates
const options = {
  key: fs.readFileSync('/etc/ssl/private/pi-4-server.tail618404.ts.net.key'),
  cert: fs.readFileSync('/etc/ssl/certs/pi-4-server.tail618404.ts.net.crt')
};

// Create HTTPS server that proxies to the Next.js app
const server = https.createServer(options, (req, res) => {
  // Add security headers
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  
  // Proxy to the Next.js app running on port 3000
  proxy.web(req, res, {
    target: 'http://localhost:3000',
    changeOrigin: true
  });
});

server.listen(443, '0.0.0.0', () => {
  console.log('HTTPS server running on port 443');
  console.log('Proxying to Next.js app on port 3000');
});

// Handle proxy errors
proxy.on('error', (err, req, res) => {
  console.error('Proxy error:', err);
  res.writeHead(500, { 'Content-Type': 'text/plain' });
  res.end('Proxy error');
});

// Redirect HTTP to HTTPS
const redirectServer = http.createServer((req, res) => {
  res.writeHead(301, { 
    'Location': `https://${req.headers.host}${req.url}`,
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains'
  });
  res.end();
});

redirectServer.listen(80, '0.0.0.0', () => {
  console.log('HTTP redirect server running on port 80');
});