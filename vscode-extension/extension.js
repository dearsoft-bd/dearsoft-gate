'use strict';

const vscode = require('vscode');
const fs = require('fs');
const path = require('path');
const os = require('os');
const http = require('http');
const { execFile } = require('child_process');

const DEFAULT_CFG = {
  port: 8088,
  upstream_base_url: 'https://api.dearsoft.bd',
  upstream_api_key: 'sk-ryzen-local',
  default_model: 'dearsoft-ai',
  fallback_enabled: true,
  fallback_base_url: 'http://127.0.0.1:8082',
  fallback_api_key: 'sk-ryzen-local',
  fallback_model: 'qwen3-4b-instruct',
  manage_gemini: true,
  manage_codex: true,
  manage_claude: true,
  auto_heal: true
};

function getConfigPath() {
  return path.join(os.homedir(), '.config', 'dearsoft-gate', 'config.json');
}

function loadConfig() {
  try {
    const p = getConfigPath();
    if (fs.existsSync(p)) {
      return Object.assign({}, DEFAULT_CFG, JSON.parse(fs.readFileSync(p, 'utf8')));
    }
  } catch (_) {}
  return Object.assign({}, DEFAULT_CFG);
}

function saveConfig(cfg) {
  const p = getConfigPath();
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(cfg, null, 2) + '\n', { mode: 0o600 });
}

function getPythonPath(context) {
  const bundled = path.join(context.extensionPath, 'python');
  if (fs.existsSync(path.join(bundled, 'dearsoft_gate', 'cli.py'))) return bundled;
  const localShare = path.join(os.homedir(), '.local', 'share', 'dearsoft-gate');
  if (fs.existsSync(path.join(localShare, 'dearsoft_gate', 'cli.py'))) return localShare;
  return '/usr/lib/dearsoft-gate';
}

function runGateCli(context, args) {
  return new Promise((resolve) => {
    const py = process.platform === 'win32' ? 'python' : 'python3';
    const env = Object.assign({}, process.env, { PYTHONPATH: getPythonPath(context) });
    execFile(py, ['-m', 'dearsoft_gate.cli', ...args], { env, timeout: 120000 }, (err, stdout, stderr) => {
      resolve({ ok: !err, stdout: (stdout || '').trim(), stderr: (stderr || '').trim() });
    });
  });
}

function fetchHealth(port) {
  return new Promise((resolve) => {
    const req = http.get(`http://127.0.0.1:${port}/health`, { timeout: 2500 }, (res) => {
      let data = '';
      res.on('data', (c) => { data += c; });
      res.on('end', () => {
        try { resolve(JSON.parse(data)); } catch (_) { resolve(null); }
      });
    });
    req.on('error', () => resolve(null));
    req.on('timeout', () => { req.destroy(); resolve(null); });
  });
}

class GatePanelProvider {
  constructor(context, onStatus) {
    this._context = context;
    this._onStatus = onStatus;
    this._view = null;
  }

  resolveWebviewView(webviewView) {
    this._view = webviewView;
    webviewView.webview.options = { enableScripts: true };
    webviewView.webview.html = this._html();
    webviewView.webview.onDidReceiveMessage(async (msg) => {
      if (!msg || !msg.type) return;
      if (msg.type === 'load') {
        await this.refresh();
      } else if (msg.type === 'saveFix') {
        const cfg = Object.assign(loadConfig(), msg.payload || {});
        saveConfig(cfg);
        this._post({ type: 'confirm', ok: true, text: 'Applying config, syncing Gemini+Codex+Claude & testing...' });
        const res = await runGateCli(this._context, ['fix']);
        this._post({ type: 'confirm', ok: res.ok, text: [res.stdout, res.stderr].filter(Boolean).join('\n') });
        await this.refresh();
      } else if (msg.type === 'testKind') {
        this._post({ type: 'confirm', ok: true, text: `Testing ${msg.kind}...` });
        const res = await runGateCli(this._context, ['test', msg.kind || 'all']);
        this._post({ type: 'confirm', ok: res.ok, text: [res.stdout, res.stderr].filter(Boolean).join('\n') });
        await this.refresh();
      } else if (msg.type === 'openApp') {
        await runGateCli(this._context, ['app']);
      }
    });
    this.refresh();
  }

  _post(d) { if (this._view) this._view.webview.postMessage(d); }

  async refresh() {
    const cfg = loadConfig();
    const health = await fetchHealth(cfg.port);
    this._post({ type: 'state', config: cfg, health });
    if (this._onStatus) this._onStatus(cfg, health);
  }

  _html() {
    return `<!doctype html><html><head><meta charset="utf-8"><style>
body{font-family:var(--vscode-font-family);color:var(--vscode-foreground);padding:10px;margin:0;font-size:12px}
.badge{padding:8px 10px;border-radius:6px;font-weight:700;margin-bottom:6px;color:#fff}
.ok{background:#1a7f37}.warn{background:#9a6700}.err{background:#cf222e}
.meta{color:var(--vscode-descriptionForeground);font-size:11px;margin-bottom:8px}
.sec{border:1px solid var(--vscode-panel-border);border-radius:6px;padding:8px;margin-bottom:8px}
.sec h4{margin:0 0 6px;font-size:12px}
label{display:block;margin:5px 0 2px;font-size:11px;color:var(--vscode-descriptionForeground)}
input[type=text]{width:100%;box-sizing:border-box;padding:5px 7px;background:var(--vscode-input-background);color:var(--vscode-input-foreground);border:1px solid var(--vscode-input-border);border-radius:4px}
.btns{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
button{padding:6px 10px;border:none;border-radius:4px;cursor:pointer;font-weight:600;background:var(--vscode-button-secondaryBackground);color:var(--vscode-button-secondaryForeground)}
button.pri{background:var(--vscode-button-background);color:var(--vscode-button-foreground)}
button.fix{background:#1f6feb;color:#fff}
pre{background:var(--vscode-textBlockQuote-background);padding:8px;border-radius:4px;white-space:pre-wrap;word-break:break-word;margin:4px 0 0;font-size:11px}
</style></head><body>
<div id="badge" class="badge warn">Checking...</div>
<div id="meta" class="meta"></div>
<div class="sec"><h4>Primary API (Manual Edit)</h4>
<label>URL</label><input id="u_url" type="text">
<label>Key</label><input id="u_key" type="text">
<label>Model</label><input id="u_mod" type="text"></div>
<div class="sec"><h4>Auto-Fallback API</h4>
<label style="color:var(--vscode-foreground)"><input id="fb_en" type="checkbox"> Enable Auto-Fallback</label>
<label>Fallback URL</label><input id="fb_url" type="text">
<label>Fallback Key</label><input id="fb_key" type="text">
<label>Fallback Model</label><input id="fb_mod" type="text"></div>
<div class="btns">
<button class="pri" onclick="saveFix()">Save &amp; Connect</button>
<button class="fix" onclick="saveFix()">Fix All</button>
<button onclick="testK('all')">Test All</button>
<button onclick="vscode.postMessage({type:'openApp'})">Open App UI</button>
</div>
<div class="btns">
<button onclick="testK('gemini')">Test Gemini</button>
<button onclick="testK('codex')">Test Codex</button>
<button onclick="testK('claude')">Test Claude</button>
</div>
<div class="sec"><h4>Run Confirmation</h4><pre id="out">Click "Fix All" or "Test All" to confirm.</pre></div>
<script>
const vscode = acquireVsCodeApi();
function saveFix(){
  vscode.postMessage({type:'saveFix', payload:{
    upstream_base_url:document.getElementById('u_url').value.trim(),
    upstream_api_key:document.getElementById('u_key').value.trim(),
    default_model:document.getElementById('u_mod').value.trim(),
    fallback_enabled:document.getElementById('fb_en').checked,
    fallback_base_url:document.getElementById('fb_url').value.trim(),
    fallback_api_key:document.getElementById('fb_key').value.trim(),
    fallback_model:document.getElementById('fb_mod').value.trim()
  }});
}
function testK(kind){ vscode.postMessage({type:'testKind', kind}); }
window.addEventListener('message',(ev)=>{
  const m = ev.data;
  if(m.type==='state'){
    const c=m.config, h=m.health;
    document.getElementById('u_url').value=c.upstream_base_url||'';
    document.getElementById('u_key').value=c.upstream_api_key||'';
    document.getElementById('u_mod').value=c.default_model||'';
    document.getElementById('fb_en').checked=!!c.fallback_enabled;
    document.getElementById('fb_url').value=c.fallback_base_url||'';
    document.getElementById('fb_key').value=c.fallback_api_key||'';
    document.getElementById('fb_mod').value=c.fallback_model||'';
    const b=document.getElementById('badge'), mt=document.getElementById('meta');
    if(!h){b.className='badge err';b.textContent='DISCONNECTED (click Fix All)';mt.textContent='Gate 127.0.0.1:'+c.port+' offline';}
    else if(h.active_target==='fallback'){b.className='badge warn';b.textContent='FALLBACK: '+h.fallback_upstream;mt.textContent='Failovers: '+(h.failover_count||0);}
    else{b.className='badge ok';b.textContent='CONNECTED: '+h.upstream;mt.textContent='Model: '+h.default_model+' | Reqs: '+(h.total_requests||0);}
  } else if(m.type==='confirm'){
    const o=document.getElementById('out'); o.textContent=m.text;
    o.style.color=m.ok?'var(--vscode-testing-iconPassed,#3fb950)':'var(--vscode-testing-iconFailed,#f85149)';
  }
});
vscode.postMessage({type:'load'});
setInterval(()=>vscode.postMessage({type:'load'}), 5000);
</script></body></html>`;
  }
}

function activate(context) {
  const statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  statusBar.command = 'dearsoftGate.openPanel';
  statusBar.text = '$(plug) DearSoft-Gate: ...';
  statusBar.show();
  context.subscriptions.push(statusBar);

  function onStatus(cfg, h) {
    if (!h) statusBar.text = '$(error) DearSoft-Gate: Offline';
    else if (h.active_target === 'fallback') statusBar.text = `$(warning) Gate: Fallback (${h.fallback_model})`;
    else statusBar.text = `$(pass) Gate: ${h.default_model}`;
  }

  const provider = new GatePanelProvider(context, onStatus);
  context.subscriptions.push(vscode.window.registerWebviewViewProvider('dearsoftGate.panel', provider));
  context.subscriptions.push(
    vscode.commands.registerCommand('dearsoftGate.openPanel', async () => {
      await vscode.commands.executeCommand('workbench.view.extension.dearsoft-gate');
      provider.refresh();
    }),
    vscode.commands.registerCommand('dearsoftGate.fixAll', async () => {
      const r = await runGateCli(context, ['fix']);
      provider.refresh();
      if (r.ok) vscode.window.showInformationMessage('DearSoft-Gate: Gemini, Codex & Claude fixed & verified!');
      else vscode.window.showErrorMessage(r.stderr || r.stdout);
    }),
    vscode.commands.registerCommand('dearsoftGate.testAll', async () => {
      const r = await runGateCli(context, ['test', 'all']);
      provider.refresh();
      if (r.ok) vscode.window.showInformationMessage(r.stdout);
      else vscode.window.showErrorMessage(r.stdout || r.stderr);
    }),
    vscode.commands.registerCommand('dearsoftGate.openApp', () => runGateCli(context, ['app']))
  );
  const timer = setInterval(async () => onStatus(loadConfig(), await fetchHealth(loadConfig().port)), 6000);
  context.subscriptions.push({ dispose: () => clearInterval(timer) });
  fetchHealth(loadConfig().port).then((h) => onStatus(loadConfig(), h));
}

function deactivate() {}
module.exports = { activate, deactivate };
