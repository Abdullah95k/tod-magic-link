/**
 * TOD x 1001 — direct SSO into the TOD APP (no magic link, no secret).
 * One button -> TOD's Azure B2C authorize (domain_hint=1001.tv) with the APP's
 * universal-link callback https://www.tod.tv/b2c-redirect, so the final hop opens
 * the TOD app signed in. Pure static serve; zero dependencies, Node 18+.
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
  .sub{text-align:center;color:var(--muted);font-size:13px;margin-bottom:22px}
  .btn{display:block;width:100%;text-align:center;text-decoration:none;padding:16px;border-radius:12px;font-size:16px;font-weight:700;border:0;cursor:pointer}
  .primary{background:var(--gold);color:#1a1300}
  .link{display:block;text-align:center;color:var(--muted);font-size:13px;margin-top:16px;text-decoration:none}
  .note{font-size:12px;color:var(--muted);line-height:1.55;margin-top:16px}
</style></head><body>
  <div class="card">
    <h1>TOD <span style="color:var(--muted)">x</span> <b>1001</b></h1>
    <div class="sub">Sign in to TOD using your 1001 account</div>

    <a class="btn primary" id="appBtn" href="#" onclick="go('app')">Log in to TOD</a>
    <a class="link" href="#" onclick="go('web');return false;">Use the TOD website instead</a>

    <div class="note">
      Tap the button: you'll sign in with 1001, then land back in the <b>TOD app</b> signed in.
      (On a device without the TOD app, use the website option.)
    </div>
  </div>
<script>
  // TOD Azure AD B2C authorize, verified from tod.tv. domain_hint=1001.tv jumps straight to 1001.
  // App  -> redirect_uri = https://www.tod.tv/b2c-redirect  (universal link -> opens TOD app)
  // Web  -> redirect_uri = https://www.tod.tv/auth/sign-in  (stays in browser)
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
  function go(target){ window.location.href = url(target); }
  document.getElementById("appBtn").href = url("app");
</script></body></html>`;

http.createServer((req, res) => {
  if (req.method === "GET" && (req.url === "/" || req.url === "/index.html")) {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    return res.end(PAGE);
  }
  res.writeHead(404, { "Content-Type": "text/plain" });
  res.end("Not found");
}).listen(PORT, () => console.log("up on " + PORT));
