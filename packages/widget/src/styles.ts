// Tokens mirror the web app's design system. Hosts can override --kn-* and the font variables.
export const CSS = `:host{--kn-bg:#090D16;--kn-surface:#0F172A;--kn-border:#1E293B;--kn-accent:#6366F1;--kn-fill:#4F46E5;--kn-link:#818CF8;--kn-ok:#10B981;--kn-bad:#F87171;--kn-text:#F8FAFC;--kn-muted:#94A3B8;display:block;font:16px/1.5 var(--kn-font-ui,ui-sans-serif,system-ui,sans-serif);color:var(--kn-text)}
:host([data-theme=light]){--kn-bg:#F8FAFC;--kn-surface:#fff;--kn-border:#E2E8F0;--kn-accent:#4F46E5;--kn-link:#4F46E5;--kn-ok:#047857;--kn-bad:#B91C1C;--kn-text:#0F172A;--kn-muted:#475569}
@media (prefers-color-scheme:light){:host([data-theme=auto]){--kn-bg:#F8FAFC;--kn-surface:#fff;--kn-border:#E2E8F0;--kn-accent:#4F46E5;--kn-link:#4F46E5;--kn-ok:#047857;--kn-bad:#B91C1C;--kn-text:#0F172A;--kn-muted:#475569}}
*{box-sizing:border-box}.card{background:var(--kn-surface);border:1px solid var(--kn-border);border-radius:16px;padding:20px;max-width:640px}
h2,h3,h4{margin:.2em 0 .6em;line-height:1.3}h2{font-size:1.4em}h3{font-size:1.1em}p{margin:.5em 0}a{color:var(--kn-link)}
.muted{color:var(--kn-muted)}.tiny{font-size:.8em;color:var(--kn-muted)}.qt,.ot{white-space:pre-wrap;overflow-wrap:anywhere}.ot{min-width:0}code{font-family:var(--kn-font-mono,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);font-size:.92em;background:var(--kn-surface-2,rgba(127,127,127,.15));border-radius:4px;padding:.05em .3em;overflow-wrap:anywhere}.code,pre{font-family:var(--kn-font-mono,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);white-space:pre-wrap;word-break:break-word}
pre{background:var(--kn-bg);border:1px solid var(--kn-border);border-radius:8px;padding:10px;overflow-x:auto}
.btn,.opt{font:inherit;color:inherit;background:transparent;border:1px solid var(--kn-border);border-radius:10px;padding:10px 16px;min-height:44px;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;gap:8px}
.primary{background:var(--kn-fill);border-color:var(--kn-fill);color:#fff}.link{border:0;color:var(--kn-link)}
.opt{display:flex;justify-content:space-between;width:100%;min-height:52px;margin:8px 0;text-align:left;transition:transform .1s}.opt:active{transform:scale(.98)}
.sel{border-color:var(--kn-accent);box-shadow:inset 0 0 0 1px var(--kn-accent)}.ok{border-color:var(--kn-ok)}.bad{border-color:var(--kn-bad)}
.mk{font-size:.85em;white-space:nowrap}.ok .mk,.good{color:var(--kn-ok)}.bad .mk,.warn,.err{color:var(--kn-bad)}
.tracks{display:grid;gap:8px}.tracks .opt span{color:var(--kn-muted)}
button:focus-visible,a:focus-visible,input:focus-visible,[tabindex]:focus-visible{outline:2px solid var(--kn-accent);outline-offset:2px}[tabindex="-1"]:focus,[tabindex="-1"]:focus-visible{outline:none}.opt[tabindex="-1"]:focus-visible{outline:2px solid var(--kn-accent);outline-offset:2px}
button:disabled{opacity:.6;cursor:default}
.bar{height:6px;background:var(--kn-border);border-radius:3px;overflow:hidden;margin-bottom:12px}.bar i{display:block;height:100%;background:var(--kn-accent)}
.res{display:flex;gap:16px;align-items:center}.rb,.rf{fill:none;stroke-width:9}.rb{stroke:var(--kn-border)}.rf{stroke:var(--kn-accent);stroke-linecap:round}.rf.p{stroke:var(--kn-ok)}
svg text{fill:var(--kn-text);font-size:20px;font-weight:700}
.cta{border:1px solid var(--kn-border);border-radius:12px;padding:14px;margin:14px 0}.cta>b{display:block;margin-bottom:10px}.spon{border-style:dashed}.host .tag,.spon .tag{display:block;margin-bottom:6px}.host{border-color:var(--kn-accent)}.next{padding-left:18px}.next li{margin-bottom:6px}.spon .tag{font-size:.75em;letter-spacing:.04em;text-transform:uppercase;color:var(--kn-muted)}.clock{font-variant-numeric:tabular-nums}.miss{padding-left:18px}.miss li{margin-bottom:10px}
.f{display:grid;gap:8px;margin:14px 0}label{display:grid;gap:4px;font-size:.9em}.chk{display:flex;gap:8px;align-items:flex-start}
input{font:inherit;font-size:max(16px,1em);color:inherit;background:var(--kn-bg);border:1px solid var(--kn-border);border-radius:8px;padding:10px;min-height:44px}input[type=checkbox]{min-height:auto;width:24px;height:24px;flex:none;margin:0;accent-color:var(--kn-accent)}.chk{min-height:44px;align-items:center}
.back{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:2147483646}
.sheet{position:fixed;z-index:2147483647;left:50%;top:50%;transform:translate(-50%,-50%);width:min(640px,94vw);max-height:90vh;overflow:auto}
.sheet .card{max-width:none}.x{position:absolute;right:8px;top:8px;font-size:24px;background:none;border:0;color:inherit;min-width:44px;min-height:44px;cursor:pointer}
@media (max-width:639px){.sheet{left:0;right:0;bottom:0;top:auto;transform:none;width:100%;max-height:92vh}.sheet .card{border-radius:16px 16px 0 0}}
.nav{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.go{position:relative;overflow:hidden}.go span{color:inherit}.fill{position:absolute;left:0;bottom:0;height:3px;width:100%;background:currentColor;opacity:.55;transform-origin:left;animation:kn-fill linear forwards}@keyframes kn-fill{from{transform:scaleX(0)}to{transform:scaleX(1)}}.opt:disabled{cursor:default}.opt.sel:disabled,.opt.ok:disabled,.opt.bad:disabled{opacity:1}@media (prefers-reduced-motion:reduce){.opt{transition:none}.opt:active{transform:none}.fill{display:none}}`;
