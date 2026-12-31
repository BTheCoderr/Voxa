/**
 * A backend and file server on this computer for the browser tests of the web export. No account, AI
 * or network is used. `answer` makes the coach's reply and `rows` the saved data.
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const user = {
  id: 'u1', aud: 'authenticated', role: 'authenticated', email: 'learner@example.com', is_anonymous: false,
  app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z',
};
// A made-up session for the stand-in backend. It opens nothing.
const encode = (part) => Buffer.from(JSON.stringify(part)).toString('base64url');
export const session = {
  access_token: [encode({ alg: 'HS256' }), encode({ sub: 'u1', exp: 4e9 }), 'x'].join('.'), refresh_token: 'r', token_type: 'bearer',
  expires_in: 1e9, expires_at: 4e9, user,
};

export async function startStandIn({ dist, port, answer, rows = () => [] }) {
  const base = `http://localhost:${port}`;
  const coach = { down: false, delay: 0, requests: [] };

  const reply = (body) => {
    coach.requests.push(body);
    return answer(body);
  };

  function api(url, method, body, headers) {
    if (url.pathname.includes('ai-chat-coach')) {
      if (coach.down) return [503, { error: 'down', code: 'provider_error' }];
      return method === 'GET' ? [200, { freePractice: { kind: 'once' } }] : [200, reply(JSON.parse(body))];
    }
    if (url.pathname.includes('/functions/v1/')) return [200, { configured: false }];
    if (url.pathname.includes('/auth/v1/user')) return [200, user];
    if (url.pathname.includes('/auth/v1/')) return [200, {}];
    const one = (headers.accept ?? '').includes('pgrst.object');
    const found = method === 'GET' ? rows(url.pathname.split('/').at(-1), url.searchParams) : [];
    return [200, one ? (method === 'POST' ? { id: 'c1' } : (found[0] ?? null)) : found];
  }

  function findFile(pathname) {
    const clean = decodeURIComponent(pathname).replace(/^\/+|\/+$/g, '');
    const exact = [clean, `${clean}.html`, path.join(clean, 'index.html')].find(
      (file) => file && fs.existsSync(path.join(dist, file)) && fs.statSync(path.join(dist, file)).isFile(),
    );
    if (exact || !clean) return exact ?? 'index.html';
    const folder = path.join(dist, path.dirname(clean));
    const dynamic = fs.existsSync(folder) && fs.readdirSync(folder).find((name) => /^\[.*\]\.html$/.test(name));
    return dynamic ? path.join(path.dirname(clean), dynamic) : '+not-found.html';
  }

  const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.ttf': 'font/ttf' };
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, base);
    if (/^\/(auth|rest|functions)\/v1\//.test(url.pathname)) {
      let body = '';
      for await (const chunk of req) body += chunk;
      if (coach.delay && url.pathname.includes('ai-chat-coach')) await new Promise((done) => setTimeout(done, coach.delay));
      const [status, json] = api(url, req.method, body, req.headers);
      res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(json));
      return;
    }
    const file = findFile(url.pathname);
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
    fs.createReadStream(path.join(dist, file)).pipe(res);
  });
  await new Promise((resolve) => server.listen(port, resolve));
    return { base, coach, server };
}
