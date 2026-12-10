(function serviceWorkbench() {
  'use strict';
  // The compact article index below is sourced from the six desktop/help catalogs.
  const manuals = {
  "articles": [
    [
      "activation",
      true,
      [
        "license",
        "activation",
        "offline",
        "签名",
        "лицензия",
        "lizenz",
        "licence",
        "licencia"
      ],
      [
        "portal.activation",
        "activation",
        "E_AUTH_REQUIRED"
      ]
    ],
    [
      "license_recovery",
      true,
      [
        "rollback",
        "D30",
        "wrap-up",
        "TIME_SUSPECT",
        "clock",
        "时钟回拨",
        "откат",
        "Rückstellung"
      ],
      [
        "portal.time_recovery",
        "time_recovery",
        "E_LICENSE"
      ]
    ],
    [
      "admin_recovery",
      true,
      [
        "admin",
        "password",
        "recovery",
        "管理员恢复",
        "администратор",
        "Notfallwiederherstellung"
      ],
      [
        "portal.admin_recovery",
        "admin_recovery",
        "V39"
      ]
    ],
    [
      "language_help",
      true,
      [
        "zh-CN",
        "en",
        "ru",
        "de",
        "fr",
        "es",
        "translation",
        "F1",
        "语言",
        "язык",
        "Sprache"
      ],
      [
        "portal.language",
        "language",
        "F1"
      ]
    ],
    [
      "troubleshooting_errors",
      true,
      [
        "error",
        "wireCode",
        "troubleshoot",
        "错误码",
        "ошибка",
        "Fehlercode",
        "dépannage"
      ],
      [
        "help.troubleshooter",
        "E_FORBIDDEN",
        "E_REPLAY",
        "E_ID_MISMATCH",
        "E_DEPENDENCY"
      ]
    ],
    [
      "version_compat_notices",
      true,
      [
        "version",
        "compatibility",
        "Windows",
        "Linux",
        "macOS",
        "deployable",
        "兼容",
        "совместимость",
        "Kompatibilität"
      ],
      [
        "help.compat",
        "E_VERSION",
        "E_UNIT",
        "E_NOT_SUPPORTED"
      ]
    ],
    [
      "monitor_time",
      false,
      [
        "UNSYNC",
        "HOLDOVER",
        "CUSTOMER",
        "HOST",
        "OFFLINE_CACHED",
        "监控",
        "без батареи"
      ],
      [
        "ops.monitor",
        "E_DISCONNECTED",
        "battery_less_time"
      ]
    ],
    [
      "control_bottles",
      false,
      [
        "txId",
        "GET_OPERATION",
        "bottle1",
        "bottle2",
        "control",
        "气瓶",
        "баллон",
        "Flasche"
      ],
      [
        "ops.control",
        "E_TIMEOUT",
        "E_AUTOMATIC_FIRE_PRIORITY",
        "E_BOTTLE_GENERATION",
        "E_MAINTENANCE_CHECK",
        "E_CONFLICT",
        "E_BUSY",
        "E_EXPIRED",
        "E_SESSION_EXPIRED",
        "E_STATE_CHANGED",
        "E_RESULT_UNKNOWN",
        "CONTROL_EXECUTE",
        "COMMIT_BOTTLE_REPLACEMENT"
      ]
    ],
    [
      "config_jsonc_workflow",
      false,
      [
        "JSONC",
        "WF01",
        "workflow",
        "samplePeriodMs",
        "配置",
        "конфигурация",
        "Vorlage"
      ],
      [
        "studio.editor",
        "/roles/0/config/parameters/samplePeriodMs",
        "E_PARSE",
        "E_RANGE",
        "E_BUDGET"
      ]
    ],
    [
      "upgrade_recovery",
      false,
      [
        "FIRMWARE_UPDATE",
        "PAUSED_FIRE",
        "PENDING_INSTALL",
        "MCUboot",
        "升级",
        "обновление"
      ],
      [
        "ops.upgrade",
        "E_INTERLOCK",
        "E_HASH",
        "E_OFFSET",
        "E_LENGTH",
        "E_ROLLBACK",
        "E_STORAGE",
        "E_STORAGE_IO",
        "E_INTEGRITY",
        "BEGIN_UPDATE"
      ]
    ],
    [
      "logs_audit",
      false,
      [
        "CSV",
        "JSONL",
        "SHA-256",
        "formula injection",
        "unknown time",
        "日志",
        "журнал"
      ],
      [
        "ops.logs",
        "E_SNAPSHOT_EXPIRED",
        "OPEN_LOG_SNAPSHOT"
      ]
    ],
    [
      "terminal_can_proxy",
      false,
      [
        "telnet",
        "serial",
        "USBCAN-2E-U",
        "D34",
        "D51",
        "ISOLATED_BENCH",
        "终端",
        "CAN"
      ],
      [
        "ops.terminal",
        "E_ENVIRONMENT",
        "E_CAPABILITY",
        "E_PARTIAL_TX_FAILURE",
        "E_SOURCE_FILTER",
        "E_DUPLICATE",
        "E_STALE",
        "bench.can_inject"
      ]
    ]
  ],
  "zh-CN": [
    [
      "离线许可激活与换机规则 (D28/D29/D48)",
      "本工作站完全离线运行。未授权状态下仅开放激活、语言切换、离线恢复与基础帮助；普通网卡变更存在测试容差，更换主板/整机须由发行方重绑重签并登记旧许可撤销。"
    ],
    [
      "许可到期 D30 收尾与时钟回拨恢复 (D30/D49)",
      "许可过期或触发 TIME_SUSPECT 时立即禁止新业务，但允许依据 D30 规则对已提交过的 transaction_id 调用 GET_OPERATION 完成核对，板端自主灭火不受上位机许可影响；时间恢复凭据由发行方按请求签名签发。"
    ],
    [
      "最后管理员一次性离线恢复 (D50/V39)",
      "导出绑定 machineId、installationId 与当前 accountDbGeneration 的一次性请求码，由发行方签发恢复文件并原子消费。账号恢复绝不授予缺失的 License。"
    ],
    [
      "六语实时切换与原始协议保留规则 (D07/V22)",
      "界面完整支持中文、英语、俄语、德语、法语、西班牙语；原始命令字（如 CONTROL_EXECUTE）、JSON 键与协议小数格式固定按 C 区域 '.' 格式化，不随界面语言逗号本地化。"
    ],
    [
      "管理错误码与故障排查手册 (33 项板端 + 桌面域)",
      "每条板端错误码对应独立说明、可能原因、可否按同 transaction_id 安全重试，以及建议现场核对措施。"
    ],
    [
      "版本兼容矩阵、平台覆盖与第三方声明 (V21/D08/G5)",
      "Windows 10 x64 已完成离线自含包独立构建与离屏实测；Windows 11、Ubuntu 22.04/24.04 x64 与 macOS Apple Silicon 维持“未实测、用户豁免”记录；7 项客户 G5 单位/ICD/真值表继续隔离。"
    ],
    [
      "车队监控、告警确认与无电池时间同步 (R16/V37)",
      "掉线转 OFFLINE_CACHED 保留最后有效气瓶与状态字段；无电池板卡冷启动为 UNSYNC，优先级 CUSTOMER > HOST，断源进入 HOLDOVER 超限回退 UNSYNC。"
    ],
    [
      "远控幂等收敛、自动火警优先与气瓶更换 (V16/V33/V34)",
      "ACK 丢失返回 E_TIMEOUT 时须用原 txId 查 GET_OPERATION 收敛，严禁重新发新动作；自动火警激活时停止/旁路强制失败；单人换瓶两阶段检查反馈并递增 bottle_generation。"
    ],
    [
      "JSONC 保注释双向编辑与工作流仿真 (V14/V16/V35)",
      "结构化表单编辑保留原 JSONC 注释与排版；源码出错时在精确行列提示且不覆盖有效表单；点击发布生成标准 JSON 与一致 runtimeHash。"
    ],
    [
      "受控固件升级、火警暂停续传与断电原子恢复 (V08/V29/V38)",
      "必须先进入 FIRMWARE_UPDATE 维护上下文；校验 security_counter 防降级与板型签名；升级中遇火警立刻转 PAUSED_FIRE 保留已落盘 offset，火警清除后重新授权续传至 PENDING_INSTALL。"
    ],
    [
      "不可变分片日志快照、未知时间筛选与安全 CSV 导出 (R19/V25)",
      "通过 OPEN_LOG_SNAPSHOT 锁定可读区段并核对逐片 SHA-256 与 128 B 记录 CRC32；支持勾选包含冷启动 UNSYNC 无 UTC 记录；CSV 自动对 '= + - @' 开头单元前置单引号防注入。"
    ],
    [
      "D34 只读 Telnet / 串口 / Windows CAN 代理终端 (D34/D51/V13)",
      "Telnet 严格限定 info/health/status/logs.tail 只读白名单；PRODUCTION 下严禁 raw CAN 与 bench 注入；Windows USBCAN-2E-U 代理实行多读者 + 单写者租约与断线自动停发。"
    ]
  ],
  "en": [
    [
      "Offline License Activation & Rebinding (D28/D29/D48)",
      "Runs 100% offline. Before licensing only activation, language, recovery and basic help are unlocked. Ordinary NIC changes obey tolerance; motherboard changes require issuer re-signing and revocation tracking."
    ],
    [
      "License Expiry Wrap-Up (D30) & Clock Rollback Recovery (D49)",
      "Expiration or TIME_SUSPECT blocks new business actions while allowing D30 query wrap-up for previously submitted transaction IDs. Board autonomous protection continues unaffected. Signed clock recovery tokens do not extend notAfter."
    ],
    [
      "Last-Administrator One-Time Offline Recovery (D50/V39)",
      "Generates a single-use request bound to machineId, installationId and accountDbGeneration. Recovery resets account lock atomically and never bypasses missing License."
    ],
    [
      "Six-Language Live Switching & Raw Protocol Token Rule (D07/V22)",
      "Supports zh-CN, en, ru, de, fr, es. Raw command identifiers, JSON keys and protocol decimal values remain locale-invariant (dot separator)."
    ],
    [
      "Management Error Code & Troubleshooting Manual",
      "Every wire error code includes summary, root cause, safe retryability (preserving txId), and recommended operator recovery steps."
    ],
    [
      "Version Compatibility Matrix, Platform Status & Notices (V21/D08/G5)",
      "Windows 10 x64 standalone package verified in clean PATH; Windows 11, Ubuntu 22.04/24.04 x64 and macOS Apple Silicon remain user-waived at G0. Seven G5 customer items remain isolated."
    ],
    [
      "Fleet Monitoring, Alarm Ack & Battery-less Time Sync (R16/V37)",
      "Offline disconnects display OFFLINE_CACHED preserving last known bottle states without zeroing; battery-less boards boot UNSYNC and prioritize CUSTOMER over HOST."
    ],
    [
      "Remote Control Convergence, Fire Priority & Bottle Lifecycle (V16/V33/V34)",
      "On ACK timeout resolve via GET_OPERATION with the same txId. Active automatic fire rejects remote stop/reset/bypass. Bottle replacement advances bottle_generation and isolates stale async events."
    ],
    [
      "Comment-Preserving JSONC Bidirectional Editing & Workflow Sim (V14/V16/V35)",
      "Structured form edits preserve JSONC comments; invalid raw syntax marks line/column diagnostics without overwriting valid form values."
    ],
    [
      "Controlled Firmware Upgrade, Fire Pause Resume & Recovery (V08/V29/V38)",
      "Requires FIRMWARE_UPDATE context, anti-rollback counter, valid boardId and signature. Automatic fire pauses transfer at PAUSED_FIRE preserving persisted_offset cleanly."
    ],
    [
      "Immutable Log Snapshots, Unknown-Time Filter & Safe CSV Export (R19/V25)",
      "Verifies per-chunk SHA-256 & 128B record CRC32; includeUnknownTime controls cold-start UNSYNC rows; CSV neutralizes '= + - @' formula prefixes."
    ],
    [
      "D34 Read-Only Telnet, Serial & Windows CAN Proxy Terminal (D34/D51/V13)",
      "Telnet strictly restricts commands to info/health/status/logs.tail. Production blocks raw/bench CAN injection; USBCAN-2E-U enforces single-writer leases and stops periodic TX immediately on disconnect."
    ]
  ],
  "ru": [
    [
      "Активация автономной лицензии и перенос (D28/D29/D48)",
      "Система полностью автономна. До активации открыты только активация, язык, восстановление и базовая справка."
    ],
    [
      "Завершение транзакций D30 и восстановление после сбоя часов (D49)",
      "При истечении лицензии новые операции запрещены, но разрешён запрос статуса уже отправленных транзакций по правилу D30."
    ],
    [
      "Восстановление последнего администратора (D50/V39)",
      "Формирует одноразовый запрос с привязкой к машине и поколению базы. Восстановление учётной записи не заменяет лицензию."
    ],
    [
      "Переключение шести языков и неизменность токенов протокола (D07/V22)",
      "Поддерживаются 6 языков. Имена команд протокола и JSON-числа всегда используют точку в качестве разделителя."
    ],
    [
      "Справочник кодов ошибок управления и диагностики",
      "Каждый код ошибки содержит описание причины, допустимость повтора и рекомендации оператору."
    ],
    [
      "Матрица совместимости версий, платформ и уведомления (V21/D08/G5)",
      "Пакет для Windows 10 x64 проверен автономно; прочие целевые ОС имеют статус освобождения G0."
    ],
    [
      "Мониторинг, квитирование тревог и часы без батареи (R16/V37)",
      "При отключении отображается кэш OFFLINE_CACHED без обнуления; приоритет синхронизации: CUSTOMER > HOST."
    ],
    [
      "Управление, сверка операций, приоритет пожара и баллоны (V16/V33/V34)",
      "При потере ACK используйте GET_OPERATION с тем же txId. Замена баллона увеличивает счётчик поколения."
    ],
    [
      "Двустороннее редактирование JSONC и симуляция процессов (V14/V16/V35)",
      "Редактирование сохраняет комментарии JSONC и проверяет бюджеты перед публикацией."
    ],
    [
      "Обновление прошивки, пауза по пожару и восстановление (V08/V29/V38)",
      "Требуется окно FIRMWARE_UPDATE; при пожаре передача останавливается в PAUSED_FIRE с сохранением смещения."
    ],
    [
      "Снимки журналов, фильтр неизвестного времени и безопасный CSV (R19/V25)",
      "Проверяется SHA-256 каждого фрагмента и CRC32 записей; экспорт CSV нейтрализует формулы."
    ],
    [
      "Терминал Telnet D34, Serial и прокси Windows CAN (D34/D51/V13)",
      "Telnet разрешает только команды чтения; в PRODUCTION инъекция CAN заблокирована."
    ]
  ],
  "de": [
    [
      "Offline-Lizenzaktivierung und Gerätewechsel (D28/D29/D48)",
      "Vollständiger Offline-Betrieb. Ohne gültige Lizenz stehen ausschließlich Aktivierung, Sprache, Wiederherstellung und Basishilfe offen."
    ],
    [
      "Lizenzablauf-Abschluss (D30) und Zeitrückstellungs-Wiederherstellung (D49)",
      "Nach Ablauf oder Zeitrückstellung bleiben neue Vorgänge gesperrt; bereits übermittelte Transaktionen dürfen gemäß D30 abgefragt werden."
    ],
    [
      "Einmalige Wiederherstellung des letzten Administrators (D50/V39)",
      "Erzeugt eine einmalige, maschinengebundene Anfrage. Kontowiederherstellung ersetzt niemals eine fehlende Lizenz."
    ],
    [
      "Sechssprachige Umschaltung und unveränderte Protokoll-Tokens (D07/V22)",
      "Unterstützt 6 Sprachen. Rohe Befehlsnamen und JSON-/Protokollzahlen bleiben stets sprachunabhängig (Punkt als Dezimaltrennzeichen)."
    ],
    [
      "Handbuch der Verwaltungsfehlercodes und Fehlerbehebung",
      "Jeder Fehlercode bietet Zusammenfassung, Ursache, Wiederholbarkeit (mit gleicher txId) und konkrete Handlungsanweisung."
    ],
    [
      "Versionskompatibilität, Plattformstatus und Hinweise (V21/D08/G5)",
      "Windows 10 x64 Paket unter sauberem PATH geprüft; Windows 11, Ubuntu 22.04/24.04 x64 und macOS Apple Silicon behalten den Status 'Benutzer-Ausnahme G0'."
    ],
    [
      "Flottenüberwachung, Alarmquittierung und batterielose Uhrzeit (R16/V37)",
      "Bei Verbindungsabbruch bleibt OFFLINE_CACHED mit letzten bekannten Werten erhalten; Zeitpriorität CUSTOMER vor HOST."
    ],
    [
      "Steuerungskonvergenz, Brandpriorität und Flaschenwartung (V16/V33/V34)",
      "Bei ACK-Verlust stets GET_OPERATION mit derselben txId nutzen. Flaschentausch erhöht bottle_generation."
    ],
    [
      "Kommentarerhaltende JSONC-Bearbeitung und Workflow-Simulation (V14/V16/V35)",
      "Formularänderungen erhalten JSONC-Kommentare; fehlerhafte Syntax überschreibt keine gültigen Felder."
    ],
    [
      "Gesteuerte Firmware-Aktualisierung und Ausfallsicherheit (V08/V29/V38)",
      "Erfordert Wartungskontext FIRMWARE_UPDATE; ein Brandalarm pausiert unter Erhalt von persisted_offset in PAUSED_FIRE."
    ],
    [
      "Unveränderliche Protokollschnappschüsse und sicherer CSV-Export (R19/V25)",
      "Prüft Block-SHA-256 und 128B-CRC32; CSV schützt automatisch vor Formelinjektionen ('= + - @')."
    ],
    [
      "D34-Nur-Lese-Telnet, Seriell & Windows-CAN-Proxy (D34/D51/V13)",
      "Telnet erlaubt nur info/health/status/logs.tail; im Produktivbetrieb bleibt rohe CAN-Injektion gesperrt."
    ]
  ],
  "fr": [
    [
      "Activation de licence hors ligne et transfert (D28/D29/D48)",
      "Fonctionnement 100 % hors ligne. Avant activation, seuls l'activation, la langue, la récupération et l'aide de base sont ouverts."
    ],
    [
      "Clôture D30 et récupération d'horloge (D49)",
      "À l'expiration ou détection de recul, les nouvelles actions sont bloquées mais les transactions déjà soumises restent consultables sous D30."
    ],
    [
      "Récupération unique du dernier administrateur (D50/V39)",
      "Génère une demande unique liée à la machine et à la génération de base. Ne débloque pas les modules sans licence."
    ],
    [
      "Changement de langue en direct et conservation des jetons bruts (D07/V22)",
      "Prend en charge 6 langues. Les noms bruts de commandes et les nombres protocole/JSON restent invariants."
    ],
    [
      "Manuel des codes d'erreur de gestion et diagnostic",
      "Chaque code d'erreur fournit cause, possibilité de réessai idempotent et action recommandée."
    ],
    [
      "Matrice de compatibilité, plateformes et notices tierces (V21/D08/G5)",
      "Paquet autonome Windows 10 x64 vérifié ; Windows 11, Ubuntu et macOS Apple Silicon restent exemptés au jalon G0."
    ],
    [
      "Surveillance de flotte, acquittement et horloge sans pile (R16/V37)",
      "En cas de coupure, OFFLINE_CACHED préserve les dernières valeurs ; priorité temporelle CUSTOMER > HOST."
    ],
    [
      "Contrôle distant, priorité incendie et cycle bouteilles (V16/V33/V34)",
      "En cas de perte ACK, appelez GET_OPERATION avec le même txId. Le remplacement incrémente la génération."
    ],
    [
      "Édition JSONC bidirectionnelle et simulation de flux (V14/V16/V35)",
      "L'édition conserve les commentaires JSONC et les positions source tout en validant le schéma."
    ],
    [
      "Mise à niveau contrôlée, reprise et récupération (V08/V29/V38)",
      "Nécessite FIRMWARE_UPDATE ; un incendie suspend l'envoi à PAUSED_FIRE en conservant l'offset persistant."
    ],
    [
      "Instantanés immuables, filtre horaire et export CSV sûr (R19/V25)",
      "Vérifie SHA-256 par bloc et CRC32 ; l'export CSV neutralise les préfixes de formule '= + - @'."
    ],
    [
      "Terminal Telnet D34, Série et proxy Windows CAN (D34/D51/V13)",
      "Telnet limite aux commandes lecture seule ; le proxy CAN impose un bail d'écriture unique."
    ]
  ],
  "es": [
    [
      "Activación de licencia sin conexión y cambio de equipo (D28/D29/D48)",
      "Funciona 100 % sin conexión. Sin licencia solo están disponibles activación, idioma, recuperación y ayuda básica."
    ],
    [
      "Cierre de transacciones D30 y recuperación de reloj (D49)",
      "Al vencer la licencia se bloquean nuevas acciones, pero las transacciones previas pueden consultarse según D30."
    ],
    [
      "Recuperación única del último administrador (D50/V39)",
      "Genera solicitud única vinculada al equipo. Recuperar administrador no omite el requisito de licencia."
    ],
    [
      "Cambio de idioma en vivo y preservación de tokens de protocolo (D07/V22)",
      "Soporta 6 idiomas. Los tokens de protocolo y decimales JSON mantienen siempre el punto invariante."
    ],
    [
      "Manual de códigos de error y solución de problemas",
      "Cada código incluye resumen, causa probable, reintentabilidad idempotente y acción recomendada."
    ],
    [
      "Matriz de compatibilidad, plataformas y avisos (V21/D08/G5)",
      "Paquete independiente Windows 10 x64 verificado; Windows 11, Ubuntu y macOS Apple Silicon permanecen con exención de usuario G0."
    ],
    [
      "Monitoreo de flota, confirmación de alarmas y reloj sin batería (R16/V37)",
      "Al desconectarse, OFFLINE_CACHED conserva los últimos valores conocidos; prioridad horaria CUSTOMER > HOST."
    ],
    [
      "Control remoto, prioridad de incendio y ciclo de botellas (V16/V33/V34)",
      "Si se pierde ACK, resuelva con GET_OPERATION usando el mismo txId. El reemplazo incrementa la generación."
    ],
    [
      "Edición bidireccional JSONC y simulación de flujo (V14/V16/V35)",
      "La edición conserva los comentarios JSONC y valida el presupuesto estático antes de publicar."
    ],
    [
      "Actualización controlada de firmware y recuperación ante fallos (V08/V29/V38)",
      "Exige contexto FIRMWARE_UPDATE; un incendio pausa el envío en PAUSED_FIRE conservando persisted_offset."
    ],
    [
      "Instantáneas inmutables, filtro temporal y CSV seguro (R19/V25)",
      "Verifica SHA-256 y CRC32; el CSV neutraliza prefijos de fórmulas '= + - @'."
    ],
    [
      "Terminal Telnet D34, Serie y proxy CAN Windows (D34/D51/V13)",
      "Telnet restringe a solo lectura; el proxy CAN aplica arrendamiento único de escritura y paro automático."
    ]
  ]
};
  const auth=window.PrototypeAccounts;
  const roleNames=auth.roles;
  const glyphs = {
    terminal:'<path d="M4 5h16v14H4zM7 9l3 3-3 3m5 0h4"/>',
    book:'<path d="M3 4h6l3 2 3-2h6v14h-6l-3 2-3-2H3zM12 6v14"/>',
    key:'<circle cx="8" cy="9" r="4"/><path d="M11 12l8 8 2-2-2-2-2 1-1-2"/>',
    shield:'<path d="M12 2l8 3v6c0 5-4 9-8 11-4-2-8-6-8-11V5zM8 11l3 3 5-6"/>',
    users:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0112 0v2M15 5a3 3 0 010 6m2 3a5 5 0 014 5"/>',
    box:'<path d="M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10"/>',
    info:'<circle cx="12" cy="12" r="9"/><path d="M12 10v6m0-9v.5"/>',
    monitor:'<path d="M3 4h18v13H3zM8 21h8m-4-4v4"/>'
  };
  const h = str => String(str ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icon = name => `<span class="sv-ico" aria-hidden="true"><svg viewBox="0 0 24 24">${glyphs[name]||glyphs.info}</svg></span>`;
  const title = (name,label) => `<div class="sv-title">${icon(name)}<h3>${h(label)}</h3></div>`;
  const badge = (label,dim=false) => `<span class="sv-mark${dim?' dim':''}">${h(label)}</span>`;
  const btn = (act,label,{primary=false,disabled=false}={}) => `<button type="button" class="btn${primary?' primary':''}" data-sv="${h(act)}"${disabled?' disabled':''}>${h(label)}</button>`;
  const options = (items,selected) => Object.entries(items).map(([key,val])=>`<option value="${h(key)}"${key===selected?' selected':''}>${h(val)}</option>`).join('');
  const list = pairs => `<dl class="sv-list">${pairs.map(([a,b])=>`<div><dt>${h(a)}</dt><dd>${h(b)}</dd></div>`).join('')}</dl>`;
  const notice = text => `<div class="sv-alert">${icon('info')}<span>${h(text)}</span></div>`;
  function readStore(name,fallback) {try {const text = localStorage.getItem('firesystem.service.v1.'+name);return text ? JSON.parse(text) : fallback;} catch {return fallback;}}
  function persist(name,value) {try {localStorage.setItem('firesystem.service.v1.'+name,JSON.stringify(value));} catch { /* The current preview remains usable without persistent storage. */ }}
  let helpId='',helpQuery='',helpContext='',editor='',pendingSettings=null;
  let lastPage='',root,context;
  const files=window.PrototypeOfflineFiles;
  // Keep the native pickers outside the rerendered workspace so they can finish after a redraw.
  const requestInputs={
    license:document.getElementById('license-request-file'),
    recovery:document.getElementById('recovery-request-file')
  };
  let importedRequests={};
  const computerName=(['127.0.0.1','localhost'].includes(location.hostname)&&document.querySelector('meta[name="workstation-name"]')?.content)||'未获取电脑名称';
  const canIssue=()=>auth.can(auth.current()?.role,'issueFiles');
  const appProject = ctx => ctx.template.key;
  const canManage = ctx => ctx.signedIn&&ctx.licensed&&auth.can(auth.current()?.role,'accounts');
  function access(ctx) {
    editor='';pendingSettings=null;accountFilter='';importedRequests={};
    ctx.setAccess();
  }
  let revision=readStore('releaseReviews',{}),accountFilter='';
  function passwordField(label,name,autofill='new-password',required=true){
    return `<label class="sv-label">${h(label)}<input type="password" name="${name}" autocomplete="${autofill}" ${required?'required':''}></label>`;
  }
  function ownPasswordForm(actor){
    return `<form class="sv-form sv-dialog" data-sv-form="password"><h3>修改自己的密码</h3>
      ${list([['账号',actor.id],['角色',roleNames[actor.role]]])}
      ${passwordField('当前密码','current','current-password',false)}${passwordField('新密码','password')}${passwordField('确认新密码','confirm')}
      <div class="sv-actions"><button class="btn primary">保存新密码</button>${btn('cancel-account','取消')}</div></form>`;
  }
  function loginPage() {
    const switching=!!auth.current();
    return `<section class="sv-pane sv-section sv-login">
      <form class="sv-form" data-sv-form="login" aria-describedby="login-hint login-error">
      <label class="sv-label">账号<input name="account" autocomplete="username" autocapitalize="none" spellcheck="false" required autofocus></label>
      ${passwordField('密码','password','current-password',false)}
      <p id="login-hint" class="sv-detail">首次使用 admin 登录时，密码留空。</p>
      <p id="login-error" class="sv-login-error" role="alert"></p>
      <div class="sv-actions"><button class="btn primary">${switching?'切换账号':'登录'}</button>
      ${switching?'<button type="button" class="btn" data-go="settings-accounts">取消</button>':''}</div>
      </form></section>`;
  }
  const fileInput=kind=>`<input hidden type="file" data-sv-file="${kind}" accept=".json,application/json">`;
  function licenseIssueForm(validity){
    const {mode,years,notAfter}=validity;
    const byDate=mode==='date';
    const today=new Date();
    return `<form class="sv-form" data-sv-form="issue-license">
      <label class="sv-label">有效期<select name="mode">${options({years:'按年数',date:'按截止日期'},mode)}</select></label>
      <div data-license-term="years"${byDate?' hidden':''}>
        <label class="sv-label">有效年数<input type="number" name="years" min="1" max="${9999-today.getUTCFullYear()}" step="1" required value="${h(years)}"${byDate?' disabled':''}></label>
      </div>
      <div data-license-term="date"${byDate?'':' hidden'}>
        <label class="sv-label">截止日期（UTC）<input type="date" name="notAfter" min="${today.toISOString().slice(0,10)}" max="9999-12-31" required value="${h(notAfter)}"${byDate?'':' disabled'}></label>
      </div>
      <div class="sv-actions">${btn('import-license-request','导入请求文件')}<button type="submit" class="btn primary" data-sv="issue-license">导出许可文件</button></div>
    </form>`;
  }
  function issuerPanel(kind){
    if(!canIssue())return '';
    const {request,error,validity}=importedRequests[kind]||{};
    const license=kind==='license';
    const actions=license&&request?licenseIssueForm(validity):`<div class="sv-actions">${btn('import-'+kind+'-request','导入请求文件',{primary:!request})}
      ${btn('issue-'+kind,license?'导出许可文件':'导出恢复文件',{primary:!!request,disabled:!request})}</div>`;
    return `<section class="sv-pane sv-section">${title('shield',license?'签发许可文件':'签发恢复文件')}
      ${request?list([['目标电脑',request.computerName||'未获取电脑名称'],['请求编号',request.id]]):'<p class="sv-detail">先导入目标电脑导出的请求文件。</p>'}
      ${error?`<p class="sv-file-error" role="alert">${h(error)}</p>`:''}
      ${actions}</section>`;
  }
  function licensePage(ctx) {
    const eligible=!ctx.licensed||canManage(ctx);
    const manager=auth.can(auth.current()?.role,'accounts');
    const request=files.localRequest('license');
    const expiry=files.licenseStatus().notAfter;
    return `<div class="${canIssue()?'sv-grid sv-file-grid':'sv-section'}"><section class="sv-pane sv-section">${title('key','许可文件')}
      ${list([['电脑名称',computerName],['当前状态',ctx.licensed?'有效':'已失效'],...(expiry?[['有效期',expiry]]:[]),...(request?[['当前请求',request.id]]:[])])}
      ${fileInput('license')}<div class="sv-license-actions">${btn('request-license','导出请求文件',{primary:!request,disabled:!eligible})}
      ${btn('import-license','导入许可文件',{primary:!!request,disabled:!eligible})}${manager?btn('clear-license','清除许可',{disabled:!ctx.licensed}):''}</div>
      ${editor==='clear-license'&&manager&&ctx.licensed?`<div class="sv-dialog"><p>清除后，工作站将进入许可失效状态。重新启用需要申请新许可。</p><div class="sv-actions">${btn('confirm-clear-license','确认清除')}${btn('cancel-account','取消')}</div></div>`:''}
      ${!eligible?notice('许可有效时，由管理员或调试员管理许可文件。'):''}</section>${issuerPanel('license')}</div>`;
  }
  function recoveryPage(ctx) {
    const recovery=files.localRequest('recovery');
    return `<div class="${canIssue()?'sv-grid sv-file-grid':'sv-section'}"><section class="sv-pane sv-section">${title('key','管理员离线恢复')}
      ${list([['电脑名称',computerName],['账号库代次',String(auth.generation())],['当前请求',recovery?.id||'尚未生成']])}
      <div class="sv-actions">${btn('request-recovery','导出请求文件',{primary:!recovery})}${btn('import-recovery','导入恢复文件',{primary:!!recovery,disabled:!recovery})}</div>${fileInput('recovery')}</section>${issuerPanel('recovery')}</div>`;
  }
  function table(head,rows) {return `<div class="sv-table-wrap"><table class="sv-table"><thead><tr>${head.map(x=>`<th scope="col">${h(x)}</th>`).join('')}</tr></thead><tbody>${rows.map(cells=>`<tr>${cells.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;}
  function accountList() {
    const accounts=auth.list(),active=auth.current(),creating=editor==='@create';
    const editing=creating?{id:'',role:'operator',enabled:true}:accounts.find(a=>editor==='edit:'+a.id);
    const deleting=accounts.find(a=>editor==='delete:'+a.id);
    const rows=accounts.filter(a=>`${a.id} ${roleNames[a.role]}`.toLowerCase().includes(accountFilter.toLowerCase()));
    const form=editing?.id===active.id?ownPasswordForm(active):editing?`<form class="sv-dialog" data-sv-form="account"><h3>${creating?'新增本机账号':'编辑本机账号'}</h3><div class="sv-grid">
      <label class="sv-label">账号<input name="account" autocomplete="off" required maxlength="32" value="${h(editing.id)}" ${creating?'':'readonly'}></label>
      <label class="sv-label">角色<select name="role">${options(auth.managedRoles,editing.role)}</select></label>
      ${creating||editing.pending?passwordField(creating?'密码（可留空）':'设置密码','password','new-password',!!editing.pending):
        `<div class="sv-password-reset"><label class="sv-check"><input type="checkbox" name="resetPassword">重设密码</label><div hidden>${passwordField('密码（可留空）','password','new-password',false)}</div></div>`}
      <label class="sv-check"><input type="checkbox" name="enabled" ${editing.enabled?'checked':''}>启用此账号</label></div>
      <div class="sv-actions"><button class="btn primary">保存账号</button>${btn('cancel-account','取消')}</div></form>`:'';
    const confirmDelete=deleting?`<form class="sv-dialog" data-sv-form="delete"><h3>删除账号</h3><p><code>${h(deleting.id)}</code></p><div class="sv-actions"><button class="btn primary">确认删除</button>${btn('cancel-account','取消')}</div></form>`:'';
    function rowActions(row){
      if(row.id===auth.debugId&&active.id!==row.id)return '<span class="sv-detail">只读</span>';
      const edit=`<button class="sv-link" type="button" data-edit-account="${h(row.id)}">编辑</button>`;
      return row.id===active.id?edit:edit+` <button class="sv-link" type="button" data-delete-account="${h(row.id)}">删除</button>`;
    }
    return `<section class="sv-pane sv-section"><div class="sv-bar">${title('users','本机账号')}${btn('new-account','新增账号',{primary:true})}</div>
      <input class="sv-search" type="search" aria-label="搜索本机账号" placeholder="搜索账号或角色" data-sv-field="account-search" value="${h(accountFilter)}">
      ${table(['账号','角色','状态','操作'],rows.map(a=>[h(a.id),h(roleNames[a.role]),badge(a.pending?'待设置密码':a.enabled?'启用':'停用',!a.enabled),rowActions(a)]))}
      ${rows.length?'':'<p class="sv-detail">没有匹配的账号。</p>'}${form}${confirmDelete}</section>`;
  }
  function templateSettings(ctx) {
    const id=appProject(ctx);
    return `<section class="sv-pane sv-section">
      ${list([['当前模板',id],['适用板型','kzb_f407'],['评审状态',revision?.[id]||'待复核']])}
      <div class="sv-actions">${btn('review-release','记录模板复核',{disabled:!canManage(ctx)||revision?.[id]==='已复核'})}${btn('export-manifest','导出评审清单')}</div></section>`;
  }
  function aboutSettings(ctx) {
    const templateVersion=ctx.template.version;
    const versions=[['桌面兼容基线','1.0.0-rc1','Windows / Linux / macOS'],['项目模板',templateVersion,appProject(ctx)],['管理 API','1.0','kzb_f407'],['配置模型','p04.config.draft1','模拟模板'],['流程 IR','WF02-v1','本地仿真']];
    return `<section class="sv-pane sv-section">${title('monitor','版本与兼容性')}${table(['组件','版本 / 标识','适用范围'],versions.map(row=>row.map(h)))}</section>
      ${ctx.signedIn&&ctx.licensed?`<section class="sv-pane sv-section">${title('shield','信任目录')}${list([['目录域','仅演示'],['模板发布','演示模板评审'],['签发根','原型样例根 · SIM-ROOT-01'],['部署许可','未获生产签发']])}<div class="sv-actions">${btn('trust-detail',editor==='trust'?'收起详情':'查看信任记录')}</div>${editor==='trust'?notice('SIM-ROOT-01 只识别演示文件类型。正式发行由离线签发方提供凭据。'):''}</section>`:''}`;
  }
  function generalSettings(ctx) {
    return `<section class="sv-pane sv-section">
      <label class="sv-setting-row"><span>语言</span><select data-sv-field="language">${options(window.PrototypeLocale.languages,ctx.lang)}</select></label>
      <label class="sv-setting-row"><span>界面主题</span><select data-sv-field="theme">${options(ctx.themeOptions,ctx.theme)}</select></label></section>`;
  }
  function settingsTransfer() {
    return `<section class="sv-pane sv-section">
      ${fileInput('settings')}
      <div class="sv-actions">${btn('import-settings','导入设置')}${btn('export-settings','导出设置')}</div>
      ${pendingSettings?`<div class="sv-dialog"><h3>确认导入设置</h3>
        ${pendingSettings.appearance?'<p class="sv-detail">将应用文件中的语言和主题。</p>':''}
        <p class="sv-detail">将用文件中的 ${pendingSettings.accounts.length} 个账号替换本机的操作员和管理员账号，并退出登录。</p>
        <div class="sv-actions">${btn('apply-settings','确认导入',{primary:true})}${btn('cancel-settings','取消')}</div></div>`:''}</section>`;
  }
  function accountSettings(ctx) {
    const actor=auth.current();
    let content;
    if(canManage(ctx))content=accountList();
    else if(actor){
      content=`<section class="sv-pane sv-section">${editor==='password'?ownPasswordForm(actor):
        list([['当前账号',actor.id],['角色',roleNames[actor.role]]])+`<div class="sv-actions">${btn('change-password','修改自己的密码')}</div>`}</section>`;
    }else{
      content='<section class="sv-pane sv-section"><div class="sv-actions"><button type="button" class="btn primary" data-go="login">登录</button></div></section>';
    }
    return content+(auth.canRecover()?recoveryPage(ctx):'');
  }
  function pageList(ctx) {
    return `<div class="sv-page-list">${ctx.childLinks().map(({page,label,glyph})=>
      `<button type="button" class="sv-page-item" data-go="${page}">${ctx.icon(glyph,18)}<span>${h(label)}</span>${ctx.icon('chevron',14)}</button>`).join('')}</div>`;
  }
  function settings(ctx) {
    return pageList(ctx)+(canManage(ctx)?settingsTransfer():'');
  }

  // Directory previews link directly to the manual. The portable copy contains the same originals.
  const bundledManuals=document.getElementById('embedded-manuals');
  const manualFiles=bundledManuals?JSON.parse(bundledManuals.textContent):null;
  const manualUrls=new Map();
  function manualUrl(language,id){
    const file=language+'/'+id+'.html';
    if(!manualFiles||!Object.hasOwn(manualFiles,file))return '../help/'+file;
    if(!manualUrls.has(file))manualUrls.set(file,URL.createObjectURL(new Blob([manualFiles[file]],{type:'text/html;charset=utf-8'})));
    return manualUrls.get(file);
  }
  const pageTopics={overview:'monitor_time',monitor:'monitor_time',devices:'monitor_time',detail:'monitor_time',projects:'version_compat_notices',config:'config_jsonc_workflow',protocol:'config_jsonc_workflow',workflow:'config_jsonc_workflow',control:'control_bottles',bottles:'control_bottles',bottle:'control_bottles',upgrade:'upgrade_recovery',logs:'logs_audit',audit:'logs_audit',terminal:'terminal_can_proxy',admin:'admin_recovery',access:'activation',help:'language_help',alarms:'monitor_time'};
  function help(ctx) {
    const locale=ctx.lang;
    const rows=manuals.articles.map(([id,allowed,keywords,contexts],i)=>({id,allowed,keywords,contexts,title:manuals[locale][i][0],body:manuals[locale][i][1]})).filter(row=>row.allowed||ctx.licensed&&ctx.signedIn);
    const requested=String(ctx.helpTopic||'');
    if(requested!==helpContext) {
      helpContext=requested;helpQuery='';
      helpId=pageTopics[requested]||rows.find(r=>r.contexts.includes(requested)||r.id===requested)?.id||'activation';
    }
    const normalized=helpQuery.trim().toLowerCase();
    const found=rows.filter(row=>[row.title,row.body,row.id,...row.contexts,...row.keywords].join(' ').toLowerCase().includes(normalized));
    const article=found.find(row=>row.id===helpId)||found[0];
    return `<div class="sv-bar"><input class="sv-search" type="search" aria-label="搜索离线手册" data-sv-field="help-search" placeholder="搜索主题、命令、错误码…" value="${h(helpQuery)}"></div>
      <div class="sv-help-grid"><section class="sv-pane sv-section"><div class="sv-bar">${title('book','手册目录')}${badge(found.length+' 篇',true)}</div><div class="sv-help-list">${found.map(row=>`<button class="sv-topic" type="button" data-sv-topic="${h(row.id)}" aria-current="${row===article}">${h(row.title)}</button>`).join('')||'<span class="sv-detail">没有匹配的主题</span>'}</div></section>
      <article class="sv-pane sv-section sv-article" lang="${h(locale)}">${article?`<h3>${h(article.title)}</h3><p>${h(article.body)}</p><div class="sv-actions">${article.contexts.map(key=>`<code>${h(key)}</code>`).join(' ')}</div><a class="sv-link" href="${h(manualUrl(locale,article.id))}" target="_blank" rel="noopener">打开本地手册原文</a>`:`<h3>没有搜索结果</h3><p class="sv-detail">可以缩短关键词或按管理错误码检索。</p>${btn('clear-search','清除搜索')}`}</article></div>`;
  }
  function render(page,ctx) {
    const views={operations:pageList,engineering:pageList,maintenance:pageList,settings,login:loginPage,help,'settings-accounts':accountSettings,'settings-license':licensePage,
      'settings-templates':templateSettings,'settings-general':generalSettings,'settings-about':aboutSettings};
    if(!views[page]) return '';
    if(lastPage!==page) {editor='';pendingSettings=null;if(page==='help')helpContext='\u0000';}
    lastPage=page;
    return `<div class="svc" id="fs-service-workspace" data-sv-page="${page}">${views[page](ctx)}</div>`;
  }
  function jsonDownload(ctx,file,obj) {ctx.saveFile(file,JSON.stringify(obj,null,2),'application/json');}
  function downloadIssuedFile(ctx,kind,validity){
    const request=importedRequests[kind]?.request;
    if(!canIssue()||!request)return;
    const response=files.issue(kind,request,validity);
    jsonDownload(ctx,`firesystem-${kind}-${response.id.slice(0,8)}.json`,response);
    ctx.audit((kind==='license'?'签发许可文件':'签发恢复文件')+' · '+response.id);
  }
  function openAccount(target,ctx){
    if(target==='accounts'){
      editor='';accountFilter='';pendingSettings=null;
      ctx.go('settings-accounts');
      return;
    }
    if(target==='signout'){
      ctx.audit('退出登录');auth.logout();access(ctx);
    }
    ctx.go('login');
    root.querySelector('[data-sv-form="login"] [name="account"]')?.focus();
  }
  async function action(name,ctx) {
    switch(name) {
      case 'change-password':editor='password';break;
      case 'import-license':if(!ctx.licensed||canManage(ctx))root.querySelector('[data-sv-file="license"]').click();return;
      case 'clear-license':if(canManage(ctx))editor='clear-license';break;
      case 'confirm-clear-license':
        if(editor!=='clear-license'||!canManage(ctx))return;
        await files.clearLicense();ctx.audit('清除许可');ctx.notify('许可已失效');return access(ctx);
      case 'request-license':
      case 'request-recovery':{
        const kind=name==='request-license'?'license':'recovery';
        const request=await files.exportRequest(kind,computerName);
        jsonDownload(ctx,`firesystem-${kind}-request-${request.id.slice(0,8)}.json`,request);
        ctx.audit(kind==='license'?'导出许可请求':'导出账号恢复请求');break;
      }
      case 'import-license-request':
      case 'import-recovery-request':
        if(canIssue())requestInputs[name==='import-license-request'?'license':'recovery'].click();
        return;
      case 'issue-recovery':return downloadIssuedFile(ctx,'recovery');
      case 'import-recovery':if(auth.canRecover()&&files.localRequest('recovery'))root.querySelector('[data-sv-file="recovery"]')?.click();return;
      case 'new-account':if(!canManage(ctx))return;editor='@create';break;
      case 'cancel-account':editor='';break;
      case 'export-manifest':
        return jsonDownload(ctx,'template-review.json',{demo:true,template:appProject(ctx),boardId:'kzb_f407',version:ctx.template.version,review:revision?.[appProject(ctx)]||'待复核',deployable:false});
      case 'review-release':
        if(!canManage(ctx))return;
        revision={...revision,[appProject(ctx)]:'已复核'};persist('releaseReviews',revision);ctx.audit(`记录演示模板复核 · ${appProject(ctx)}`);break;
      case 'trust-detail':editor=editor==='trust'?'':'trust';break;
      case 'export-settings':
        if(!canManage(ctx))return;
        jsonDownload(ctx,'firesystem-settings.json',{type:'firesystem.prototype.settings',version:1,appearance:{lang:ctx.lang,theme:ctx.theme},accounts:auth.backup()});
        ctx.audit('导出设置');return;
      case 'import-settings':
        if(canManage(ctx))root.querySelector('[data-sv-file="settings"]')?.click();
        return;
      case 'apply-settings':{
        if(!pendingSettings||!canManage(ctx))return;
        const imported=pendingSettings;
        pendingSettings=null;
        try{await auth.restore(imported.accounts);}
        catch(error){if(context===ctx)pendingSettings=imported;throw error;}
        const saved=!imported.appearance||ctx.saveAppearance(imported.appearance);
        ctx.audit('导入设置');auth.logout();access(ctx);ctx.go('login');
        return ctx.notify(saved?'设置已导入':'账号已导入，但通用设置保存失败。');
      }
      case 'cancel-settings':pendingSettings=null;break;
      case 'clear-search':helpQuery='';break;
      default:return;
    }
    ctx.refresh();
  }
  async function submit(form,ctx) {
    const values=new FormData(form),kind=form.dataset.svForm;
    if(kind==='issue-license')return downloadIssuedFile(ctx,'license',{mode:values.get('mode'),years:Number(values.get('years')),notAfter:values.get('notAfter')});
    const password=String(values.get('password')||'');
    if(kind==='password'&&password!==values.get('confirm'))throw Error('两次输入的密码不一致');
    if(kind==='login'){
      await auth.login(String(values.get('account')||'').trim(),password);
      const actor=auth.current();
      ctx.audit('已登录 · '+actor.id);access(ctx);
      return ctx.go(!ctx.licensed?'settings-license':actor.role==='admin'?'settings-accounts':'overview');
    }
    if(kind==='password'){
      await auth.changePassword(String(values.get('current')||''),password);editor='';
      ctx.audit('修改自己的密码');ctx.notify('密码已更新');return ctx.refresh();
    }
    if(!canManage(ctx))return;
    if(kind==='delete'&&editor.startsWith('delete:')){
      const id=editor.slice(7);await auth.remove(id);ctx.audit('删除账号 · '+id);editor='';return ctx.refresh();
    }
    if(kind!=='account'||!(editor==='@create'||editor.startsWith('edit:')))return;
    const row={id:String(values.get('account')||'').trim(),role:String(values.get('role')||''),enabled:values.has('enabled')};
    const reset=form.elements.namedItem('resetPassword');
    await auth.save(editor==='@create'?null:editor.slice(5),row,reset&&!reset.checked?null:password);
    ctx.audit('保存账号 · '+row.id);editor='';ctx.notify('账号已保存');ctx.refresh();
  }
  async function readJsonFile(file){
    if(file.size>256*1024)throw Error('请选择小于 256 KB 的演示 JSON 文件');
    let source;
    try{source=await file.text();}catch{throw Error('无法读取文件，请重新选择本地文件。');}
    try{return JSON.parse(source);}catch{throw Error('文件不是有效的 JSON');}
  }
  async function importRequest(kind,file){
    if(!file||!canIssue())return;
    const requests=importedRequests;
    const selection=kind==='license'?{validity:{mode:'years',years:'1',notAfter:''}}:{};
    requests[kind]=selection;
    const refreshIssuer=()=>{
      const page=kind==='license'?'settings-license':'settings-accounts';
      if(root?.isConnected&&root.dataset.svPage===page)context.refresh();
    };
    refreshIssuer();
    try{
      selection.request=files.checkRequest(kind,await readJsonFile(file));
    }catch(error){
      selection.error=error.message;
    }
    if(importedRequests===requests&&requests[kind]===selection&&canIssue())refreshIssuer();
  }
  for(const [kind,input] of Object.entries(requestInputs)){
    input.addEventListener('change',()=>{
      const file=input.files?.[0];
      input.value='';
      void importRequest(kind,file);
    });
  }
  async function importFile(kind,input,ctx,page) {
    const file=input.files?.[0];
    if(!file)return;
    const replacingSettings=kind==='settings'&&pendingSettings!==null;
    if(replacingSettings)pendingSettings=null;
    try {
      const data=await readJsonFile(file);
      if(!input.isConnected||context!==ctx||lastPage!==page)return;
      if(kind==='license'){
        await files.apply('license',data);
        ctx.audit('导入许可文件');ctx.notify('工作站许可已启用');return access(ctx);
      }
      if(kind==='recovery'){
        await files.apply('recovery',data);
        ctx.audit('管理员演示恢复文件已核销');ctx.notify('恢复已完成，账号可重新登录');return ctx.refresh();
      }
      if(kind==='settings'){
        if(!canManage(ctx))return;
        const legacy=data?.type==='firesystem.prototype.backup'&&data.version===2;
        const appearance=data?.appearance;
        if(!legacy&&(data?.type!=='firesystem.prototype.settings'||data.version!==1||!appearance||
          typeof appearance.theme!=='string'||!Object.hasOwn(ctx.themeOptions,appearance.theme)||
          typeof appearance.lang!=='string'||!Object.hasOwn(window.PrototypeLocale.languages,appearance.lang)))throw Error('请选择有效的设置文件。');
        auth.validateBackup(data.accounts);
        pendingSettings={accounts:data.accounts,appearance:legacy?null:{theme:appearance.theme,lang:appearance.lang}};
        return ctx.refresh();
      }
    } catch(err){
      if(replacingSettings&&context===ctx)ctx.refresh();
      ctx.notify(err.message);
    }
    finally{input.value='';}
  }
  function field(input,ctx) {
    const value=input.value;
    switch(input.dataset.svField) {
      case 'theme':
      case 'language':
        if(!ctx.saveAppearance(input.dataset.svField==='theme'?{theme:value}:{lang:value}))ctx.notify('无法保存通用设置。');
        break;
      default:return;
    }
    ctx.refresh();
  }
  function bind(page,ctx) {
    root=document.getElementById('fs-service-workspace');context=ctx;
    if(!root||root.dataset.svPage!==page)return;
    root.onclick=e=>{
      const b=e.target.closest('button');
      if(!b||!root.contains(b)||b.disabled)return;
      if(b.dataset.svTopic){helpId=b.dataset.svTopic;return ctx.refresh();}
      if((b.dataset.editAccount||b.dataset.deleteAccount)&&canManage(ctx)){
        const target=b.dataset.editAccount||b.dataset.deleteAccount;
        if(target===auth.debugId&&(auth.current()?.id!==target||b.dataset.deleteAccount))return;
        editor=b.dataset.editAccount?'edit:'+b.dataset.editAccount:'delete:'+b.dataset.deleteAccount;return ctx.refresh();
      }
      if(b.dataset.sv&&b.type!=='submit')action(b.dataset.sv,ctx).catch(err=>ctx.notify(err.message));
    };
    root.onsubmit=async e=>{
      e.preventDefault();const form=e.target;
      if(form.dataset.working)return;
      form.dataset.working='true';
      const errorBox=form.querySelector('#login-error');
      if(errorBox)errorBox.textContent='';
      try{await submit(form,ctx);}catch(err){
        if(errorBox)errorBox.textContent=window.PrototypeLocale.translate(err.message,ctx.lang);
        else ctx.notify(err.message);
      }
      finally{delete form.dataset.working;}
    };
    root.onchange=e=>{
      const input=e.target;
      if(input.name==='resetPassword')input.closest('.sv-password-reset').querySelector('div').hidden=!input.checked;
      else if(input.form?.dataset.svForm==='issue-license'&&input.name==='mode'){
        importedRequests.license.validity.mode=input.value;
        for(const group of input.form.querySelectorAll('[data-license-term]')){
          group.hidden=group.dataset.licenseTerm!==input.value;
          group.querySelector('input').disabled=group.hidden;
        }
      }
      else if(input.dataset.svFile)importFile(input.dataset.svFile,input,ctx,page);
      else if(input.dataset.svField)field(input,ctx);
    };
    root.oninput=e=>{
      const input=e.target,kind=input.dataset.svField;
      if(input.form?.dataset.svForm==='issue-license'&&['years','notAfter'].includes(input.name)){
        importedRequests.license.validity[input.name]=input.value;
        return;
      }
      const loginError=input.form?.querySelector('#login-error');
      if(loginError)loginError.textContent='';
      if(kind!=='help-search'&&kind!=='account-search')return;
      if(e.isComposing)return;
      if(kind==='help-search')helpQuery=input.value;else accountFilter=input.value;
      const pos=input.selectionStart;ctx.refresh();
      const replacement=document.querySelector(`#fs-service-workspace [data-sv-field="${kind}"]`);
      replacement?.focus();replacement?.setSelectionRange(pos,pos);
    };
    root.oncompositionend=e=>{if(e.target.matches('[data-sv-field$="-search"]')) e.target.dispatchEvent(new Event('input',{bubbles:true}));};
  }
  window.PrototypeService={render,bind,openAccount,actorId:()=>auth.current()?.id||''};
})();
