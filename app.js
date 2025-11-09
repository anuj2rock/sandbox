// Minimal dynamic loader + swagger bootstrap
window.currentSpec = 'v6';
window.currentPath = '/v6/satsource/report/report-generation';
window.serverBase = '';
window.specObj = null;
let ui = null;
let operations = [];

function specUrl() {
  return window.currentSpec === 'v6' ? './specs/v6.json' : './specs/v5.json';
}

function loadSpec() {
  const chosen = document.querySelector('input[name="specver"]:checked').value;
  window.currentSpec = chosen;
  fetch(specUrl())
    .then(r => r.json())
    .then(spec => {
      window.specObj = spec;
      // Prefer the first server URL from the spec (so v5 gets /farm-level/v5, v6 gets /v6)
      const servers = Array.isArray(spec.servers) ? spec.servers : [];
      window.serverBase = (servers[0] && servers[0].url) ? servers[0].url : '';
      // Update env badge heuristically
      const envBadge = document.getElementById('envBadge');
      envBadge.textContent = (window.serverBase.includes('beta.') || window.serverBase.includes('staging')) ? 'beta' : 'prod';

      buildOps(spec);
      mountSwagger(spec);
      updateCurl();
    });
}

function buildOps(spec) {
  operations = [];
  const paths = spec.paths || {};
  Object.entries(paths).forEach(([path, methods]) => {
    Object.entries(methods).forEach(([method, op]) => {
      operations.push({ method, path, op });
    });
  });
  renderOpsList();
  // pick first op
  if (operations.length) {
    selectOp(operations[0]);
  }
}

function renderOpsList(filter = '') {
  const list = document.getElementById('opsList');
  list.innerHTML = '';
  operations
    .filter(o => (o.path + ' ' + o.method + ' ' + (o.op.summary || '')).toLowerCase().includes(filter.toLowerCase()))
    .forEach((o, i) => {
      const li = document.createElement('li');
      li.textContent = (o.method.toUpperCase() + ' ' + o.path);
      li.onclick = () => selectOp(o, li);
      if (i === 0) li.classList.add('active');
      list.appendChild(li);
    });
}

function selectOp(op, liEl) {
  window.currentPath = op.path;
  document.getElementById('methodPill').textContent = op.method.toUpperCase();
  document.getElementById('pathText').textContent = op.path;

  // highlight selection
  [...document.querySelectorAll('#opsList li')].forEach(li => li.classList.remove('active'));
  if (liEl) liEl.classList.add('active');

  updateCurl();

  // Scroll to Swagger block
  document.getElementById('swagger-ui').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function updateAuth() {
  updateCurl();
}

function updateCurl() {
  const apiKey = document.getElementById('apiKeyInput').value || 'YOUR_API_KEY';
  const jwt = document.getElementById('jwtInput').value;
  const method = document.getElementById('methodPill').textContent;

  const base = (window.serverBase || '').replace(/\/$/, '');
  const path = String(window.currentPath || '');
  let curl = `curl -X ${method} \\\n  -H "api-key: ${apiKey}"`;
  if (jwt) curl += ` \\\n  -H "Authorization: Bearer ${jwt}"`;
  curl += ` \\\n  "${base}${path}"`;
  document.getElementById('curlText').textContent = curl;
  document.getElementById('curlModal').textContent = curl;
}

function copyText(txt) {
  navigator.clipboard.writeText(txt);
}

function copyCurl() {
  const text = document.getElementById('curlText').textContent;
  copyText(text);
}

function openFullscreen() {
  document.getElementById('fullscreenModal').classList.remove('hidden');
}
function closeFullscreen() {
  document.getElementById('fullscreenModal').classList.add('hidden');
}

function filterOps() {
  const q = document.getElementById('filterInput').value;
  renderOpsList(q);
}

// Swagger UI with global header injection
function mountSwagger(spec) {
  if (ui) { document.getElementById('swagger-ui').innerHTML = ''; }
  ui = SwaggerUIBundle({
    spec,
    dom_id: '#swagger-ui',
    deepLinking: true,
    presets: [SwaggerUIBundle.presets.apis],
    requestInterceptor: (req) => {
      const apiKey = document.getElementById('apiKeyInput').value;
      const jwt = document.getElementById('jwtInput').value;
      if (apiKey) req.headers['api-key'] = apiKey;
      if (jwt) req.headers['Authorization'] = `Bearer ${jwt}`;
      return req;
    }
  });
}

window.loadSpec = loadSpec;
window.filterOps = filterOps;
window.copyText = copyText;
window.copyCurl = copyCurl;
window.openFullscreen = openFullscreen;
window.closeFullscreen = closeFullscreen;
window.updateAuth = updateAuth;

// init
loadSpec();
