export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/health") {
      return Response.json({ ok: true, app: "Consumer Intelligence AI", version: "0.1.0" });
    }
    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Consumer Intelligence AI</title>
<style>
:root{color-scheme:dark;--bg:#0b1220;--panel:#121d30;--line:#24334c;--muted:#91a3bb;--green:#a3e635;--blue:#60a5fa}
*{box-sizing:border-box}body{margin:0;background:radial-gradient(circle at 80% 0%,#1b3150 0,transparent 35%),var(--bg);color:#edf4ff;font:15px Inter,system-ui,sans-serif}
.wrap{max-width:1180px;margin:auto;padding:32px 24px}.top{display:flex;justify-content:space-between;align-items:center;gap:16px;margin-bottom:34px}.brand{font-size:20px;font-weight:750;letter-spacing:-.5px}.tag{font-size:12px;color:var(--green);border:1px solid #466329;border-radius:30px;padding:6px 10px}
h1{font-size:clamp(30px,5vw,48px);letter-spacing:-1.8px;margin:8px 0}.sub{color:var(--muted);max-width:650px;line-height:1.6}.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin:28px 0}.card{background:linear-gradient(145deg,#16243a,#101a2b);border:1px solid var(--line);border-radius:16px;padding:20px}.label{font-size:12px;color:var(--muted);text-transform:uppercase;letter-spacing:1px}.value{font-size:30px;font-weight:750;margin:12px 0 4px}.delta{font-size:12px;color:var(--green)}.layout{display:grid;grid-template-columns:1.3fr .7fr;gap:16px}.section{background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:22px}.section h2{font-size:17px;margin:0 0 18px}.bars{height:190px;display:flex;align-items:end;gap:12px;border-bottom:1px solid var(--line);padding:0 4px}.bar{flex:1;background:linear-gradient(0deg,#4b8bcb,#a3e635);border-radius:7px 7px 0 0;min-width:12px}.months{display:flex;justify-content:space-between;color:var(--muted);font-size:11px;margin-top:9px}.row{display:flex;justify-content:space-between;padding:13px 0;border-bottom:1px solid var(--line);color:#dbe7f7}.row:last-child{border:0}.pill{font-size:11px;color:var(--green);background:#25351b;padding:5px 8px;border-radius:20px}.form{display:flex;gap:8px;margin-top:18px}.form input{min-width:0;flex:1;background:#0b1424;border:1px solid var(--line);border-radius:9px;padding:12px;color:white}.form button{background:var(--green);border:0;border-radius:9px;padding:0 16px;font-weight:700;color:#17220a;cursor:pointer}.note{color:var(--muted);font-size:12px;line-height:1.6;margin-top:14px}footer{color:#71839c;font-size:12px;margin-top:28px}
@media(max-width:850px){.grid{grid-template-columns:repeat(2,1fr)}.layout{grid-template-columns:1fr}}@media(max-width:480px){.wrap{padding:22px 15px}.grid{gap:9px}.card{padding:15px}.value{font-size:24px}.top{align-items:flex-start}}
</style>
</head>
<body><main class="wrap">
<header class="top"><div class="brand">◈ CONSUMER INTELLIGENCE AI</div><span class="tag">PROTOTYPE v0.1</span></header>
<p class="label">Thailand · Consumer demand intelligence</p>
<h1>Understand demand.<br>Predict what’s next.</h1>
<p class="sub">A decision-support workspace for consumer brands. Explore demand signals, monitor category momentum and turn market inputs into clearer planning decisions.</p>
<section class="grid">
<div class="card"><div class="label">Market demand index</div><div class="value">124.8</div><div class="delta">↑ 8.4% vs. previous period</div></div>
<div class="card"><div class="label">Category momentum</div><div class="value">+12.6%</div><div class="delta">↑ Positive trend</div></div>
<div class="card"><div class="label">Forecast horizon</div><div class="value">90 days</div><div class="delta">Prototype forecast window</div></div>
<div class="card"><div class="label">Data coverage</div><div class="value">Demo</div><div class="delta">Sample data only</div></div>
</section>
<section class="layout">
<div class="section"><h2>Demand signal overview</h2><div class="bars"><div class="bar" style="height:42%"></div><div class="bar" style="height:51%"></div><div class="bar" style="height:47%"></div><div class="bar" style="height:63%"></div><div class="bar" style="height:58%"></div><div class="bar" style="height:72%"></div><div class="bar" style="height:83%"></div><div class="bar" style="height:77%"></div><div class="bar" style="height:91%"></div><div class="bar" style="height:100%"></div></div><div class="months"><span>W1</span><span>W2</span><span>W3</span><span>W4</span><span>W5</span><span>W6</span><span>W7</span><span>W8</span><span>W9</span><span>W10</span></div><p class="note">Illustrative sample series. Connect verified sales, search and marketplace data before using this view for business decisions.</p></div>
<div class="section"><h2>Category watchlist</h2><div class="row"><span>Bodycare</span><span class="pill">Rising</span></div><div class="row"><span>Skincare</span><span class="pill">Rising</span></div><div class="row"><span>Pet care</span><span class="pill">Stable</span></div><div class="row"><span>Functional beauty</span><span class="pill">Emerging</span></div><h2 style="margin-top:22px">Add a market signal</h2><form class="form" id="signal"><input id="signalText" placeholder="e.g. sunscreen demand" required><button type="submit">Add</button></form><p class="note" id="feedback">Signals entered here are local demo interactions and are not saved yet.</p></div>
</section>
<footer>Consumer Intelligence AI · Built as an early prototype · Demo metrics are illustrative, not live market data.</footer>
</main><script>
document.getElementById('signal').addEventListener('submit',function(e){e.preventDefault();const v=document.getElementById('signalText').value.trim();if(v){document.getElementById('feedback').textContent='Signal noted in this session: '+v+'. Data persistence and analysis will be added in the next iteration.';document.getElementById('signalText').value='';}});
</script></body></html>`;
    return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
  }
};
