/* Interactive consist diagram. The parent view handles the buttons' click events. */
(() => {
  "use strict";

  const states = {
    online: ["在线", "#16845c"],
    warn: ["告警", "#bf730a"],
    stale: ["数据过期", "#a65d09"],
    offline: ["离线", "#747e8b"],
    fire: ["火警", "#c43a36"],
    empty: ["无控制器", "#747e8b"]
  };
  const escape = value => String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
  let sequence = 0;

  const stylesheet = `
    .fs-consist{--tr-ink:var(--text,#26394b);--tr-line:#a8bdcb;--tr-label:var(--muted,#52687b);--tr-accent:#176bad;--tr-sel:#dfedf9;--tr-sel-border:#90b9da;--tr-rail:#9dabb6;position:relative;isolation:isolate;width:100%;color:var(--tr-ink);box-sizing:border-box;font-family:"Segoe UI Variable","Microsoft YaHei UI",sans-serif}
    :is(.dark,[data-theme="dark"],[data-mode="dark"]) .fs-consist{--tr-ink:#e6eef6;--tr-label:#c3ced9;--tr-line:#526778;--tr-accent:#a2d4ff;--tr-sel:#1d3d56;--tr-sel-border:#46769b;--tr-rail:#566b7c}
    .fs-consist .tr-inner{position:relative;margin-inline:auto;padding-top:47px}
    .fs-consist .tr-train{display:block;width:100%;height:auto;overflow:visible;pointer-events:none}
    .fs-consist .tr-hitgrid{position:absolute;inset:0;display:grid;grid-template-columns:repeat(var(--tr-count),minmax(0,1fr))}
    .fs-consist .tr-hit{position:relative;display:flex;align-items:flex-start;justify-content:center;padding:1px 0 0;margin:0;border:0;box-shadow:none;background:transparent;color:var(--tr-ink);border-radius:5px;cursor:pointer;min-width:0;font:inherit;line-height:1}
    .fs-consist .tr-hit:hover,.fs-consist .tr-hit:active{background:transparent;box-shadow:none}
    .fs-consist .tr-hit:focus-visible{outline:2px solid var(--tr-accent);outline-offset:1px}
    .fs-consist .tr-label{display:flex;align-items:center;gap:5px;height:25px;padding:0 7px;border:1px solid transparent;border-radius:4px;white-space:nowrap;color:var(--tr-label);font-size:12px;line-height:1;transition:background-color .14s,border-color .14s}
    .fs-consist .tr-name{color:var(--tr-ink);font-size:13px;font-weight:650;font-variant-numeric:tabular-nums}
    .fs-consist .tr-state{display:flex;align-items:center;gap:4px}
    .fs-consist .tr-dot{width:6px;height:6px;border-radius:50%;background:var(--signal);flex:none}
    .fs-consist .tr-hit[aria-pressed="true"] .tr-label,.fs-consist .tr-hit:hover .tr-label{background:var(--tr-sel);border-color:var(--tr-sel-border);color:var(--tr-accent)}
    .fs-consist .tr-pin{position:absolute;top:29px;left:50%;height:calc(18px + (100% - 47px)*.14);border-left:1px dashed var(--tr-line);pointer-events:none}
    .fs-consist .tr-hit[aria-pressed="true"] .tr-pin{border-left:1px solid var(--tr-accent)}
    .fs-consist .tr-pin:after{content:"";position:absolute;bottom:-2px;left:-2.5px;width:4px;height:4px;border-radius:50%;background:var(--tr-line)}
    .fs-consist .tr-hit[aria-pressed="true"] .tr-pin:after{background:var(--tr-accent)}
    .fs-consist .tr-rail{stroke:var(--tr-rail)}
    @container consist (max-width:670px){.fs-consist .tr-label{height:auto;min-height:32px;gap:3px;flex-direction:column;padding:2px 4px}.fs-consist .tr-pin{top:36px;height:calc(11px + (100% - 47px)*.14)}}
    @media (prefers-reduced-motion:reduce){.fs-consist .tr-label{transition:none}}
  `;

  function definitions(id) {
    return `<defs>
      <linearGradient id="${id}-metal" x1="0" y1="0" x2="0" y2="1" gradientUnits="objectBoundingBox">
        <stop stop-color="#f6f9fb"/><stop offset=".34" stop-color="#dbe5ec"/><stop offset=".63" stop-color="#f5f7f9"/><stop offset="1" stop-color="#b7c7d2"/>
      </linearGradient>
      <linearGradient id="${id}-glass" x1="0" y1="0" x2="1" y2="1">
        <stop stop-color="#54768d"/><stop offset=".42" stop-color="#2a4c64"/><stop offset="1" stop-color="#172e42"/>
      </linearGradient>
      <linearGradient id="${id}-roof" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#e5edf1"/><stop offset="1" stop-color="#9db0bd"/></linearGradient>
      <g id="${id}-bogie">
        <path d="M-12 60h24v5l-4 2H-8l-4-2z" fill="#5f6f7c" stroke="#344756" stroke-width=".8"/>
        <g fill="#2d404e" stroke="#263744" stroke-width=".8"><circle cx="-7.4" cy="66" r="4.5"/><circle cx="7.4" cy="66" r="4.5"/></g>
        <g fill="#8fa1ad"><circle cx="-7.4" cy="66" r="1.7"/><circle cx="7.4" cy="66" r="1.7"/></g>
        <path d="M-9 63h18m-13 2h8" stroke="#96a6b0" stroke-width="1.2"/>
      </g>
      <g id="${id}-door">
        <rect x="0" y="30" width="13.2" height="27" rx="1.3" fill="none" stroke="#879eae" stroke-width=".8"/>
        <path d="M6.6 30v27" stroke="#8398a8" stroke-width=".75"/>
        <g fill="url(#${id}-glass)" stroke="#1f3a4d" stroke-width=".55">
          <rect x="1.1" y="32" width="4.5" height="10" rx="1"/><rect x="7.6" y="32" width="4.5" height="10" rx="1"/>
        </g>
        <path d="M1.3 55.2h10.6" stroke="#eaf0f3"/><path d="M2 31h9" stroke="#b7c7d0" stroke-width=".7"/>
      </g>
      <g id="${id}-window">
        <rect width="16.3" height="10.4" rx="2" fill="url(#${id}-glass)" stroke="#243e50" stroke-width=".7"/>
        <path d="M1.5 1.5h12.9" stroke="#8aa2b3" opacity=".8" stroke-width=".8"/>
        <path d="M5.7 1 2.4 9.3h3.2l3.2-8.3z" fill="#92aab8" opacity=".16"/>
      </g>
      <g id="${id}-hvac">
        <path d="M0 23.5 2.3 19.5h25l4.7 4z" fill="url(#${id}-roof)" stroke="#8aa0ae" stroke-width=".65"/>
        <path d="M5 21h15m-15 1.3h15m2.5-1.3h3" stroke="#8da4b2" stroke-width=".65"/>
      </g>
      <pattern id="${id}-sleepers" width="12" height="3" patternUnits="userSpaceOnUse"><path d="M3 0 1 3h5l2-3z" fill="#98a8b5" opacity=".42"/></pattern>
    </defs>`;
  }

  function vehicle(id, cab, number) {
    const leading = cab !== "middle";
    const body = leading
      ? "M3.2 52.6Q3.4 49.7 6.4 45.2L15.2 30.5Q19.6 23.1 33.4 23h146.9q5.6 0 5.6 5.6V56q0 3.5-3.8 3.9H11.6q-8.4-1.1-8.4-7.3z"
      : "M5.6 29q0-5.7 5.7-6h168.8q5.7 0 5.7 5.7v27.5q0 3.7-3.9 3.7H9.6q-4 0-4-3.9z";
    const doors = leading ? [43, 100, 157] : [18, 88, 158];
    const windows = leading ? [61, 80, 118, 137, 172] : [35, 53.3, 71.6, 104.5, 122.8, 141.1];
    const use = (name, x, y = 0) => `<use href="#${id}-${name}" transform="translate(${x} ${y})"/>`;
    const glass = leading ? `
      <path d="M7.9 44.7 16.8 30q2-3 7.8-3.7h17.5l-7 16.8-13.3 2.2z" fill="url(#${id}-glass)" stroke="#334d61" stroke-width=".8"/>
      <path d="m15.3 32.7 10.2-4.5-7.2 13.1-8.3 2.3z" fill="#7d9aac" opacity=".67"/>
      <path d="m27.7 27.6-7.9 15.6m15.9-15.8-6.1 14.9" stroke="#96aebd" stroke-width=".9"/>
      <path d="m8.6 46.9 12.2-.6-4 2.8-10.1 1z" fill="#d8edf3" stroke="#8da6b4" stroke-width=".7"/>
      <path d="m8 54 6.2.3 3.3 1.6-8.4-.6z" fill="#284b62"/>` : "";
    const waist = leading
      ? "M3.7 53q11.8 2.5 23.2-1.4l14.1-5h144.5v3.4H43L29.6 54q-12.5 4.1-24.5 1.5z"
      : "M5.9 46.6h179.6V50H5.9z";
    const extraWindow = leading ? windows.slice(0,-1).map(x => use("window",x,32)).join("") + `<rect x="173" y="32" width="8.5" height="10.3" rx="1.5" fill="url(#${id}-glass)"/>` : windows.map(x => use("window",x,32)).join("");
    return `<g transform="${cab === "tail" ? "translate(192 0) scale(-1 1)" : "translate(0 0)"}">
      ${use("bogie",34)}${use("bogie",157)}
      <path d="M27 57.8h147v3.9h-22l-2.5 1.3h-18.6l-2.5-1.3h-9.7v3.6H88.2v-1.7H73l-2-2H27z" fill="#687b89" stroke="#475d6a" stroke-width=".6"/>
      ${use("hvac",leading ? 57 : 40)}${use("hvac",leading ? 129 : 121)}
      <path d="${body}" fill="url(#${id}-metal)" stroke="#718c9f" stroke-width="1"/>
      <path d="${leading ? 'M26.3 25.6h154' : 'M9.3 25.6h171.8'}" stroke="#fbfdfe" stroke-width="1.1"/>
      <path d="${waist}" fill="#276a9d"/>
      <path d="M${leading ? 44 : 6} 50.3H185" stroke="#75bacb" stroke-width="1"/>
      <path d="M${leading ? 24 : 7} 57.6h${leading ? 158 : 175}" stroke="#99aebd" stroke-width=".85"/>
      ${glass}${extraWindow}
      ${doors.map(x => use("door",x)).join("")}
      <path d="M183.1 28v26" stroke="#9daebb" stroke-width=".8"/>
      <path d="M${leading ? 29 : 9} 52h8l-2 1.2h-8z" fill="#386c89"/>
      <g transform="translate(${leading ? 69 : 114} 54.8)${cab === "tail" ? ' scale(-1 1)' : ''}"><text fill="#506b7c" font-size="3.1" font-family="Segoe UI, sans-serif" letter-spacing=".45">CAR ${number}</text></g>
    </g>`;
  }

  window.renderTrainDiagram = (cars, selectedId) => {
    const consist = Array.isArray(cars) ? cars : [];
    if (!consist.length) return '<div class="fs-consist">暂无编组设备</div>';
    const id = "fs-train-" + (++sequence);
    const pitch = 192;
    const width = consist.length * pitch;
    const art = consist.map((car, index) => {
      const cab = index === 0 ? "head" : index === consist.length - 1 ? "tail" : "middle";
      const connector = index ? `<g fill="#718693" stroke="#4a6473" stroke-width=".6"><path d="M-5 32h11v21H-5z"/><path d="M-2.8 33v18m2-18v18m2-18v18m2-18v18" stroke="#a8b7c2"/><path d="M-5 58h11v2H-5z"/></g>` : "";
      return `<g transform="translate(${index*pitch} 0)">${connector}${vehicle(id,cab,escape(String(car.number ?? index+1).padStart(2,"0")))}</g>`;
    }).join("");
    const buttons = consist.map((car, index) => {
      const [status, color] = states[car.status] || ["未知", "#747e8b"];
      const label = escape(String(car.number ?? index+1).padStart(2,"0")) + " 车";
      const detail = escape([car.location, car.id].filter(Boolean).join(" · "));
      return `<button type="button" class="tr-hit" data-car="${escape(car.id)}" title="${label} · ${status} · ${detail}" aria-label="查看 ${label}，${status}，${detail}" aria-pressed="${String(car.id) === String(selectedId)}" style="--signal:${color}"><span class="tr-label"><span class="tr-name">${label}</span><span class="tr-state"><i class="tr-dot" aria-hidden="true"></i>${status}</span></span><i class="tr-pin" aria-hidden="true"></i></button>`;
    }).join("");
    return `<div class="fs-consist" style="container-type:inline-size;container-name:consist;--tr-count:${consist.length};min-width:${consist.length*64}px">
      <style>${stylesheet}</style><div class="tr-inner" style="width:${Math.min(100,consist.length*24)}%">
      <svg class="tr-train" viewBox="0 0 ${width} 88" aria-hidden="true">
        ${definitions(id)}
        <path d="M1 71.2h${width-2}" class="tr-rail" fill="none" stroke-width="1.3"/>
        <rect x="1" y="73.3" width="${width-2}" height="2.8" fill="url(#${id}-sleepers)"/>
        <path d="M1 75.9h${width-2}" class="tr-rail" opacity=".48" fill="none" stroke-width=".8"/>
        ${art}
      </svg><div class="tr-hitgrid" role="group" aria-label="选择车厢">${buttons}</div></div></div>`;
  };
})();
