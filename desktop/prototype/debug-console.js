/* Local Shell and serial sessions in the FireSystem debugging workspace. */
(() => {
  'use strict';

  const shellTransports = [
    ['uart', 'UART'],
    ['cdc', 'USB CDC ACM'],
    ['rtt', 'SEGGER RTT'],
    ['telnet', 'Telnet']
  ];
  const serialTransports = [
    ['rs485a', '485A'],
    ['rs485b', '485B'],
    ['debug-uart', '调试串口']
  ];
  const transportName = (transports, key) => transports.find(([id]) => id === key)?.[1] ?? key;
  const byteModes = [['text', '文本'], ['hex', 'HEX']];
  const lineEndings = [['none', '无'], ['lf', 'LF'], ['cr', 'CR'], ['crlf', 'CRLF']];
  const suffixes = {none: '', lf: '\n', cr: '\r', crlf: '\r\n'};
  const baudRates = ['9600', '19200', '38400', '57600', '115200', '230400', '460800'];
  const utf8 = new TextEncoder();
  const decoder = new TextDecoder();
  const maxRows = 250;
  const maxBytes = 256;
  const commands = [
    ['help', '显示命令列表'],
    ['info', '读取控制器信息'],
    ['health', '读取运行健康状态'],
    ['status', '读取当前会话状态'],
    ['logs.tail', '查看最近的模拟日志']
  ];
  const commandNames = new Set(commands.map(([command]) => command));
  const deviceStates = {online: 'ONLINE', warn: 'WARNING', fire: 'ALARM', stale: 'STALE', offline: 'OFFLINE'};

  function addRow(data, kind, ctx, {text = '', bytes = []} = {}) {
    data.rows.push({kind, text, bytes, time: ctx.time(Date.now())});
    if (data.rows.length > maxRows) data.rows.shift();
  }

  function terminalState(settings) {
    return {settings, rows: [], draft: ''};
  }

  function select(key, label, choices, value, ctx, {disabled = false, setting = false} = {}) {
    const attrs = setting ? 'data-console-setting' : 'data-console-option';
    const options = choices.map(([id, name]) => `<option value="${ctx.esc(id)}"${id === value ? ' selected' : ''}>${ctx.esc(name)}</option>`);
    return `<label class="field"><span>${ctx.esc(label)}</span>
      <select ${attrs}="${key}"${disabled ? ' disabled' : ''}>${options.join('')}</select></label>`;
  }

  function settingInput(key, label, value, ctx, attrs = '') {
    return `<label class="field"><span>${ctx.esc(label)}</span>
      <input type="text" data-console-setting="${key}" value="${ctx.esc(value)}" autocomplete="off" spellcheck="false"
        ${attrs}${ctx.connected || !ctx.editable ? ' disabled' : ''}></label>`;
  }

  function button(action, title, ctx, {disabled = false} = {}) {
    return `<button type="button" class="btn" data-console-action="${action}"${disabled ? ' disabled' : ''}>${ctx.esc(title)}</button>`;
  }

  function consoleOptions(e, data) {
    const field = e.target;
    if (field.dataset.consoleSetting) data.settings[field.dataset.consoleSetting] = field.value;
    else if (field.hasAttribute('data-console-input')) data.draft = field.value;
  }

  function outputText(row, format) {
    if (!row.bytes.length) return row.text;
    if (format === 'hex') return row.bytes.map(byte => byte.toString(16).toUpperCase().padStart(2, '0')).join(' ');
    const text = decoder.decode(Uint8Array.from(row.bytes)).replace(
      /[\x00-\x09\x0b-\x0d\x0e-\x1f\x7f]/g, control =>
        control === '\r' ? '␍' : control === '\t' ? '⇥' : '⟨' + control.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0') + '⟩'
    );
    return text.replace(/\n/g, '␊');
  }

  function rowsMarkup(data, ctx, format) {
    if (!data.rows.length) return `<p class="dbg-empty">${ctx.connected ? '当前没有记录。' : '连接模拟会话后查看输出。'}</p>`;
    return data.rows.map(row => {
      const content = outputText(row, format);
      const tag = {tx: 'TX', rx: 'RX', command: '›', error: '!', system: '·'}[row.kind];
      return `<div class="dbg-console-line" data-console-row="${row.kind}">
        <time>${ctx.esc(row.time)}</time><span class="dbg-console-marker" aria-hidden="true">${tag}</span>
        <span class="dbg-console-value"${row.bytes.length || row.kind === 'command' ? ' data-no-i18n' : ''}>${ctx.esc(content)}</span></div>`;
    }).join('');
  }

  function exportLog(data, title, ctx, format) {
    const body = data.rows.map(row => `[${row.time}] ${row.kind.toUpperCase()} ${outputText(row, format)}`).join('\n');
    ctx.saveFile('FireSystem-' + title + '-' + (ctx.device?.id ?? 'local') + '.txt', body);
  }

  function showTail(root) {
    const log = root.querySelector('.dbg-console-output');
    if (log) log.scrollTop = log.scrollHeight;
  }

  function findOutput(root, value) {
    const query = value.trim().toLocaleLowerCase();
    let matches = 0;
    for (const row of root.querySelectorAll('[data-console-row]')) {
      const visible = row.textContent.toLocaleLowerCase().includes(query);
      row.hidden = !visible;
      if (visible) matches++;
    }
    const empty = root.querySelector('[data-shell-no-match]');
    if (empty) empty.hidden = !query || matches > 0;
  }

  function findPort(ctx, id) {
    return ctx.interfaces?.find(port => port.id === id);
  }

  function shellSettings(key, data, ctx) {
    const locked = ctx.connected || !ctx.editable;
    const config = data.settings;
    if (key === 'telnet') {
      return settingInput('host', '主机地址', config.host, ctx, 'maxlength="100"') +
        settingInput('port', 'TCP 端口', config.port, ctx, 'maxlength="5" inputmode="numeric"');
    }
    if (key === 'rtt') {
      return settingInput('probe', '探针序列号', config.probe, ctx, 'maxlength="24" inputmode="numeric" placeholder="自动选择"') +
        settingInput('rttChannel', 'RTT 通道', config.rttChannel, ctx, 'maxlength="2" inputmode="numeric"');
    }
    return settingInput('com', '串口设备', config.com, ctx, 'maxlength="8" placeholder="COM3"') +
      (key === 'uart'
        ? select('baud', '波特率', baudRates.map(rate => [rate, rate]), config.baud, ctx, {disabled: locked, setting: true})
        : '');
  }

  function validCOM(com) {
    return /^COM[1-9]\d{0,2}$/i.test(com.trim());
  }

  function validateShell(key, data, ctx) {
    const config = data.settings;
    if (key === 'uart' && findPort(ctx, 'uart')?.enabled === false) return '调试串口已在当前控制器停用。';
    if (key === 'telnet') {
      const host = config.host.trim();
      const port = Number(config.port);
      if (!/^[A-Za-z0-9](?:[A-Za-z0-9.-]{0,98}[A-Za-z0-9])?$/.test(host) || !/^\d{1,5}$/.test(config.port) ||
          port < 1 || port > 65535) return '请输入有效的主机地址和 TCP 端口。';
    } else if (key === 'rtt') {
      if (!/^\d{0,24}$/.test(config.probe.trim()) || !/^\d{1,2}$/.test(config.rttChannel) ||
          Number(config.rttChannel) > 15) return '请检查探针序列号和 RTT 通道（0–15）。';
    } else if (!validCOM(config.com)) return '请输入有效的 COM 端口，例如 COM3。';
    return '';
  }

  function shellResponse(command, key, ctx) {
    switch (command) {
      case 'help':
        return commands.map(([name, description]) => `${name.padEnd(10)}  ${window.PrototypeLocale?.translate(description, ctx.lang) ?? description}`).join('\n');
      case 'info':
        return `controller=${ctx.device?.id ?? 'SIM'}  board=KZB-F407  transport=${transportName(shellTransports, key)}`;
      case 'health':
        return `health=${deviceStates[ctx.device?.status] ?? 'ONLINE'}  source=prototype`;
      case 'status':
        return 'session=CONNECTED  command_mode=READ_ONLY';
      case 'logs.tail':
        return 'BOOT_OK\nCONFIG_LOADED\nSESSION_ESTABLISHED';
    }
  }

  function executeShell(str, data, key, ctx) {
    const command = str.trim();
    if (!command || !ctx.connected || !ctx.editable) return;
    if (data.history.at(-1) !== command) {
      data.history.push(command);
      if (data.history.length > 40) data.history.shift();
    }
    data.cursor = data.history.length;
    data.historyDraft = '';
    data.draft = '';
    addRow(data, 'command', ctx, {text: command});
    if (commandNames.has(command)) addRow(data, 'rx', ctx, {text: shellResponse(command, key, ctx)});
    else addRow(data, 'error', ctx, {text: '此命令不在只读诊断列表中。请输入 help。'});
    ctx.rerender();
    document.querySelector('[data-shell-command]')?.focus({preventScroll: true});
  }

  function shellRender(key, data, ctx) {
    const canRun = ctx.connected && ctx.editable;
    const connection = transportName(shellTransports, key);
    return `<div class="dbg-console-layout"><section class="dbg-card">
      <div class="dbg-console-head"><h2>Shell 控制台</h2><div class="dbg-actions">
        <input type="search" data-shell-search value="${ctx.esc(data.search)}"
          placeholder="查找输出" aria-label="查找输出" maxlength="100">
        ${button('export', '导出日志', ctx, {disabled: !data.rows.length})}
        ${button('clear', '清屏', ctx, {disabled: !data.rows.length})}</div></div>
      <div class="dbg-terminal">
        <div class="dbg-console-caption"><span>${ctx.esc(connection)} <span aria-hidden="true">·</span> ${ctx.esc(ctx.device?.id ?? '—')}</span><span>只读诊断</span></div>
        <div class="dbg-log dbg-console-output" data-debug-output role="log" aria-label="Shell 输出" tabindex="0">${rowsMarkup(data, ctx)}
          <p class="dbg-empty" data-shell-no-match hidden>未找到匹配输出。</p></div>
        <form class="dbg-console-form" data-shell-form><span aria-hidden="true">›</span>
          <input data-shell-command data-console-input type="text" value="${ctx.esc(data.draft)}" aria-label="诊断命令"
            placeholder="输入诊断命令" maxlength="128" autocomplete="off" spellcheck="false"${canRun ? '' : ' disabled'}>
          <button type="submit" class="btn primary"${canRun ? '' : ' disabled'}>执行</button>
        </form>
      </div>
      <div class="dbg-meta dbg-shortcuts"><span><kbd>↑</kbd> <kbd>↓</kbd> 命令历史</span><span><kbd>Tab</kbd> 自动补全</span><span><kbd>Ctrl</kbd> + <kbd>L</kbd> 清屏</span></div>
      </section>
      <aside class="dbg-card dbg-command-panel">
        <h2>诊断命令</h2>
        <div class="dbg-command-list">${commands.map(([command, text]) => `<button type="button" class="dbg-command"
           data-shell-shortcut="${command}"${canRun ? '' : ' disabled'}><code>${command}</code><span>${ctx.esc(text)}</span></button>`).join('')}</div>
      </aside>
    </div>`;
  }

  function bindShell(root, key, data, ctx) {
    root.addEventListener('input', event => {
      consoleOptions(event, data);
      if (event.target.hasAttribute('data-shell-search') && !event.isComposing) {
        data.search = event.target.value;
        findOutput(root, data.search);
      }
    });
    root.addEventListener('change', event => consoleOptions(event, data));
    root.addEventListener('submit', event => {
      if (!event.target.matches('[data-shell-form]')) return;
      event.preventDefault();
      executeShell(event.target.querySelector('[data-shell-command]').value, data, key, ctx);
    });
    root.addEventListener('click', event => {
      const control = event.target.closest('button');
      if (!control || control.disabled) return;
      if (control.dataset.shellShortcut) return executeShell(control.dataset.shellShortcut, data, key, ctx);
      if (control.dataset.consoleAction === 'clear') {
        data.rows = [];
        ctx.rerender();
      }
      if (control.dataset.consoleAction === 'export') exportLog(data, 'Shell-' + key, ctx);
    });
    root.addEventListener('keydown', event => {
      if (!event.target.matches('[data-shell-command]') || event.isComposing || event.keyCode === 229) return;
      const command = event.target;
      if (['ArrowUp', 'ArrowDown'].includes(event.key) && data.history.length) {
        event.preventDefault();
        if (data.cursor === data.history.length) data.historyDraft = command.value;
        data.cursor = Math.max(0, Math.min(data.history.length, data.cursor + (event.key === 'ArrowUp' ? -1 : 1)));
        command.value = data.history[data.cursor] ?? data.historyDraft;
        data.draft = command.value;
      } else if (!event.shiftKey && event.key === 'Tab' && command.value.trim()) {
        const prefix = command.value.trim();
        const matching = commands.map(([word]) => word).filter(word => word.startsWith(prefix));
        if (matching.length === 1 && matching[0] !== command.value) {
          event.preventDefault();
          command.value = matching[0];
          data.draft = command.value;
        }
      } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'l') {
        event.preventDefault();
        data.rows = [];
        ctx.rerender();
        document.querySelector('[data-shell-command]')?.focus({preventScroll: true});
      }
    });
    findOutput(root, data.search);
    if (!data.search) showTail(root);
  }

  function serialSettings(_key, data, ctx) {
    const disabled = ctx.connected || !ctx.editable, setting = true;
    const config = data.settings;
    const values = list => list.map(key => [key, key]);
    return settingInput('com', '串口设备', config.com, ctx, 'maxlength="8" placeholder="COM3"') +
      select('baud', '波特率', values(baudRates), config.baud, ctx, {disabled, setting}) +
      select('dataBits', '数据位', values(['7', '8']), config.dataBits, ctx, {disabled, setting}) +
      select('stopBits', '停止位', values(['1', '2']), config.stopBits, ctx, {disabled, setting}) +
      select('parity', '校验位', [['none', '无'], ['odd', '奇校验'], ['even', '偶校验']], config.parity, ctx, {disabled, setting});
  }

  function validateSerial(key, data, ctx) {
    const port = findPort(ctx, key === 'debug-uart' ? 'uart' : key);
    if (!ctx.bench && port?.enabled === false) return '此接口已在当前控制器停用。';
    return validCOM(data.settings.com) ? '' : '请输入有效的 COM 端口，例如 COM3。';
  }

  function parsePayload(source, format, ending = 'none') {
    if (format === 'text') return Array.from(utf8.encode(source + (suffixes[ending] ?? '')));
    const tokens = source.trim().split(/\s+/);
    if (tokens.some(token => !/^(?:[0-9a-f]{2})+$/i.test(token))) return null;
    return tokens.flatMap(token => token.match(/../g).map(byte => Number.parseInt(byte, 16)));
  }

  function serialRender(key, data, ctx) {
    const canReceive = ctx.connected && ctx.editable;
    const canSend = canReceive && ctx.bench && !ctx.maintenanceBusy;
    const log = transportName(serialTransports, key);
    const port = findPort(ctx, key === 'debug-uart' ? 'uart' : key);
    const {rxFormat, txFormat, ending} = data;
    return `<section class="dbg-card">
      <div class="dbg-console-head"><h2>串口收发</h2><div class="dbg-actions">
        ${button('receive', '模拟接收', ctx, {disabled: !canReceive})}
        ${button('export', '导出日志', ctx, {disabled: !data.rows.length})}
        ${button('clear', '清屏', ctx, {disabled: !data.rows.length})}
      </div></div>
      <div class="dbg-fields">
        ${select('rxFormat', '接收格式', byteModes, rxFormat, ctx)}
        ${canSend ? select('txFormat', '发送格式', byteModes, txFormat, ctx) +
          select('ending', '行尾', lineEndings, ending, ctx, {disabled: txFormat === 'hex'}) : ''}
      </div>
      <div class="dbg-terminal">
        <div class="dbg-console-caption"><span>${ctx.esc(log)}${port?.pins ? ' · ' + ctx.esc(port.pins) : ''}</span>
          <span>RX <b>${data.rxBytes}</b> B <span aria-hidden="true">·</span> TX <b>${data.txBytes}</b> B</span></div>
        <div class="dbg-log dbg-console-output" data-debug-output role="log" aria-label="串口输出" tabindex="0">${rowsMarkup(data, ctx, rxFormat)}</div>
        ${canSend ? `<form class="dbg-console-form" data-serial-form><span aria-hidden="true">›</span>
          <input data-console-input name="payload" type="text" value="${ctx.esc(data.draft)}" maxlength="768" aria-label="回环数据"
            placeholder="${txFormat === 'hex' ? '01 02 A0' : '输入文本'}" autocomplete="off" spellcheck="false">
          <button type="submit" class="btn primary">发送回环</button></form>` : ''}
      </div>
      ${canSend ? '<p class="dbg-meta">本地回环将发送的数据原样记录为接收。</p>' : ''}
    </section>`;
  }

  function addSerial(data, direction, bytes, ctx) {
    data[direction === 'tx' ? 'txBytes' : 'rxBytes'] += bytes.length;
    addRow(data, direction, ctx, {bytes});
  }

  function bindSerial(root, key, data, ctx) {
    root.addEventListener('input', event => consoleOptions(event, data));
    root.addEventListener('change', event => {
      consoleOptions(event, data);
      const option = event.target.dataset.consoleOption;
      if (!option) return;
      data[option] = event.target.value;
      if (option !== 'ending') {
        ctx.rerender();
        document.querySelector('[data-console-option="' + option + '"]')?.focus({preventScroll: true});
      }
    });
    root.addEventListener('submit', event => {
      if (!event.target.matches('[data-serial-form]')) return;
      event.preventDefault();
      if (!ctx.connected || !ctx.editable || !ctx.bench || ctx.maintenanceBusy) return;
      const source = event.target.elements.payload.value;
      if (!source.trim()) return;
      const bytes = parsePayload(source, data.txFormat, data.ending);
      if (!bytes || !bytes.length || bytes.length > maxBytes) {
        ctx.notify('请输入 1–256 字节。HEX 格式使用成对的十六进制数字。');
        return;
      }
      addSerial(data, 'tx', bytes, ctx);
      addSerial(data, 'rx', bytes, ctx);
      data.draft = '';
      ctx.rerender();
      document.querySelector('[data-serial-form] input')?.focus({preventScroll: true});
    });
    root.addEventListener('click', event => {
      const control = event.target.closest('[data-console-action]');
      if (!control || control.disabled) return;
      switch (control.dataset.consoleAction) {
        case 'clear':
          data.rows = [];
          ctx.rerender();
          break;
        case 'export':
          exportLog(data, 'Serial-' + key, ctx, data.rxFormat);
          break;
        case 'receive': {
          if (!ctx.connected || !ctx.editable) return;
          const sample = utf8.encode(`SIM ${key.toUpperCase()} · ${data.sampleNumber++}\r\n`);
          addSerial(data, 'rx', Array.from(sample), ctx);
          ctx.rerender();
          document.querySelector('[data-console-action=receive]')?.focus({preventScroll: true});
          break;
        }
      }
    });
    showTail(root);
  }

  window.PrototypeDebugPanes ??= {};
  Object.assign(window.PrototypeDebugPanes, {
    shell: {
      title: 'Shell', transports: shellTransports,
      create(key, ctx) {
        const endpoint = findPort(ctx, 'lan8720a')?.address ?? ctx.device?.ip ?? '192.0.2.20';
        return {...terminalState({host: endpoint, port: '23', probe: '', rttChannel: '0', com: key === 'cdc' ? 'COM4' : 'COM3', baud: '115200'}),
          history: [], cursor: 0, historyDraft: '', search: ''};
      },
      settings: shellSettings, render: shellRender, bind: bindShell, validate: validateShell,
      onConnect(key, data, ctx) { addRow(data, 'system', ctx, {text: '已连接本地模拟会话。'}); }
    },
    serial: {
      title: '串口', transports: serialTransports,
      create(key) {
        const com = {rs485a: 'COM5', rs485b: 'COM6', 'debug-uart': 'COM3'}[key];
        return {...terminalState({com, baud: key === 'debug-uart' ? '115200' : '19200', dataBits: '8', stopBits: '1', parity: 'none'}),
          rxFormat: 'text', txFormat: 'text', ending: 'none', rxBytes: 0, txBytes: 0, sampleNumber: 1};
      },
      settings: serialSettings, render: serialRender, bind: bindSerial, validate: validateSerial,
      onConnect(key, data, ctx) { addRow(data, 'system', ctx, {text: '已连接本地模拟会话。'}); }
    }
  });
})();
