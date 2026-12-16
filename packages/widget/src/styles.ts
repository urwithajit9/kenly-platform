// Tokens mirror the web app's design system. Hosts can override --dp-* and the font variables.
export const CSS = `:host{--dp-bg:#090D16;--dp-surface:#0F172A;--dp-border:#1E293B;--dp-accent:#6366F1;--dp-fill:#4F46E5;--dp-link:#818CF8;--dp-ok:#10B981;--dp-bad:#F87171;--dp-text:#F8FAFC;--dp-muted:#94A3B8;display:block;font:16px/1.5 var(--dp-font-ui,ui-sans-serif,system-ui,sans-serif);color:var(--dp-text)}
:host([data-theme=light]){--dp-bg:#F8FAFC;--dp-surface:#fff;--dp-border:#E2E8F0;--dp-accent:#4F46E5;--dp-link:#4F46E5;--dp-ok:#047857;--dp-bad:#B91C1C;--dp-text:#0F172A;--dp-muted:#475569}
@media (prefers-color-scheme:light){:host([data-theme=auto]){--dp-bg:#F8FAFC;--dp-surface:#fff;--dp-border:#E2E8F0;--dp-accent:#4F46E5;--dp-link:#4F46E5;--dp-ok:#047857;--dp-bad:#B91C1C;--dp-text:#0F172A;--dp-muted:#475569}}
*{box-sizing:border-box}.card{background:var(--dp-surface);border:1px solid var(--dp-border);border-radius:16px;padding:20px;max-width:640px}
h2,h3,h4{margin:.2em 0 .6em;line-height:1.3}h2{font-size:1.4em}h3{font-size:1.1em}p{margin:.5em 0}a{color:var(--dp-link)}
.muted{color:var(--dp-muted)}.tiny{font-size:.8em;color:var(--dp-muted)}.code,pre{font-family:var(--dp-font-mono,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);white-space:pre-wrap;word-break:break-word}
pre{background:var(--dp-bg);border:1px solid var(--dp-border);border-radius:8px;padding:10px;overflow-x:auto}
.btn,.opt{font:inherit;color:inherit;background:transparent;border:1px solid var(--dp-border);border-radius:10px;padding:10px 16px;min-height:44px;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;gap:8px}
.primary{background:var(--dp-fill);border-color:var(--dp-fill);color:#fff}.link{border:0;color:var(--dp-link)}
.opt{display:flex;justify-content:space-between;width:100%;min-height:52px;margin:8px 0;text-align:left;transition:transform .1s}.opt:active{transform:scale(.98)}
.sel{border-color:var(--dp-accent);box-shadow:inset 0 0 0 1px var(--dp-accent)}.ok{border-color:var(--dp-ok)}.bad{border-color:var(--dp-bad)}
.mk{font-size:.85em;white-space:nowrap}.ok .mk,.good{color:var(--dp-ok)}.bad .mk,.warn,.err{color:var(--dp-bad)}
.tracks{display:grid;gap:8px}.tracks .opt span{color:var(--dp-muted)}
button:focus-visible,a:focus-visible,input:focus-visible,[tabindex]:focus-visible{outline:2px solid var(--dp-accent);outline-offset:2px}
button:disabled{opacity:.6;cursor:default}
.bar{height:6px;background:var(--dp-border);border-radius:3px;overflow:hidden;margin-bottom:12px}.bar i{display:block;height:100%;background:var(--dp-accent)}
.res{display:flex;gap:16px;align-items:center}.rb,.rf{fill:none;stroke-width:9}.rb{stroke:var(--dp-border)}.rf{stroke:var(--dp-accent);stroke-linecap:round}.rf.p{stroke:var(--dp-ok)}
svg text{fill:var(--dp-text);font-size:20px;font-weight:700}
.cta{border:1px solid var(--dp-border);border-radius:12px;padding:14px;margin:14px 0}.cta>b{display:block;margin-bottom:10px}.miss{padding-left:18px}.miss li{margin-bottom:10px}
.f{display:grid;gap:8px;margin:14px 0}label{display:grid;gap:4px;font-size:.9em}.chk{display:flex;gap:8px;align-items:flex-start}
input{font:inherit;color:inherit;background:var(--dp-bg);border:1px solid var(--dp-border);border-radius:8px;padding:10px;min-height:44px}input[type=checkbox]{min-height:auto;width:20px;height:20px}
.back{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:2147483646}
.sheet{position:fixed;z-index:2147483647;left:50%;top:50%;transform:translate(-50%,-50%);width:min(640px,94vw);max-height:90vh;overflow:auto}
.sheet .card{max-width:none}.x{position:absolute;right:8px;top:8px;font-size:24px;background:none;border:0;color:inherit;min-width:44px;min-height:44px;cursor:pointer}
@media (max-width:639px){.sheet{left:0;right:0;bottom:0;top:auto;transform:none;width:100%;max-height:92vh}.sheet .card{border-radius:16px 16px 0 0}}
@media (prefers-reduced-motion:reduce){.opt{transition:none}.opt:active{transform:none}}`;
