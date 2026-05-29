import { app } from "../../scripts/app.js";

const DISPLAY_H = 160;
const BTN_H     = 48;

app.registerExtension({
  name: "Comfy.TimeToFramesCalculator",

  async beforeRegisterNodeDef(nodeType, nodeData, app) {
    if (nodeData.name !== "TimeToFramesCalculator") return;

    const onNodeCreated = nodeType.prototype.onNodeCreated;

    nodeType.prototype.onNodeCreated = function () {
      if (onNodeCreated) onNodeCreated.apply(this, arguments);
      const node = this;

      const display = document.createElement("div");
      Object.assign(display.style, {
        width: "100%", height: DISPLAY_H + "px", padding: "8px 10px",
        background: "#0d1117", border: "1px solid #30363d", borderRadius: "8px",
        fontFamily: "'JetBrains Mono','Fira Code','Courier New',monospace",
        fontSize: "11px", color: "#58a6ff", lineHeight: "1.6",
        boxSizing: "border-box", overflow: "hidden",
      });
      display.innerHTML = `<span style="color:#8b949e">⏳ Aguarda valores…</span>`;

      const displayWidget = node.addDOMWidget("frames_display", "display", display);
      displayWidget.computeSize = () => [node.size[0], DISPLAY_H];

      const btn = document.createElement("button");
      btn.textContent = "⚡ Calcular Frames";
      Object.assign(btn.style, {
        width: "100%", height: (BTN_H - 8) + "px", padding: "0 12px",
        background: "linear-gradient(135deg, #1f6feb 0%, #388bfd 100%)",
        color: "#fff", border: "none", borderRadius: "6px", cursor: "pointer",
        fontSize: "13px", fontWeight: "700", display: "block", boxSizing: "border-box",
        boxShadow: "0 2px 8px rgba(31,111,235,0.45)",
      });
      btn.addEventListener("mouseenter", () => { btn.style.opacity = "0.85"; });
      btn.addEventListener("mouseleave", () => { btn.style.opacity = "1"; });
      btn.addEventListener("mousedown",  () => { btn.style.transform = "scale(0.97)"; });
      btn.addEventListener("mouseup",    () => { btn.style.transform = "scale(1)"; });

      const btnWidget = node.addDOMWidget("calc_button", "btn", btn);
      btnWidget.computeSize = () => [node.size[0], BTN_H];

      const forceResize = () => {
        const [w, h] = node.computeSize();
        node.setSize([Math.max(w, node.size[0]), h]);
        node.graph?.setDirtyCanvas(true, true);
      };
      setTimeout(forceResize, 80);

      function parseHMS(str) {
        const parts = str.trim().split(":").map(Number);
        if (parts.length === 1) return parts[0];
        if (parts.length === 2) return parts[0] * 60 + parts[1];
        if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
        return 0;
      }

      function toHMS(s) {
        const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
        const sec = (s % 60).toFixed(3);
        if (h > 0) return `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:${String(sec).padStart(6,"0")}`;
        return `${String(m).padStart(2,"0")}:${String(sec).padStart(6,"0")}`;
      }

      function nearestLTX(f) {
        const n = Math.ceil((f - 1) / 8);
        return n * 8 + 1;
      }

      function runCalc() {
        const w = (name) => node.widgets?.find(w => w.name === name)?.value;

        const timeInput = parseFloat(w("time_input") ?? 0);
        const timeUnit  = w("time_unit") ?? "seconds";
        const fpsPreset = parseFloat(w("frame_rate") ?? 24);
        const customFps = parseFloat(w("custom_fps") ?? 0);
        const hmsStr    = (w("hms_string") ?? "").trim();
        const mode      = w("frame_mode") ?? "normal";

        const fps = (customFps > 0) ? customFps : fpsPreset;

        let totalSeconds = 0;
        if (timeUnit === "hh:mm:ss" && hmsStr) totalSeconds = parseHMS(hmsStr);
        else if (timeUnit === "minutes")        totalSeconds = timeInput * 60;
        else                                    totalSeconds = timeInput;

        const framesExact = totalSeconds * fps;
        let   framesInt   = Math.round(framesExact);
        let   modeHtml    = "";

        if (mode === "ltx_video") {
          framesInt = nearestLTX(framesInt);
          const actualS = (framesInt - 1) / fps;
          modeHtml = `
            <div style="margin-top:5px;background:#1a1f2e;border:1px solid #1f3a5f;border-radius:4px;padding:4px 6px;font-size:10px;">
              <span style="color:#79c0ff;">⚡ LTX mode</span>
              <span style="color:#8b949e;"> → (n×8)+1 → </span>
              <span style="color:#e6edf3;font-weight:700;">${framesInt} frames</span>
              <span style="color:#8b949e;"> = ${actualS.toFixed(3)}s real</span>
            </div>`;
        }

        navigator.clipboard?.writeText(String(framesInt)).catch(() => {});

        display.innerHTML = `
          <div style="color:#8b949e;font-size:10px;margin-bottom:2px;">⏱ TEMPO</div>
          <div style="color:#e6edf3;font-size:13px;font-weight:700;white-space:nowrap;">
            ${totalSeconds.toFixed(3)}s <span style="color:#8b949e;font-size:10px;font-weight:400;">&nbsp;${toHMS(totalSeconds)}</span>
          </div>
          <div style="margin-top:4px;color:#8b949e;font-size:10px;">🎬 FRAME RATE &nbsp;<span style="color:#e6edf3;">${fps} fps</span></div>
          <div style="margin-top:5px;border-top:1px solid #21262d;padding-top:5px;display:flex;align-items:baseline;gap:8px;">
            <div style="color:#3fb950;font-size:28px;font-weight:800;letter-spacing:-1px;line-height:1.1;">${framesInt}</div>
            <div style="color:#8b949e;font-size:10px;line-height:1.4;">frames<br><span style="color:#484f58;">exacto: ${framesExact.toFixed(4)}</span></div>
          </div>
          ${modeHtml}
          <div style="color:#484f58;font-size:9px;margin-top:3px;">📋 copiado para clipboard</div>
        `;

        forceResize();

        btn.textContent = `✅ ${framesInt} frames`;
        btn.style.background = "linear-gradient(135deg, #238636 0%, #3fb950 100%)";
        setTimeout(() => {
          btn.textContent = "⚡ Calcular Frames";
          btn.style.background = "linear-gradient(135deg, #1f6feb 0%, #388bfd 100%)";
        }, 2500);
      }

      btn.addEventListener("click", runCalc);

      const origOnChange = node.onWidgetChanged;
      node.onWidgetChanged = function (...args) {
        if (origOnChange) origOnChange.apply(this, args);
        runCalc();
      };
    };
  },
});
