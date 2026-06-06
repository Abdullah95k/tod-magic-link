/**
 * TOD x 1001 — log in to TOD via 1001 SSO. Zero deps, Node 18+, no secret.
 *
 * iOS universal-link handling (the whole trick):
 *  - Step 1 "Log in to TOD" (web): redirect goes through 1001's /en/login, whose universal
 *    link would open the 1001 APP. We DEFER the navigation (setTimeout, detached from the
 *    tap) which suppresses universal links, so it stays in the browser and the 1001 web
 *    login renders. -> redirect_uri https://www.tod.tv/auth/sign-in
 *  - Step 2 "Open TOD app": the session from step 1 makes the 1001 hop silent, so the chain
 *    goes straight to https://www.tod.tv/b2c-redirect — the TOD app's universal link. Here we
 *    WANT the universal link to fire, so we use a DIRECT link tap (no defer). -> opens the app.
 */
const http = require("http");
const PORT = process.env.PORT || 3000;

const PAGE = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"/>
<title>Log in to TOD with 1001</title>
<style>
  :root{--gold:#e9c46a;--card:#15151c;--muted:#8a8a99}*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
  body{margin:0;min-height:100vh;background:radial-gradient(1000px 500px at 70% -10%,#1c1c28,#0b0b0f 55%);color:#fff;
    font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;display:flex;align-items:center;justify-content:center;padding:20px}
  .card{width:100%;max-width:430px;background:var(--card);border:1px solid #26262f;border-radius:20px;padding:26px}
  h1{font-size:21px;margin:0 0 2px;text-align:center}h1 b{color:var(--gold)}
  .sub{text-align:center;color:var(--muted);font-size:13px;margin-bottom:20px}
  .step{font-size:11px;color:var(--gold);border:1px solid #3a341f;background:#1c1909;padding:3px 9px;border-radius:999px;display:inline-block;margin:6px 0 8px}
  .btn{display:block;width:100%;text-align:center;text-decoration:none;padding:15px;border-radius:12px;font-size:16px;font-weight:700;border:0;cursor:pointer;margin-top:6px}
  .primary{background:var(--gold);color:#1a1300}
  .ghost{background:transparent;color:#cfcfe0;border:1px solid #2c2c38}
  .note{font-size:12px;color:var(--muted);line-height:1.55;margin-top:10px}
  hr{border:0;border-top:1px solid #20202a;margin:20px 0}
</style></head><body>
  <div class="card">
    <h1>TOD <span style="color:var(--muted)">x</span> <b>1001</b></h1>
    <div class="sub">Sign in to TOD using your 1001 account</div>

    <span class="step">Step 1 - Log in to TOD (web)</span>
    <a class="btn primary" id="webBtn" href="#" onclick="return goDeferred(event,'web')">Log in to TOD</a>
    <div class="note">Does the 1001 SSO in the browser and lands you on TOD signed in. Then come back here.</div>

    <hr/>

    <span class="step">Step 2 - Open the TOD app</span>
    <a class="btn ghost" id="appBtn" href="#">Open TOD app</a>
    <div class="note">Opens the TOD app signed in (re-uses the session from Step 1).</div>
  </div>
<script>
  function rnd(){return crypto.randomUUID().replace(/-/g,"").slice(0,22)}
  function url(target){
    const redirect = target==="app" ? "https://www.tod.tv/b2c-redirect" : "https://www.tod.tv/auth/sign-in";
    const p=new URLSearchParams({
      client_id:"1c1e4761-b9d4-4cfa-a4e4-5063e6d501a7",
      p:"B2C_1A_SIGNUP_SIGNIN_ONBOARDING",
      register:"B2C_1A_SIGNUP_SIGNIN_ONBOARDING",
      signin:"B2C_1A_SIGNUP_SIGNIN_ONBOARDING",
      reset:"B2C_1A_PASSWORDRESET_ONBOARDING",
      region:"MENA", country:"IQ",
      redirect_uri:redirect,
      scope:"openid profile offline_access",
      response_type:"code id_token", response_mode:"query",
      nonce:rnd(), state:rnd(), ui_locales:"en", uiw:"true", domain_hint:"1001.tv"
    });
    return "https://my2.tod.tv/d8afef6e-b6f7-42c8-8de0-b32127672088/oauth2/v2.0/authorize?"+p.toString();
  }

  // Step 1: DEFERRED nav -> suppress universal links so the 1001 step stays in the browser.
  function goDeferred(ev, target){
    if(ev) ev.preventDefault();
    const u=url(target);
    setTimeout(function(){ window.location.assign(u); }, 80);
    return false;
  }

  // Step 2: DIRECT link tap -> let the www.tod.tv/b2c-redirect universal link open the TOD app.
  // Plain <a href>; refresh nonce/state right before the native navigation.
  (function(){
    const el=document.getElementById("appBtn");
    el.href=url("app");
    const refresh=()=>{ el.href=url("app"); };
    el.addEventListener("pointerdown", refresh);
    el.addEventListener("touchstart", refresh, {passive:true});
    el.addEventListener("mousedown", refresh);
  })();
</script></body></html>`;

http.createServer((req, res) => {
  if (req.method === "GET" && (req.url === "/" || req.url === "/index.html")) {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    return res.end(PAGE);
  }
  res.writeHead(404, { "Content-Type": "text/plain" });
  res.end("Not found");
}).listen(PORT, () => console.log("up on " + PORT));
