/**
 * TOD x 1001 "magic link" — SINGLE FILE deploy (zero dependencies, Node 18+)
 * Glitch: paste this into server.js, then add env vars X_CALLER_ID and X_CALLER_SECRET.
 *
 * Routes:
 *   GET  /                  -> the button page (HTML inlined below)
 *   POST /api/magic-link    -> proxies FiberX middleware (secret stays server-side)
 */
const http = require("http");

const CONFIG = {
  port: process.env.PORT || 3000,
  middlewareUrl: process.env.MIDDLEWARE_URL ||
    "https://middleware1001api.fiberx-systems.net/api/v1/partners-1001/generate-magic-link",
  callerId: process.env.X_CALLER_ID || "XFiberx",
  callerSecret: process.env.X_CALLER_SECRET || "",
};

const PAGE = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"/>
<title>Continue to TOD with 1001</title>
<style>
  :root{--gold:#e9c46a;--card:#15151c;--muted:#8a8a99}*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
  body{margin:0;min-height:100vh;background:radial-gradient(1000px 500px at 70% -10%,#1c1c28,#0b0b0f 55%);color:#fff;
    font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;display:flex;align-items:center;justify-content:center;padding:20px}
  .card{width:100%;max-width:430px;background:var(--card);border:1px solid #26262f;border-radius:20px;padding:24px}
  h1{font-size:20px;margin:0 0 2px;text-align:center}h1 b{color:var(--gold)}
  .sub{text-align:center;color:var(--muted);font-size:13px;margin-bottom:18px}
  .pill{display:inline-block;font-size:11px;color:var(--gold);border:1px solid #3a341f;background:#1c1909;padding:3px 9px;border-radius:999px;margin:14px 0 8px}
  label{display:block;font-size:12px;color:var(--muted);margin:4px 2px 6px}
  input{width:100%;padding:13px;border-radius:12px;border:1px solid #2c2c38;background:#0f0f15;color:#fff;font-size:16px}
  input:focus{outline:none;border-color:var(--gold)}
  .btn{display:block;width:100%;text-align:center;text-decoration:none;margin-top:14px;padding:15px;border-radius:12px;font-size:16px;font-weight:700;border:0;cursor:pointer}
  .primary{background:var(--gold);color:#1a1300}.ghost{background:transparent;color:#cfcfe0;border:1px solid #2c2c38}
  .btn:disabled{opacity:.5}.note{font-size:12px;color:var(--muted);line-height:1.55;margin-top:14px}
  ol{padding-left:18px;color:#cfcfe0;font-size:13px;line-height:1.7}.err{color:#ff8585;font-size:13px;min-height:18px;margin-top:10px}
  hr{border:0;border-top:1px solid #20202a;margin:20px 0}.step{display:none}.step.active{display:block}
</style></head><body>
  <div class="card">
    <h1>TOD <span style="color:var(--muted)">x</span> <b>1001</b></h1>
    <div class="sub">One-tap sign-in to TOD using your 1001 account</div>

    <section id="step1" class="step active">
      <span class="pill">Step 1 - Sign in to 1001</span>
      <label for="phone">Mobile number (registered with 1001)</label>
      <input id="phone" type="tel" inputmode="tel" placeholder="+9647810761808" value="+9647810761808"/>
      <button class="btn primary" id="goBtn" onclick="startLogin()">Continue with 1001</button>
      <div class="err" id="err1"></div>
      <div class="note">Opens the 1001 app (or App Store) to sign you in. Finish there, then come back.</div>
    </section>

    <section id="step2" class="step">
      <span class="pill">Step 2 - Enter TOD</span>
      <ol><li>Finish signing in inside the 1001 app.</li><li>Come back here.</li><li>Tap Continue to TOD.</li></ol>
      <a class="btn primary" id="todBtn" href="#" onclick="freshTod(this)">Continue to TOD &rarr;</a>
      <button class="btn ghost" onclick="reopenMagicLink()">Re-open 1001 sign-in</button>
    </section>

    <div class="note" style="text-align:center;margin-top:20px;border-top:1px solid #20202a;padding-top:14px">
      <a href="#" style="color:var(--muted)" onclick="freshTod();location.href=document.getElementById('todBtn').href;return false;">Skip - I'm already signed in to 1001</a>
    </div>
  </div>
<script>
  function rnd(){return crypto.randomUUID().replace(/-/g,"").slice(0,22)}
  function todUrl(){const p=new URLSearchParams({client_id:"1c1e4761-b9d4-4cfa-a4e4-5063e6d501a7",
    p:"B2C_1A_SIGNUP_SIGNIN_ONBOARDING",register:"B2C_1A_SIGNUP_SIGNIN_ONBOARDING",signin:"B2C_1A_SIGNUP_SIGNIN_ONBOARDING",
    reset:"B2C_1A_PASSWORDRESET_ONBOARDING",region:"MENA",country:"IQ",redirect_uri:"https://www.tod.tv/auth/sign-in",
    scope:"openid profile offline_access",response_type:"code id_token",response_mode:"query",nonce:rnd(),state:rnd(),
    ui_locales:"en",uiw:"true",domain_hint:"1001.tv"});
    return "https://my2.tod.tv/d8afef6e-b6f7-42c8-8de0-b32127672088/oauth2/v2.0/authorize?"+p.toString()}
  function freshTod(el){const u=todUrl();document.getElementById("todBtn").href=u;if(el)el.href=u}
  let lastMagicLink=null;
  async function startLogin(){const b=document.getElementById("goBtn"),e=document.getElementById("err1");e.textContent="";
    const mobileNumber=document.getElementById("phone").value.trim();if(!mobileNumber){e.textContent="Enter your mobile number.";return}
    b.disabled=true;b.textContent="Generating sign-in link...";
    try{const r=await fetch("/api/magic-link",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mobileNumber})});
      const d=await r.json();if(!r.ok||!d.magicLink)throw new Error(d.error||"Could not create magic link");
      lastMagicLink=d.magicLink;window.open(lastMagicLink,"_blank");
      document.getElementById("step1").classList.remove("active");document.getElementById("step2").classList.add("active");freshTod();
    }catch(err){e.textContent=err.message||String(err)}finally{b.disabled=false;b.textContent="Continue with 1001"}}
  function reopenMagicLink(){if(lastMagicLink)window.open(lastMagicLink,"_blank")}
  freshTod();
</script></body></html>`;

function send(res, status, body, headers = {}) {
  res.writeHead(status, { "Content-Type": "application/json", ...headers });
  res.end(typeof body === "string" ? body : JSON.stringify(body));
}

http.createServer((req, res) => {
  if (req.method === "GET" && (req.url === "/" || req.url === "/index.html")) {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    return res.end(PAGE);
  }
  if (req.method === "POST" && req.url === "/api/magic-link") {
    if (!CONFIG.callerSecret) return send(res, 500, { error: "X_CALLER_SECRET not configured" });
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", async () => {
      try {
        const { mobileNumber } = JSON.parse(raw || "{}");
        if (!mobileNumber) return send(res, 400, { error: "mobileNumber required" });
        const r = await fetch(CONFIG.middlewareUrl, {
          method: "POST",
          headers: { "X-Caller-Id": CONFIG.callerId, "X-Caller-Secret": CONFIG.callerSecret, "Content-Type": "application/json" },
          body: JSON.stringify({ mobileNumber }),
        });
        const text = await r.text();
        if (!r.ok) return send(res, 502, { error: "middleware error", status: r.status, body: text });
        let data; try { data = JSON.parse(text); } catch { data = { magicLink: text }; }
        return send(res, 200, { magicLink: data.magicLink });
      } catch (e) { return send(res, 500, { error: String(e) }); }
    });
    return;
  }
  send(res, 404, { error: "not found" });
}).listen(CONFIG.port, () => console.log("up on " + CONFIG.port));
