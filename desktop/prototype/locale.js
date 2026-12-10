// Offline workbench translations. Reused entries originate in desktop/i18n/catalog and desktop/help.
(() => {
  "use strict";
  const dictionary = new Map([
    ["轨道交通灭火控制上位机工作台",["Railway Fire Suppression Control Workbench","Рабочая станция управления пожаротушением","Arbeitsplatz für Bahnlöschsystemsteuerung","Poste de contrôle d'extinction ferroviaire","Consola de control de extinción ferroviaria"]],
    ["许可激活与离线恢复",["License Activation & Offline Recovery","Активация лицензии и автономное восстановление","Lizenzaktivierung und Offline-Wiederherstellung","Activation de licence et récupération hors ligne","Activación de licencia y recuperación sin conexión"]],
    ["离线帮助与故障排查 (F1)",["Offline Help & Error Troubleshooter (F1)","Автономная справка и диагностика ошибок (F1)","Offline-Hilfe und Fehlerdiagnose (F1)","Aide hors ligne et diagnostic d'erreurs (F1)","Ayuda sin conexión y diagnóstico de errores (F1)"]],
    ["导出/导入签名时间异常恢复凭据",["Export/Import Signed Clock Recovery Credential","Экспорт/импорт подписанного документа восстановления времени","Signierten Zeitwiederherstellungsnachweis exportieren/importieren","Exporter/importer le justificatif de restauration d'horloge signé","Exportar/importar credencial firmada de recuperación de reloj"]],
    ["最后管理员一次性请求恢复",["Last-Administrator One-Time Recovery","Одноразовое восстановление последнего администратора","Einmalige Notfallwiederherstellung des letzten Administrators","Récupération unique du dernier administrateur","Recuperación única del último administrador"]],
    ["本机操作员登录",["Local Operator Sign In","Вход локального оператора","Lokale Bedieneranmeldung","Connexion opérateur local","Inicio de sesión de operador local"]],
    ["尝试进入监控工作区（门控测试）",["Attempt Monitor Entry (Gate Test)","Попытка входа в мониторинг (тест защиты)","Überwachungszugriff testen (Sperrprüfung)","Tester l'accès surveillance (contrôle de licence)","Intentar acceso a monitoreo (prueba de bloqueo)"]],
    ["切换浅色主题",["Light Theme","Светлая тема","Helles Design","Thème clair","Tema claro"]],
    ["切换深色主题",["Dark Theme","Тёмная тема","Dunkles Design","Thème sombre","Tema oscuro"]],
    ["已授权有效许可",["LICENSED","ЛИЦЕНЗИЯ АКТИВНА","LIZENZIERT","LICENCE ACTIVE","LICENCIA ACTIVA"]],
    ["未授权 (仅激活页)",["UNLICENSED","НЕТ ЛИЦЕНЗИИ","UNLIZENZIERT","SANS LICENCE","SIN LICENCIA"]],
    ["离线帮助中心与错误码排查",["Offline Help Center & Error Troubleshooter","Центр автономной справки и устранения неисправностей","Offline-Hilfezentrum und Fehlerbehebung","Centre d'aide hors ligne et dépannage des erreurs","Centro de ayuda sin conexión y solución de errores"]],
    ["F1 上下文帮助",["F1 Context Help","F1 Контекстная справка","F1 Kontexthilfe","F1 Aide contextuelle","F1 Ayuda contextual"]],
    ["搜索帮助主题或错误码...",["Search help topics or error codes...","Поиск тем справки или кодов ошибок...","Hilfethemen oder Fehlercodes suchen...","Rechercher des rubriques d'aide ou codes d'erreur...","Buscar temas de ayuda o códigos de error..."]],
    ["车队监控、声光告警确认与无电池时钟状态",["Fleet Monitoring, Alarm Acknowledgment & Battery-less Clock State","Мониторинг парка, квитирование тревог и часы без батареи","Flottenüberwachung, Alarmquittierung und batterieloser Uhrzeitstatus","Surveillance de flotte, acquittement d'alarmes et horloge sans pile","Monitoreo de flota, confirmación de alarmas y reloj sin batería"]],
    ["远程控制、操作收敛与气瓶全生命周期维护",["Remote Control, Operation Convergence & Bottle Replacement Lifecycle","Дистанционное управление, сверка операций и замена баллонов","Fernsteuerung, Vorgangskonvergenz und Flaschenaustauschbestätigung","Contrôle à distance, convergence d'opérations et remplacement de bouteilles","Control remoto, convergencia de operaciones y ciclo de vida de botellas"]],
    ["维护上下文门控与抗回滚分片固件升级",["Maintenance-Gated & Anti-Rollback Chunked Firmware Upgrade","Управляемое обновление прошивки с защитой от отката","Wartungsgesteuerte und rückrollsichere stückweise Firmware-Aktualisierung","Mise à niveau micrologicielle par blocs protégée contre le retour arrière","Actualización fragmentada de firmware con protección anti-retroceso"]],
    ["紧急停机与联锁仲裁配置",["Emergency Shutdown & Interlock Arbitration Configuration","Конфигурация аварийного останова и арбитража блокировок","Notfallabschaltungskonfiguration und Verriegelungsarbitrierung","Configuration d'arrêt d'urgence et arbitrage d'interverrouillage","Configuración de parada de emergencia y arbitraje de enclavamiento"]],
    ["确认告警（仅消音不消物理故障）",["Acknowledge Alarm (Silence Audio Only)","Квитировать тревогу (без сброса аппаратной неисправности)","Alarm quittieren (nur Signalton stummschalten)","Acquitter l'alarme (couper uniquement le signal sonore)","Confirmar alarma (solo silenciar aviso sonoro)"]],
    ["远程启动喷放",["Start Suppression Discharge","Запуск пожаротушения","Löschmittelauslösung starten","Démarrer le déclenchement d'extinction","Iniciar descarga de extinción"]],
    ["远程停止操作",["Stop Remote Control","Остановка дистанционного управления","Fernsteuerungsstopp ausführen","Arrêter la commande à distance","Detener control remoto"]],
    ["导出安全 CSV（防公式注入）",["Export Safe CSV (Formula-Injection Guarded)","Экспорт защищённого CSV (защита от формул)","Sicheres CSV exportieren (Formelinjektionsschutz)","Exporter un CSV sécurisé (protection contre l'injection de formules)","Exportar CSV seguro (protección contra inyección de fórmulas)"]],
    ["导出规范 JSONL 日志",["Export Canonical JSONL Logs","Экспорт канонического журнала JSONL","Kanonische JSONL-Protokolle exportieren","Exporter les journaux au format JSONL canonique","Exportar registros en JSONL canónico"]],
    ["错误摘要",["Error Summary","Описание ошибки","Fehlerzusammenfassung","Résumé de l'erreur","Resumen del error"]],
    ["可能原因",["Probable Cause","Вероятная причина","Mögliche Ursache","Cause probable","Causa probable"]],
    ["建议处置措施",["Recommended Action","Рекомендуемое действие","Empfohlene Maßnahme","Action recommandée","Acción recomendada"]],
    ["界面语言",["Language","Язык интерфейса","Anzeigesprache","Langue d'interface","Idioma de interfaz"]],
    ["原始协议命令字",["Raw Protocol Command Token","Исходный токен команды протокола","Roher Protokollbefehl","Jeton de commande protocole brut","Token de comando de protocolo sin procesar"]],
    ["本地化命令说明",["Localized Command Explanation","Локализованное описание команды","Lokalisierte Befehlsbeschreibung","Explication localisée de la commande","Explicación localizada del comando"]],
    ["确定",["OK","ОК","OK","OK","Aceptar"]],
    ["取消",["Cancel","Отмена","Abbrechen","Annuler","Cancelar"]],
    ["关闭",["Close","Закрыть","Schließen","Fermer","Cerrar"]],
    ["刷新",["Refresh","Обновить","Aktualisieren","Actualiser","Actualizar"]],
    ["搜索",["Search","Поиск","Suchen","Rechercher","Buscar"]],
    ["导出",["Export","Экспорт","Exportieren","Exporter","Exportar"]],
    ["校验",["Verify","Проверить","Prüfen","Vérifier","Verificar"]],
    ["kzb_f407 · Fluent 2",["kzb_f407 · Fluent 2","kzb_f407 · Fluent 2","kzb_f407 · Fluent 2","kzb_f407 · Fluent 2","kzb_f407 · Fluent 2"]],
    ["激活门户",["Portal","Портал","Portal","Portail","Portal"]],
    ["离线帮助",["Help","Справка","Hilfe","Aide","Ayuda"]],
    ["设置",["Settings","Настройки","Einstellungen","Paramètres","Ajustes"]],
    ["运行",["OPERATIONS","РАБОТА","BETRIEB","OPÉRATIONS","OPERACIÓN"]],
    ["工程",["ENGINEERING","ИНЖЕНЕРИЯ","ENGINEERING","INGÉNIERIE","INGENIERÍA"]],
    ["维护",["MAINTENANCE","СЕРВИС","WARTUNG","MAINTENANCE","SERVICIO"]],
    ["实时监控",["Monitor","Мониторинг","Monitor","Surveillance","Monitoreo"]],
    ["灭火控制",["Control","Управление","Steuerung","Contrôle","Control"]],
    ["参数配置",["Config","Настройка","Konfig","Config","Config"]],
    ["流程仿真",["Workflow","Процессы","Ablauf","Flux","Flujos"]],
    ["固件升级",["Firmware Update","Обновление прошивки","Firmware-Update","Mise à jour du micrologiciel","Actualización de firmware"]],
    ["日志审计",["Logs","Журналы","Protokolle","Journaux","Registros"]],
    ["诊断终端",["Terminal","Терминал","Terminal","Terminal","Terminal"]],
    ["深色主题",["Fluent Dark","Тёмная тема","Dunkles Design","Thème sombre","Tema oscuro"]],
    ["浅色主题",["Fluent Light","Светлая тема","Helles Design","Thème clair","Tema claro"]],
    ["浅色",["Light","Светлая","Hell","Clair","Claro"]],
    ["深色",["Dark","Тёмная","Dunkel","Sombre","Oscuro"]],
    ["退出登录",["Sign Out","Выйти","Abmelden","Déconnexion","Cerrar sesión"]],
    ["已授权",["LICENSED","ЛИЦЕНЗИЯ OK","LIZENZIERT","LICENCIÉ","CON LICENCIA"]],
    ["未授权",["UNLICENSED","БЕЗ ЛИЦЕНЗИИ","UNLIZENZIERT","SANS LICENCE","SIN LICENCIA"]],
    ["已解锁",["UNLOCKED","РАЗБЛОКИР.","FREIGESCHALTET","DÉVERROUILLÉ","DESBLOQUEADO"]],
    ["仅门户",["PORTAL ONLY","ТОЛЬКО ПОРТАЛ","NUR PORTAL","PORTAIL SEUL","SOLO PORTAL"]],
    ["仅恢复模式",["RECOVERY ONLY","ВОССТАНОВЛ.","NUR WIEDERHERST.","RÉCUP. SEULE","SOLO RECUP."]],
    ["当前可见离线帮助主题：%1",["Visible Offline Help Topics: %1","Доступно тем автономной справки: %1","Sichtbare Offline-Hilfethemen: %1","Sujets d'aide hors ligne visibles : %1","Temas de ayuda local visibles: %1"]],
    ["进入监控工作区",["Open Monitor Workspace","Открыть мониторинг","Monitor öffnen","Ouvrir la surveillance","Abrir monitoreo"]],
    ["尝试进入监控（门控）",["Try Monitor Workspace","Тест входа (блокировка)","Monitor testen (Sperre)","Tester l'accès moniteur","Probar acceso monitor"]],
    ["一键评估解锁并进入",["Eval Unlock & Enter","Тест-разблокировка","Test-Freischaltung","Déverrouiller (éval.)","Desbloquear (eval.)"]],
    ["步骤 1 · 离线签名许可激活",["Step 1 · Signed Offline License Activation","Шаг 1 · Активация подписанной лицензии","Schritt 1 · Signierte Offline-Lizenz aktivieren","Étape 1 · Activation de licence hors ligne signée","Paso 1 · Activación de licencia firmada local"]],
    ["离线签名许可已通过验签并绑定至本工作站",["Signed license verified & bound to this workstation","Подписанная лицензия проверена и привязана к станции","Signierte Lizenz geprüft und an diese Station gebunden","Licence signée vérifiée et liée à ce poste","Licencia firmada verificada y vinculada a esta estación"]],
    ["已验签",["VERIFIED","ПРОВЕРЕНО","GEPRÜFT","VÉRIFIÉ","VERIFICADO"]],
    ["必需",["REQUIRED","ТРЕБУЕТСЯ","ERFORDERLICH","REQUIS","REQUERIDO"]],
    ["粘贴离线签名许可 JSON 内容…",["Paste signed offline license JSON payload…","Вставьте JSON подписанной лицензии…","Signierte Offline-Lizenz (JSON) einfügen…","Coller le contenu JSON de la licence signée…","Pegar el contenido JSON de la licencia firmada…"]],
    ["导入 JSON",["Import JSON","Импорт JSON","JSON importieren","Importer JSON","Importar JSON"]],
    ["评估测试许可已激活",["Dev/Eval License Active","Тестовая лицензия активна","Testlizenz aktiv","Licence d'éval. active","Licencia de eval. activa"]],
    ["加载内置评估签名许可",["Load Dev/Eval Signed License","Загрузить тест-лицензию","Signierte Testlizenz laden","Charger la licence d'éval.","Cargar licencia de eval."]],
    ["步骤 2 · 本机操作员登录",["Step 2 · Workstation Operator Sign-In","Шаг 2 · Вход оператора станции","Schritt 2 · Bedieneranmeldung","Étape 2 · Connexion opérateur","Paso 2 · Inicio de sesión del operador"]],
    ["当前登录账号：%1（%2）",["Signed in as %1 (%2)","Выполнен вход: %1 (%2)","Angemeldet als %1 (%2)","Connecté en tant que %1 (%2)","Sesión activa: %1 (%2)"]],
    ["操作员账号（如 maint1）",["Account ID (e.g. maint1)","Логин (напр. maint1)","Benutzer-ID (z. B. maint1)","Identifiant (ex. maint1)","Cuenta (ej. maint1)"]],
    ["登录密码",["Password","Пароль","Passwort","Mot de passe","Contraseña"]],
    ["登录",["Sign In","Войти","Anmelden","Se connecter","Iniciar sesión"]],
    ["六语言热切换与协议格式无关预览",["Live 6-Language & Protocol Invariance Preview","Предпросмотр 6 языков и инвариантности протокола","6-Sprachen-Vorschau & Protokoll-Invarianz","Aperçu 6 langues et invariance protocolaire","Vista previa de 6 idiomas e invarianza de protocolo"]],
    ["复数规则引擎",["PLURALIZATION ENGINE","ФОРМЫ МНОЖ. ЧИСЛА","PLURAL-ENGINE","MOTEUR DE PLURIEL","MOTOR DE PLURALES"]],
    ["协议小数（区域无关）",["WIRE DECIMAL (INVARIANT)","ЧИСЛО ПРОТОКОЛА (C)","PROTOKOLL-DEZIMAL (C)","DÉCIMALE PROTOCOLE (C)","DECIMAL PROTOCOLO (C)"]],
    ["模板语言叠加",["TEMPLATE I18N OVERLAY","НАЛОЖЕНИЕ ШАБЛОНА","VORLAGEN-ÜBERLAGERUNG","SURCOUCHE MODÈLE","CAPA DE PLANTILLA"]],
    ["本地化错误码故障排查（42 项）",["Localized Error Code Troubleshooter (42 Codes)","Справочник кодов ошибок (42 кода)","Fehlercode-Diagnose (42 Codes)","Diagnostic des codes d'erreur (42 codes)","Diagnóstico de códigos de error (42 códigos)"]],
    ["离线帮助与现场文档中心",["Offline Help & Field Documentation","Автономная справка и документация","Offline-Hilfe & Felddokumentation","Aide hors ligne et documentation","Ayuda local y documentación técnica"]],
    ["帮助主题目录",["Help Topics","Темы справки","Hilfethemen","Sujets d'aide","Temas de ayuda"]],
    ["已解锁全部 12 篇离线主题",["All 12 topics unlocked","Доступны все 12 тем","Alle 12 Themen freigeschaltet","12 sujets déverrouillés","Los 12 temas disponibles"]],
    ["门户阶段开放 6 篇公共主题",["6 public portal topics","6 общедоступных тем портала","6 öffentliche Portal-Themen","6 sujets publics du portail","6 temas públicos del portal"]],
    ["公共",["Public","Открыто","Öffentlich","Public","Público"]],
    ["授权可见",["Licensed","По лицензии","Lizenziert","Sous licence","Con licencia"]],
    ["文档正文阅读器",["Article Reader","Просмотр статьи","Artikelansicht","Lecteur d'article","Lector de artículos"]],
    ["车队实时监控与时钟状态",["Fleet Telemetry & Real-Time Monitor","Телеметрия и мониторинг в реальном времени","Flottentelemetrie & Echtzeit-Monitor","Télémétrie flotte et surveillance temps réel","Telemetría de flota y monitoreo en tiempo real"]],
    ["同步客户时钟",["Sync Customer Time","Синхр. время заказчика","Kundenzeit synchr.","Synchro heure client","Sincr. hora cliente"]],
    ["控制器链路",["CONTROLLER LINK","СВЯЗЬ КОНТРОЛЛЕРА","STEUERGERÄT-LINK","LIAISON CONTRÔLEUR","ENLACE CONTROLADOR"]],
    ["在线",["ONLINE","В СЕТИ","ONLINE","EN LIGNE","EN LÍNEA"]],
    ["离线缓存",["OFFLINE CACHED","ОФЛАЙН-КЭШ","OFFLINE-CACHE","CACHE HORS LIGNE","CACHÉ LOCAL"]],
    ["环境：%1 · 状态版本 #%2",["Env: %1 · Rev #%2","Среда: %1 · Версия #%2","Umgebung: %1 · Rev #%2","Env : %1 · Rév #%2","Entorno: %1 · Rev #%2"]],
    ["未确认告警",["UNACKED ALARMS","НЕПОДТВ. ТРЕВОГИ","OFFENE ALARME","ALARMES NON ACQ.","ALARMAS PEND."]],
    ["需现场确认 · 点击右侧确认",["Action required · Click acknowledge","Требуется подтверждение","Bestätigung erforderlich","Acquittement requis","Requiere confirmación"]],
    ["各防区状态正常",["All zones nominal","Все зоны в норме","Alle Zonen nominal","Toutes zones nominales","Todas las zonas normales"]],
    ["板卡时钟 (V37)",["BOARD CLOCK (V37)","ЧАСЫ ПЛАТЫ (V37)","BOARD-UHR (V37)","HORLOGE CARTE (V37)","RELOJ PLACA (V37)"]],
    ["已同步",["Synchronized","Синхронизировано","Synchronisiert","Synchronisé","Sincronizado"]],
    ["未同步",["UNSYNC","НЕ СИНХР.","UNSYNCHRON","NON SYNCHRO","SIN SINCR."]],
    ["时钟源：%1 · 纪元 %2",["Source: %1 · Epoch %2","Источник: %1 · Эпоха %2","Quelle: %1 · Epoche %2","Source : %1 · Époque %2","Fuente: %1 · Época %2"]],
    ["安全联锁状态",["SAFETY INTERLOCK","БЛОКИРОВКА БЕЗОП.","SICHERHEITSKREIS","VERROUILLAGE SÉC.","ENCLAVAMIENTO SEG."]],
    ["自动火警优先",["AUTO FIRE","АВТОПОЖАР","AUTO-BRAND","FEU AUTO","INCENDIO AUTO"]],
    ["安全低电平",["SAFE-LOW","БЕЗОП. НИЗК.","SAFE-LOW","BAS SÛR","BAJO SEGURO"]],
    ["自动火警优先接管中 (D12)",["Automatic fire priority active (D12)","Активен приоритет автопожара (D12)","Automatischer Brandvorrang aktiv (D12)","Priorité feu automatique active (D12)","Prioridad automática de incendio activa (D12)"]],
    ["DR1/DR2=0 · 维护态：%1",["DR1/DR2=0 · Maint: %1","DR1/DR2=0 · Обсл.: %1","DR1/DR2=0 · Wartung: %1","DR1/DR2=0 · Maint. : %1","DR1/DR2=0 · Mant.: %1"]],
    ["8 路探测器环网拓扑与 BMS 遥测",["8-Detector Ring Topology & BMS Telemetry","Кольцевая топология 8 датчиков и BMS","8-Melder-Ringtopologie & BMS-Telemetrie","Topologie anneau 8 détecteurs et BMS","Topología en anillo de 8 detectores y BMS"]],
    ["烟雾",["Smoke","Дым","Rauch","Fumée","Humo"]],
    ["火警",["FIRE","ПОЖАР","BRAND","FEU","FUEGO"]],
    ["CAN1+CAN2 正常",["CAN1+CAN2 OK","CAN1+CAN2 ОК","CAN1+CAN2 OK","CAN1+CAN2 OK","CAN1+CAN2 OK"]],
    ["司机室 A",["Cab A","Кабина A","Führerst. A","Cabine A","Cabina A"]],
    ["电池舱左",["Battery L","АКБ Лев.","Batterie L","Batterie G","Batería I"]],
    ["电池舱右",["Battery R","АКБ Прав.","Batterie R","Batterie D","Batería D"]],
    ["逆变器舱",["Inverter","Инвертор","Umrichter","Onduleur","Inversor"]],
    ["牵引变流",["Traction","Тяга","Traktion","Traction","Tracción"]],
    ["高压配电",["HV Box","ВВ шкаф","HV-Box","Boîtier HT","Caja AT"]],
    ["辅助设备",["Aux Bay","Вспом.","Hilfsbetr.","Auxiliaire","Auxiliar"]],
    ["司机室 B",["Cab B","Кабина B","Führerst. B","Cabine B","Cabina B"]],
    ["时钟源优先级与离线缓存控制",["Time Authority & Connectivity Controls","Управление временем и связью","Zeitquelle & Verbindungssteuerung","Autorité horaire et connectivité","Autoridad horaria y conectividad"]],
    ["同步主机时钟",["Sync Host Time","Синхр. время хоста","Hostzeit synchr.","Synchro heure hôte","Sincr. hora host"]],
    ["模拟时钟源丢失",["Simulate Time Loss","Потеря источника времени","Zeitverlust simulieren","Simuler perte d'horloge","Simular pérdida reloj"]],
    ["模拟离线缓存",["Simulate Offline","Имитация разрыва","Offline simulieren","Simuler hors ligne","Simular desconexión"]],
    ["重新连接板卡",["Reconnect Board","Переподключить","Neu verbinden","Reconnecter","Reconectar placa"]],
    ["活动告警队列",["Active Alarm Queue","Очередь активных тревог","Aktive Alarmwarteschlange","File d'alarmes actives","Cola de alarmas activas"]],
    ["%1 条未确认 · 共 %2 条事件",["%1 unacknowledged · %2 total events","%1 неподтв. · всего %2 событий","%1 unbestätigt · %2 Ereignisse gesamt","%1 non acquittée(s) · %2 événements","%1 sin confirmar · %2 eventos totales"]],
    ["确认",["Ack","Подтв.","Quitt.","Acq.","Conf."]],
    ["已确认",["Acked","Подтв.","Quittiert","Acquitté","Confirm."]],
    ["控制器当前无活动告警。",["No active alarms reported by controller.","Активных тревог от контроллера нет.","Keine aktiven Alarme vom Steuergerät.","Aucune alarme active signalée.","No hay alarmas activas reportadas."]],
    ["灭火药剂瓶组状态",["Suppressant Cylinders","Баллоны пожаротушения","Löschmittelflaschen","Bouteilles d'agent extincteur","Cilindros de extinción"]],
    ["实时气瓶就绪状态、代次与序列号追踪",["Real-time bottle readiness & generation tracking","Готовность баллонов и учёт поколений","Echtzeit-Flaschenbereitschaft & Generationsverfolgung","Disponibilité et suivi des générations en temps réel","Disponibilidad y seguimiento de generación en tiempo real"]],
    ["药剂就绪度",["Suppressant Readiness","Готовность заряда","Löschmittel-Bereitschaft","Disponibilité d'agent","Disponibilidad de agente"]],
    ["代次 #",["Gen #","Пок. #","Gen #","Gén #","Gen #"]],
    ["批次：",["Batch: ","Партия: ","Charge: ","Lot : ","Lote: "]],
    ["序列号：",["Serial: ","Серийный: ","Seriennr.: ","N° série : ","Serie: "]],
    ["可用",["AVAILABLE","ГОТОВ","BEREIT","DISPONIBLE","DISPONIBLE"]],
    ["喷放中",["DISCHARGING","ВЫПУСК","ENTLÄDT","DÉCHARGE","DESCARGANDO"]],
    ["已喷放",["DISCHARGED","РАЗРЯЖЕН","ENTLEERT","DÉCHARGÉ","DESCARGADO"]],
    ["维护中",["Maintenance","Обслуживание","Wartung","Maintenance","Mantenimiento"]],
    ["灭火控制与气瓶生命周期管理",["Suppression Control & Fire Bottles","Управление тушением и баллонами","Löschsteuerung & Flaschenverwaltung","Contrôle d'extinction et bouteilles","Control de extinción y cilindros"]],
    ["自动火警优先接管中",["AUTO FIRE PRIORITY ACTIVE","ПРИОРИТЕТ АВТОПОЖАРА","AUTO-BRANDVORRANG AKTIV","PRIORITÉ FEU AUTO ACTIVE","PRIORIDAD INCENDIO ACTIVA"]],
    ["自动火警联锁待命",["AUTOMATIC INTERLOCK ARMED","АВТОБЛОКИРОВКА ВЗВЕДЕНА","AUTOMATIK-VERRIEGELUNG BEREIT","VERROUILLAGE AUTO ARMÉ","ENCLAVAMIENTO AUTO ARMADO"]],
    ["两步准备与执行远控",["Two-Step Prepare & Execute Control","Двухшаговое управление (Подготовка / Пуск)","Zweistufige Fernsteuerung (Vorbereiten / Ausführen)","Commande distante en deux étapes","Control remoto en dos pasos"]],
    ["启动 1 号瓶（正常）",["Start Bottle 1 (Normal)","Пуск баллона 1 (норма)","Flasche 1 starten (Normal)","Démarrer bouteille 1","Iniciar cilindro 1"]],
    ["启动（模拟 ACK 丢失）",["Start (Simulate ACK Loss)","Пуск (потеря ACK)","Start (ACK-Verlust sim.)","Démarrer (perte ACK)","Iniciar (pérdida ACK)"]],
    ["请求停止",["Request Stop","Запрос останова","Stopp anfordern","Demander l'arrêt","Solicitar parada"]],
    ["最近控制错误：%1",["Last Control Error: %1","Последняя ошибка: %1","Letzter Steuerfehler: %1","Dernière erreur : %1","Último error de control: %1"]],
    ["无",["NONE","НЕТ","KEINE","AUCUNE","NINGUNO"]],
    ["自动火警联锁与气瓶更换",["Auto-Fire Interlock & Bottle Service","Автопожар и замена баллонов","Brandvorrang & Flaschenwechsel","Priorité feu et remplacement","Prioridad incendio y reemplazo"]],
    ["当前换瓶维护上下文：%1",["Active Service Context: %1","Контекст обслуживания: %1","Aktiver Wartungskontext: %1","Contexte de maintenance : %1","Contexto de servicio activo: %1"]],
    ["新气瓶序列号",["New Bottle Serial","Серийный № нового баллона","Neue Flaschen-Seriennr.","Nouveau n° de série","Nuevo número de serie"]],
    ["药剂批次号",["Batch Code","Код партии","Chargencode","Code de lot","Código de lote"]],
    ["触发自动火警",["Trigger Auto Fire","Имитация автопожара","Auto-Brand auslösen","Déclencher feu auto","Activar incendio auto"]],
    ["解除自动火警",["Clear Auto Fire","Сбросить автопожар","Auto-Brand zurücksetzen","Effacer feu auto","Despejar incendio auto"]],
    ["标记 1 号瓶已喷放",["Mark Bottle 1 Discharged","Баллон 1 разряжен","Flasche 1 entleert","Marquer btl 1 déchargée","Marcar cil. 1 descargado"]],
    ["开启 1 号瓶维护",["Begin Service (Bottle 1)","Начать замену (баллон 1)","Wartung starten (Fl. 1)","Démarrer service (btl 1)","Iniciar servicio (cil. 1)"]],
    ["提交换瓶确认",["Commit Replacement","Подтвердить замену","Wechsel bestätigen","Valider remplacement","Confirmar reemplazo"]],
    ["中止维护",["Abort Service","Прервать замену","Wartung abbrechen","Annuler service","Abortar servicio"]],
    ["参数配置与 JSONC 工作室",["Configuration & JSONC Studio","Студия конфигурации и JSONC","Konfigurations- & JSONC-Studio","Studio de configuration JSONC","Estudio de configuración JSONC"]],
    ["JSONC 语法错误",["RAW JSONC ERROR","ОШИБКА JSONC","JSONC-FEHLER","ERREUR JSONC","ERROR JSONC"]],
    ["草稿已修改",["DRAFT MODIFIED","ЧЕРНОВИК ИЗМЕНЁН","ENTWURF GEÄNDERT","BROUILLON MODIFIÉ","BORRADOR MODIFICADO"]],
    ["已同步 r",["SYNCED r","СИНХРОН. r","SYNCHRON r","SYNCHRO r","SINCR. r"]],
    ["提交草稿 -> r",["Commit Draft -> r","Применить -> r","Übernehmen -> r","Publier -> r","Aplicar -> r"]],
    ["设备哈希 (r%1)：%2…",["Device Hash (r%1): %2…","Хеш платы (r%1): %2…","Geräte-Hash (r%1): %2…","Empreinte carte (r%1) : %2…","Hash dispositivo (r%1): %2…"]],
    ["草稿哈希：%1…",["Draft Hash: %1…","Хеш черновика: %1…","Entwurfs-Hash: %1…","Empreinte brouillon : %1…","Hash borrador: %1…"]],
    ["共 %1 项可编辑参数",["%1 editable parameters","%1 редактируемых параметров","%1 bearbeitbare Parameter","%1 paramètres modifiables","%1 parámetros editables"]],
    ["结构化工程参数表单",["Structured Field Parameters","Структурированные параметры","Strukturierte Feldparameter","Paramètres structurés","Parámetros estructurados"]],
    ["已改",["DIRTY","ИЗМ.","GEÄND.","MODIF.","MODIF."]],
    ["设备值：%1  →  草稿值：%2",["Device: %1  →  Draft: %2","Плата: %1  →  Черновик: %2","Gerät: %1  →  Entwurf: %2","Carte : %1  →  Brouillon : %2","Placa: %1  →  Borrador: %2"]],
    ["JSONC 源文档（保留注释）",["JSONC Source Document (Comment-Preserving)","Исходный документ JSONC (с комментариями)","JSONC-Quelldokument (kommentarerhaltend)","Document source JSONC (avec commentaires)","Documento fuente JSONC (con comentarios)"]],
    ["应用并校验",["Apply & Validate","Применить и проверить","Anwenden & Prüfen","Appliquer et valider","Aplicar y validar"]],
    ["工作流状态机与确定性仿真器",["Workflow State-Machine & Deterministic Simulator","Автомат состояний и детерминированный симулятор","Workflow-Zustandsautomat & Simulator","Automate d'états et simulateur déterministe","Máquina de estados y simulador determinista"]],
    ["模板 A · 基础环网",["Template A · Baseline","Шаблон A · Базовый","Vorlage A · Basis","Modèle A · Base","Plantilla A · Base"]],
    ["模板 B · 跨车联动",["Template B · Assistance","Шаблон B · Взаимопомощь","Vorlage B · Assistenz","Modèle B · Assistance","Plantilla B · Asistencia"]],
    ["实时分层并行状态图",["Live Hierarchical Parallel State Graph","Иерархический граф параллельных состояний","Hierarchischer Parallel-Zustandsgraph","Graphe d'états hiérarchique parallèle","Grafo de estados jerárquico paralelo"]],
    ["区域 2 · 烟雾与热失控监测",["REGION 2 · SMOKE & THERMAL SUPERVISION","ОБЛАСТЬ 2 · КОНТРОЛЬ ДЫМА И ТЕМПЕРАТУРЫ","REGION 2 · RAUCH- & THERMOÜBERWACHUNG","RÉGION 2 · SUPERVISION FUMÉE ET THERMIQUE","REGIÓN 2 · SUPERVISIÓN DE HUMO Y TEMPERATURA"]],
    ["区域 3 · 跨车协同通道（基线待机）",["REGION 3 · ASSISTANCE LANE (BASELINE STANDBY)","ОБЛАСТЬ 3 · КАНАЛ ПОМОЩИ (БАЗОВЫЙ РЕЗЕРВ)","REGION 3 · ASSISTENZKANAL (BASIS-BEREITSCHAFT)","RÉGION 3 · VOIE ASSISTANCE (VEILLE DE BASE)","REGIÓN 3 · CANAL DE ASISTENCIA (RESERVA BASE)"]],
    ["信号与事件激励面板",["Signal & Event Stimulus Deck","Панель сигналов и событий","Signal- & Ereignis-Stimulus","Panneau de stimulation signaux/événements","Panel de estímulos de señales y eventos"]],
    ["注入超温 > 80°C",["Inject Thermal > 80°C","Перегрев > 80°C","Übertemperatur > 80°C","Injecter > 80°C","Inyectar > 80°C"]],
    ["注入烟雾告警",["Inject Smoke Alarm","Тревога дыма","Rauchalarm auslösen","Alarme fumée","Alarma de humo"]],
    ["发起跨车协助请求",["Cross-Car Assist Request","Запрос помощи вагона","Wagen-Assistenz anfragen","Demande assistance inter-voiture","Solicitud asistencia entre coches"]],
    ["步进 +250 ms",["Step +250 ms","Шаг +250 мс","Schritt +250 ms","Pas +250 ms","Avanzar +250 ms"]],
    ["模拟掉电重启",["Simulate Power Reboot","Имитация перезагрузки","Neustart simulieren","Simuler redémarrage","Simular reinicio"]],
    ["确定性执行轨迹",["Deterministic Execution Trace","Трассировка выполнения","Deterministisches Ausführungsprotokoll","Trace d'exécution déterministe","Traza de ejecución determinista"]],
    ["已记录 %1 步仿真轨迹",["%1 recorded simulation steps","Записано шагов симуляции: %1","%1 aufgezeichnete Simulationsschritte","%1 étapes de simulation enregistrées","%1 pasos de simulación registrados"]],
    ["维护上下文与签名固件升级",["Maintenance Context & Signed Firmware Upgrade","Контекст обслуживания и обновление прошивки","Wartungskontext & signiertes Firmware-Update","Contexte de maintenance et mise à jour signée","Contexto de mantenimiento y actualización firmada"]],
    ["维护态：%1",["MAINT: %1","ОБСЛ.: %1","WARTUNG: %1","MAINT. : %1","MANT.: %1"]],
    ["升级状态",["UPDATE STATE","СТАТУС ОБНОВЛ.","UPDATE-STATUS","ÉTAT MISE À JOUR","ESTADO ACTUALIZ."]],
    ["升级任务 ID：%1",["Upgrade ID: %1","ID обновления: %1","Update-ID: %1","ID mise à jour : %1","ID actualización: %1"]],
    ["抗回滚安全计数",["ANTI-ROLLBACK COUNTER","СЧЁТЧИК ОТКАТА","ANTI-ROLLBACK-ZÄHLER","COMPTEUR ANTI-RETOUR","CONTADOR ANTI-RETROCESO"]],
    ["签名清单单调递增强制门控",["Monotonic signed manifest enforcement","Монотонный контроль подписанного манифеста","Monotone Durchsetzung signierter Manifeste","Contrôle monotone du manifeste signé","Control monótono del manifiesto firmado"]],
    ["已暂存字节",["STAGED BYTES","ЗАГРУЖЕНО БАЙТ","ÜBERTRAGENE BYTES","OCTETS PRÉCHARGÉS","BYTES ALMACENADOS"]],
    ["已持久化写入备份槽位 %1%",["%1% persisted to secondary slot","%1% записано во вторичный слот","%1% im sekundären Slot gespeichert","%1% écrit dans le slot secondaire","%1% guardado en la ranura secundaria"]],
    ["活动维护上下文：%1",["Context: %1","Контекст: %1","Kontext: %1","Contexte : %1","Contexto: %1"]],
    ["未激活 — 暂存固件前须先进入维护模式",["Inactive — enter maintenance before staging","Неактивен — войдите в режим обслуживания","Inaktiv — vor dem Staging Wartungsmodus aktivieren","Inactif — activer la maintenance avant le préchargement","Inactivo — entre en mantenimiento antes de preparar"]],
    ["Flash 备份槽位暂存进度",["Flash Slot Staging Progress","Прогресс записи во Flash-слот","Fortschritt Flash-Slot-Staging","Progression du préchargement Flash","Progreso de escritura en ranura Flash"]],
    ["1. 进入维护模式",["1. Enter Maintenance","1. Режим обсл.","1. Wartung starten","1. Entrer maint.","1. Entrar mant."]],
    ["2. 初始化签名包 (32B)",["2. Stage Signed Package (32B)","2. Начать пакет (32Б)","2. Paket starten (32B)","2. Init. paquet (32o)","2. Preparar paq. (32B)"]],
    ["3a. 上传分片 0..16",["3a. Upload Chunk 0..16","3a. Блок 0..16","3a. Block 0..16","3a. Bloc 0..16","3a. Bloque 0..16"]],
    ["3b. 上传分片 16..32",["3b. Upload Chunk 16..32","3b. Блок 16..32","3b. Block 16..32","3b. Bloc 16..32","3b. Bloque 16..32"]],
    ["4. 校验并标记待安装",["4. Verify & Mark Pending","4. Проверить и пометить","4. Prüfen & vormerken","4. Vérifier et activer","4. Verificar y marcar"]],
    ["退出维护模式",["Exit Maintenance","Выйти из обсл.","Wartung beenden","Quitter maint.","Salir de mant."]],
    ["NOR 日志快照与防篡改审计",["NOR Log Snapshots & Tamper-Evident Audit","Снимки журналов NOR и аудит целостности","NOR-Protokollsnapshots & manipulationssicheres Audit","Instantanés NOR et audit inviolable","Instantáneas NOR y auditoría a prueba de manipulación"]],
    ["审计链完整",["AUDIT CHAIN VALID","ЦЕПЬ АУДИТА ЦЕЛА","AUDIT-KETTE GÜLTIG","CHAÎNE AUDIT VALIDE","CADENA AUDITORÍA OK"]],
    ["审计链异常",["AUDIT CHAIN BROKEN","ЦЕПЬ НАРУШЕНА","AUDIT-KETTE DEFEKT","CHAÎNE ROMPUE","CADENA DAÑADA"]],
    ["下载 NOR 快照",["Download NOR Snapshot","Скачать снимок NOR","NOR-Snapshot laden","Télécharger instantané NOR","Descargar instantánea NOR"]],
    ["未知时间日志：显示",["Unknown-UTC Logs: Shown","Без UTC: показаны","Unbek. UTC: Sichtbar","UTC inconnu : Affiché","Sin UTC: Visible"]],
    ["未知时间日志：隐藏",["Unknown-UTC Logs: Hidden","Без UTC: скрыты","Unbek. UTC: Ausgeblendet","UTC inconnu : Masqué","Sin UTC: Oculto"]],
    ["导出安全 CSV",["Export Safe CSV","Экспорт CSV","Sicheres CSV","Exporter CSV sûr","Exportar CSV seguro"]],
    ["导出 JSONL",["Export JSONL","Экспорт JSONL","JSONL exportieren","Exporter JSONL","Exportar JSONL"]],
    ["校验审计链",["Verify Audit Chain","Проверить аудит","Audit prüfen","Vérifier l'audit","Verificar auditoría"]],
    ["快照：%1 · 共 %2 条记录",["Snapshot: %1 · %2 records","Снимок: %1 · записей: %2","Snapshot: %1 · %2 Einträge","Instantané : %1 · %2 entrées","Instantánea: %1 · %2 registros"]],
    ["已下载板卡日志记录",["Downloaded Controller Records","Загруженные записи контроллера","Geladene Steuergeräte-Einträge","Enregistrements téléchargés","Registros descargados de la placa"]],
    ["CRC 正常",["CRC OK","CRC ОК","CRC OK","CRC OK","CRC OK"]],
    ["CRC 异常",["CRC ERR","CRC ОШ.","CRC FEHL.","CRC ERR","CRC ERR"]],
    ["安全导出预览 (R19)",["Safe Export Preview (R19)","Предпросмотр экспорта (R19)","Vorschau sicherer Export (R19)","Aperçu export sécurisé (R19)","Vista previa exportación segura (R19)"]],
    ["三通道工程诊断终端",["Three-Channel Diagnostics Terminal","Трёхканальный диагностический терминал","Dreikanal-Diagnoseterminal","Terminal de diagnostic trois canaux","Terminal de diagnóstico de tres canales"]],
    ["环境：%1",["ENV: %1","СРЕДА: %1","UMG.: %1","ENV : %1","ENT.: %1"]],
    ["通道与安全门控选择器",["Channel & Safety Gate Selector","Выбор канала и защитного шлюза","Kanal- & Sicherheitsgate-Auswahl","Sélecteur de canal et sécurité","Selector de canal y compuerta"]],
    ["Telnet (D34 只读)",["Telnet (D34 Read-Only)","Telnet (D34 чтение)","Telnet (D34 Lesen)","Telnet (D34 lecture)","Telnet (D34 lectura)"]],
    ["串口调试 (D51)",["Serial Debug (D51)","Serial отладка (D51)","Seriell-Debug (D51)","Série débogage (D51)","Serie depuración (D51)"]],
    ["CAN 台架代理",["CAN Bench Proxy","CAN-прокси стенда","CAN-Prüfstand-Proxy","Proxy CAN banc","Proxy CAN banco"]],
    ["切换至 ISOLATED_BENCH",["Switch to ISOLATED_BENCH","Перейти в ISOLATED_BENCH","Zu ISOLATED_BENCH wechseln","Passer en ISOLATED_BENCH","Cambiar a ISOLATED_BENCH"]],
    ["切换至 PRODUCTION",["Switch to PRODUCTION","Перейти в PRODUCTION","Zu PRODUCTION wechseln","Passer en PRODUCTION","Cambiar a PRODUCTION"]],
    ["telnet: status（允许）",["telnet: status (Allowed)","telnet: status (разреш.)","telnet: status (erlaubt)","telnet: status (autorisé)","telnet: status (permitido)"]],
    ["已接受",["ACCEPTED","ПРИНЯТО","AKZEPTIERT","ACCEPTÉ","ACEPTADO"]],
    ["空闲",["Idle","Ожидание","Leerlauf","Inactif","Inactivo"]],
    ["已拒绝",["DENIED","ОТКЛОНЕНО","ABGELEHNT","REFUSÉ","RECHAZADO"]],
    ["执行",["Run","Выполнить","Ausführen","Exécuter","Ejecutar"]],
    ["隔离台架 DTLS 核验",["Isolated bench DTLS check","Проверка DTLS на изолированном стенде","DTLS-Prüfung am isolierten Teststand","Vérification DTLS sur banc isolé","Verificación DTLS en banco aislado"]],
    ["正在核验…",["Checking…","Выполняется проверка…","Prüfung läuft…","Vérification en cours…","Verificando…"]],
    ["认证通过",["Authentication passed","Аутентификация выполнена","Authentifizierung erfolgreich","Authentification réussie","Autenticación correcta"]],
    ["认证失败",["Authentication failed","Ошибка аутентификации","Authentifizierung fehlgeschlagen","Échec de l’authentification","Error de autenticación"]],
    ["应用设置",["Settings","Настройки приложения","Einstellungen","Paramètres","Configuración"]],
    ["外观与显示",["Appearance & Display","Внешний вид и экран","Darstellung & Anzeige","Apparence et affichage","Apariencia y pantalla"]],
    ["选择界面色彩主题与导航栏默认布局",["Choose color mode and default navigation pane layout","Выберите цветовую тему и вид боковой панели","Farbmodus und Standard-Navigationslayout wählen","Choisir le thème de couleur et la barre latérale","Elegir el tema de color y el diseño lateral"]],
    ["显示风格",["App Theme","Тема оформления","Anwendungsdesign","Thème de l'application","Tema de la aplicación"]],
    ["跟随系统",["Follow System","Как в системе","Systemstandard","Système","Seguir sistema"]],
    ["启动时默认折叠侧边导航栏",["Start with Compact Navigation Pane","Сворачивать панель навигации при запуске","Navigationsleiste beim Start kompakt anzeigen","Barre de navigation compacte au démarrage","Iniciar con panel lateral compacto"]],
    ["语言与区域",["Language & Region","Язык и регион","Sprache & Region","Langue et région","Idioma y región"]],
    ["监控与告警偏好",["Monitoring & Alarm Preferences","Мониторинг и оповещения","Überwachung & Alarme","Surveillance et alarmes","Monitoreo y alarmas"]],
    ["配置车队遥测轮询周期与声光告警提示策略",["Configure telemetry polling rate and audible/visual alarm cues","Настройка периода опроса телеметрии и звуковых/световых тревог","Telemetrie-Abfrageintervall sowie akustische/visuelle Alarme","Configurer la fréquence de télémétrie et les alertes sonores/visuelles","Configurar frecuencia de telemetría y alertas sonoras/visuales"]],
    ["遥测刷新周期",["Telemetry Refresh Interval","Период обновления телеметрии","Telemetrie-Aktualisierung","Fréquence de rafraîchissement","Intervalo de actualización"]],
    ["声音告警提示",["Audible Alarm Alert","Звуковая тревога","Akustischer Alarm","Alerte sonore","Alerta sonora"]],
    ["告警视觉闪烁高亮",["Visual Alarm Flash Highlight","Визуальное мигание тревоги","Visuelles Alarmblinken","Clignotement visuel d'alarme","Destello visual de alarma"]],
    ["安全与日志导出",["Security & Log Export","Безопасность и экспорт журналов","Sicherheit & Protokollexport","Sécurité et export des journaux","Seguridad y exportación de registros"]],
    ["闲置自动锁定时间",["Idle Auto-Lock Timeout","Автоблокировка при простое","Automatische Sperre nach Leerlauf","Verrouillage automatique","Bloqueo por inactividad"]],
    ["%1 分钟",["%1 min","%1 мин","%1 Min.","%1 min","%1 min"]],
    ["默认日志导出格式",["Default Log Export Format","Формат экспорта по умолчанию","Standard-Exportformat","Format d'export par défaut","Formato de exportación"]],
    ["安全 CSV（防公式注入）",["Safe CSV (Anti-Formula)","Безопасный CSV","Sicheres CSV","CSV sécurisé","CSV seguro"]],
    ["规范 JSONL",["Canonical JSONL","Канонический JSONL","Kanonisches JSONL","JSONL canonique","JSONL canónico"]],
    ["配置存储与恢复出厂默认",["Persistence & Reset to Defaults","Хранение настроек и сброс","Speicherung & Zurücksetzen","Enregistrement et réinitialisation","Guardado y restablecimiento"]],
    ["重置为默认值",["Reset to Defaults","Сбросить по умолчанию","Auf Standard zurücksetzen","Réinitialiser par défaut","Restablecer valores"]],
    ["所有设置已重置为默认值并已保存",["All settings have been reset to defaults and saved","Все настройки сброшены к значениям по умолчанию","Alle Einstellungen wurden auf Standardwerte zurückgesetzt","Tous les paramètres ont été réinitialisés par défaut","Toda la configuración se restableció a los valores predeterminados"]],
    ["配置文件位置：%1",["Preferences File: %1","Файл настроек: %1","Konfigurationsdatei: %1","Fichier de préférences : %1","Archivo de preferencias: %1"]],
    ["已开启",["On","Вкл","Ein","Activé","Activado"]],
    ["已关闭",["Off","Выкл","Aus","Désactivé","Desactivado"]],
    ["正常有效",["Good","Достоверно","Gültig","Valide","Válido"]],
    ["数据过期",["Stale","Устарело","Veraltet","Périmé","Obsoleto"]],
    ["无效质量",["Invalid","Недостоверно","Ungültig","Invalide","Inválido"]],
    ["通信断连",["Disconnected","Отключено","Getrennt","Déconnecté","Desconectado"]],
    ["不支持",["Not Supported","Не поддерживается","Nicht unterstützt","Non supporté","No soportado"]],
    ["已屏蔽旁路",["Masked","Маскировано","Maskiert","Masqué","Enmascarado"]],
    ["信号缺失",["Missing","Отсутствует","Fehlend","Manquant","Ausente"]],
    ["未同步（未知绝对时间）",["Unsynchronized","Не синхронизировано","Unsynchronisiert","Non synchronisé","No sincronizado"]],
    ["有电保持估测",["Holdover","Удержание","Überbrückung","Maintien","Retención"]],
    ["时钟无效",["Invalid Clock","Недопустимое время","Ungültige Uhr","Horloge invalide","Reloj inválido"]],
    ["无外部时间源",["None","Нет источника","Keine Quelle","Aucune","Ninguna"]],
    ["客户优先时间源",["Customer Source","Источник заказчика","Kundenzeitquelle","Source client","Fuente del cliente"]],
    ["认证上位机授时",["Host Workstation","Станция оператора","Leitrechner","Poste hôte","Estación anfitriona"]],
    ["NTP（策略限制）",["NTP (Restricted)","NTP (ограничен)","NTP (eingeschränkt)","NTP (restreint)","NTP (restringido)"]],
    ["已受理执行中",["Accepted","Принято","Akzeptiert","Accepté","Aceptado"]],
    ["运行中",["Running","Выполняется","Läuft","En cours","En ejecución"]],
    ["执行成功",["Succeeded","Успешно","Erfolgreich","Réussi","Exitoso"]],
    ["执行失败",["Failed","Ошибка","Fehlgeschlagen","Échoué","Fallido"]],
    ["结果未知需对账",["Unknown","Неизвестно","Unbekannt","Inconnu","Desconocido"]],
    ["已取消",["Cancelled","Отменено","Abgebrochen","Annulé","Cancelado"]],
    ["上电复位",["Power On","Включение питания","Einschaltreset","Mise sous tension","Encendido"]],
    ["软件复位",["Software Reset","Программный сброс","Softwarereset","Réinitialisation logicielle","Reinicio por software"]],
    ["看门狗复位",["Watchdog Reset","Сброс по сторожевому таймеру","Watchdog-Reset","Réinitialisation watchdog","Reinicio por watchdog"]],
    ["欠压复位",["Brownout","Просадка питания","Unterspannung","Baisse de tension","Caída de tensión"]],
    ["外部引脚复位",["Pin Reset","Внешний сброс","Pin-Reset","Reset broche","Reinicio por pin"]],
    ["锁死复位",["Lockup","Сброс при зависании","Lockup-Reset","Blocage processeur","Bloqueo"]],
    ["未知复位",["Unknown","Неизвестно","Unbekannt","Inconnu","Desconocido"]],
    ["配置维护窗口",["Configuration","Настройка","Konfiguration","Configuration","Configuración"]],
    ["气瓶更换维护",["Bottle Service","Замена баллонов","Flaschenwartung","Entretien bouteilles","Servicio de botellas"]],
    ["固件升级窗口",["Firmware Update","Обновление прошивки","Firmware-Update","Mise à jour micrologicielle","Actualización de firmware"]],
    ["隔离输出测试",["Output Test","Тест выходов","Ausgangstest","Test de sorties","Prueba de salidas"]],
    ["就绪可用",["Available","Готов","Verfügbar","Disponible","Disponible"]],
    ["必须换瓶",["Replacement Required","Требуется замена","Austausch erforderlich","Remplacement requis","Reemplazo requerido"]],
    ["状态待对账",["Unknown","Неизвестно","Unbekannt","Inconnu","Desconocido"]],
    ["未喷放",["Not Started","Не запускался","Nicht gestartet","Non démarré","No iniciado"]],
    ["喷放已启动",["Started","Запущен","Gestartet","Démarré","Iniciado"]],
    ["喷放已完成",["Completed","Завершён","Abgeschlossen","Terminé","Completado"]],
    ["喷放异常中断",["Interrupted","Прерван","Unterbrochen","Interrompu","Interrumpido"]],
    ["喷放状态未知",["Unknown","Неизвестно","Unbekannt","Inconnu","Desconocido"]],
    ["确认已空瓶",["Known Empty","Подтверждён пустым","Sicher leer","Confirmé vide","Confirmado vacío"]],
    ["未确认空瓶",["Not Confirmed Empty","Не пустой","Nicht als leer bestätigt","Non confirmé vide","No confirmado vacío"]],
    ["余量未知",["Unknown","Неизвестно","Unbekannt","Inconnu","Desconocido"]],
    ["分片暂存中",["Staging","Загрузка фрагментов","Bereitstellung","Préparation","Cargando fragmentos"]],
    ["火警抢占暂停",["Paused by Fire","Пауза по пожару","Durch Brand pausiert","Suspendu (incendie)","Pausado por incendio"]],
    ["镜像已验真",["Verified","Проверено","Verifiziert","Vérifié","Verificado"]],
    ["等待重启安装",["Pending Install","Ожидает установки","Installation ausstehend","Installation en attente","Instalación pendiente"]],
    ["安装中（保护中断）",["Installing","Установка","Wird installiert","Installation","Instalando"]],
    ["试启动验证中",["Trial Boot","Пробный запуск","Teststart","Démarrage d'essai","Arranque de prueba"]],
    ["新镜像已确认",["Confirmed","Подтверждено","Bestätigt","Confirmé","Confirmado"]],
    ["已回滚旧版本",["Rolled Back","Выполнен откат","Zurückgesetzt","Restauré","Revertido"]],
    ["升级失败",["Failed","Сбой","Fehlgeschlagen","Échoué","Fallido"]],
    ["生产运行环境",["Production","Эксплуатация","Produktion","Production","Producción"]],
    ["物理隔离台架",["Isolated Bench","Изолированный стенд","Isolierter Prüfstand","Banc isolé","Banco aislado"]],
    ["远程启动",["Remote Start","Дистанционный пуск","Fernstart","Démarrage distant","Arranque remoto"]],
    ["远程停止",["Remote Stop","Дистанционный стоп","Fernstopp","Arrêt distant","Parada remota"]],
    ["业务复位",["Business Reset","Рабочий сброс","Betriebsrücksetzung","Réinitialisation métier","Reinicio operativo"]],
    ["添加旁路屏蔽",["Apply Bypass","Включить обход","Bypass setzen","Activer contournement","Activar bypass"]],
    ["解除旁路屏蔽",["Clear Bypass","Снять обход","Bypass aufheben","Lever contournement","Retirar bypass"]],
    ["只读诊断自检",["Read-Only Self Test","Самодиагностика","Nur-Lese-Selbsttest","Auto-test lecture seule","Autocomprobación solo lectura"]],
    ["离线许可激活与换机规则 (D28/D29/D48)",["Offline License Activation & Rebinding (D28/D29/D48)","Активация автономной лицензии и перенос (D28/D29/D48)","Offline-Lizenzaktivierung und Gerätewechsel (D28/D29/D48)","Activation de licence hors ligne et transfert (D28/D29/D48)","Activación de licencia sin conexión y cambio de equipo (D28/D29/D48)"]],
    ["本工作站完全离线运行。未授权状态下仅开放激活、语言切换、离线恢复与基础帮助；普通网卡变更存在测试容差，更换主板/整机须由发行方重绑重签并登记旧许可撤销。",["Runs 100% offline. Before licensing only activation, language, recovery and basic help are unlocked. Ordinary NIC changes obey tolerance; motherboard changes require issuer re-signing and revocation tracking.","Система полностью автономна. До активации открыты только активация, язык, восстановление и базовая справка.","Vollständiger Offline-Betrieb. Ohne gültige Lizenz stehen ausschließlich Aktivierung, Sprache, Wiederherstellung und Basishilfe offen.","Fonctionnement 100 % hors ligne. Avant activation, seuls l'activation, la langue, la récupération et l'aide de base sont ouverts.","Funciona 100 % sin conexión. Sin licencia solo están disponibles activación, idioma, recuperación y ayuda básica."]],
    ["许可到期 D30 收尾与时钟回拨恢复 (D30/D49)",["License Expiry Wrap-Up (D30) & Clock Rollback Recovery (D49)","Завершение транзакций D30 и восстановление после сбоя часов (D49)","Lizenzablauf-Abschluss (D30) und Zeitrückstellungs-Wiederherstellung (D49)","Clôture D30 et récupération d'horloge (D49)","Cierre de transacciones D30 y recuperación de reloj (D49)"]],
    ["许可过期或触发 TIME_SUSPECT 时立即禁止新业务，但允许依据 D30 规则对已提交过的 transaction_id 调用 GET_OPERATION 完成核对，板端自主灭火不受上位机许可影响；时间恢复凭据由发行方按请求签名签发。",["Expiration or TIME_SUSPECT blocks new business actions while allowing D30 query wrap-up for previously submitted transaction IDs. Board autonomous protection continues unaffected. Signed clock recovery tokens do not extend notAfter.","При истечении лицензии новые операции запрещены, но разрешён запрос статуса уже отправленных транзакций по правилу D30.","Nach Ablauf oder Zeitrückstellung bleiben neue Vorgänge gesperrt; bereits übermittelte Transaktionen dürfen gemäß D30 abgefragt werden.","À l'expiration ou détection de recul, les nouvelles actions sont bloquées mais les transactions déjà soumises restent consultables sous D30.","Al vencer la licencia se bloquean nuevas acciones, pero las transacciones previas pueden consultarse según D30."]],
    ["最后管理员一次性离线恢复 (D50/V39)",["Last-Administrator One-Time Offline Recovery (D50/V39)","Восстановление последнего администратора (D50/V39)","Einmalige Wiederherstellung des letzten Administrators (D50/V39)","Récupération unique du dernier administrateur (D50/V39)","Recuperación única del último administrador (D50/V39)"]],
    ["导出绑定 machineId、installationId 与当前 accountDbGeneration 的一次性请求码，由发行方签发恢复文件并原子消费。账号恢复绝不授予缺失的 License。",["Generates a single-use request bound to machineId, installationId and accountDbGeneration. Recovery resets account lock atomically and never bypasses missing License.","Формирует одноразовый запрос с привязкой к машине и поколению базы. Восстановление учётной записи не заменяет лицензию.","Erzeugt eine einmalige, maschinengebundene Anfrage. Kontowiederherstellung ersetzt niemals eine fehlende Lizenz.","Génère une demande unique liée à la machine et à la génération de base. Ne débloque pas les modules sans licence.","Genera solicitud única vinculada al equipo. Recuperar administrador no omite el requisito de licencia."]],
    ["六语实时切换与原始协议保留规则 (D07/V22)",["Six-Language Live Switching & Raw Protocol Token Rule (D07/V22)","Переключение шести языков и неизменность токенов протокола (D07/V22)","Sechssprachige Umschaltung und unveränderte Protokoll-Tokens (D07/V22)","Changement de langue en direct et conservation des jetons bruts (D07/V22)","Cambio de idioma en vivo y preservación de tokens de protocolo (D07/V22)"]],
    ["界面完整支持中文、英语、俄语、德语、法语、西班牙语；原始命令字（如 CONTROL_EXECUTE）、JSON 键与协议小数格式固定按 C 区域 '.' 格式化，不随界面语言逗号本地化。",["Supports zh-CN, en, ru, de, fr, es. Raw command identifiers, JSON keys and protocol decimal values remain locale-invariant (dot separator).","Поддерживаются 6 языков. Имена команд протокола и JSON-числа всегда используют точку в качестве разделителя.","Unterstützt 6 Sprachen. Rohe Befehlsnamen und JSON-/Protokollzahlen bleiben stets sprachunabhängig (Punkt als Dezimaltrennzeichen).","Prend en charge 6 langues. Les noms bruts de commandes et les nombres protocole/JSON restent invariants.","Soporta 6 idiomas. Los tokens de protocolo y decimales JSON mantienen siempre el punto invariante."]],
    ["管理错误码与故障排查手册 (33 项板端 + 桌面域)",["Management Error Code & Troubleshooting Manual","Справочник кодов ошибок управления и диагностики","Handbuch der Verwaltungsfehlercodes und Fehlerbehebung","Manuel des codes d'erreur de gestion et diagnostic","Manual de códigos de error y solución de problemas"]],
    ["每条板端错误码对应独立说明、可能原因、可否按同 transaction_id 安全重试，以及建议现场核对措施。",["Every wire error code includes summary, root cause, safe retryability (preserving txId), and recommended operator recovery steps.","Каждый код ошибки содержит описание причины, допустимость повтора и рекомендации оператору.","Jeder Fehlercode bietet Zusammenfassung, Ursache, Wiederholbarkeit (mit gleicher txId) und konkrete Handlungsanweisung.","Chaque code d'erreur fournit cause, possibilité de réessai idempotent et action recommandée.","Cada código incluye resumen, causa probable, reintentabilidad idempotente y acción recomendada."]],
    ["版本兼容矩阵、平台覆盖与第三方声明 (V21/D08/G5)",["Version Compatibility Matrix, Platform Status & Notices (V21/D08/G5)","Матрица совместимости версий, платформ и уведомления (V21/D08/G5)","Versionskompatibilität, Plattformstatus und Hinweise (V21/D08/G5)","Matrice de compatibilité, plateformes et notices tierces (V21/D08/G5)","Matriz de compatibilidad, plataformas y avisos (V21/D08/G5)"]],
    ["Windows 10 x64 已完成离线自含包独立构建与离屏实测；Windows 11、Ubuntu 22.04/24.04 x64 与 macOS Apple Silicon 维持“未实测、用户豁免”记录；7 项客户 G5 单位/ICD/真值表继续隔离。",["Windows 10 x64 standalone package verified in clean PATH; Windows 11, Ubuntu 22.04/24.04 x64 and macOS Apple Silicon remain user-waived at G0. Seven G5 customer items remain isolated.","Пакет для Windows 10 x64 проверен автономно; прочие целевые ОС имеют статус освобождения G0.","Windows 10 x64 Paket unter sauberem PATH geprüft; Windows 11, Ubuntu 22.04/24.04 x64 und macOS Apple Silicon behalten den Status 'Benutzer-Ausnahme G0'.","Paquet autonome Windows 10 x64 vérifié ; Windows 11, Ubuntu et macOS Apple Silicon restent exemptés au jalon G0.","Paquete independiente Windows 10 x64 verificado; Windows 11, Ubuntu y macOS Apple Silicon permanecen con exención de usuario G0."]],
    ["车队监控、告警确认与无电池时间同步 (R16/V37)",["Fleet Monitoring, Alarm Ack & Battery-less Time Sync (R16/V37)","Мониторинг, квитирование тревог и часы без батареи (R16/V37)","Flottenüberwachung, Alarmquittierung und batterielose Uhrzeit (R16/V37)","Surveillance de flotte, acquittement et horloge sans pile (R16/V37)","Monitoreo de flota, confirmación de alarmas y reloj sin batería (R16/V37)"]],
    ["掉线转 OFFLINE_CACHED 保留最后有效气瓶与状态字段；无电池板卡冷启动为 UNSYNC，优先级 CUSTOMER > HOST，断源进入 HOLDOVER 超限回退 UNSYNC。",["Offline disconnects display OFFLINE_CACHED preserving last known bottle states without zeroing; battery-less boards boot UNSYNC and prioritize CUSTOMER over HOST.","При отключении отображается кэш OFFLINE_CACHED без обнуления; приоритет синхронизации: CUSTOMER > HOST.","Bei Verbindungsabbruch bleibt OFFLINE_CACHED mit letzten bekannten Werten erhalten; Zeitpriorität CUSTOMER vor HOST.","En cas de coupure, OFFLINE_CACHED préserve les dernières valeurs ; priorité temporelle CUSTOMER > HOST.","Al desconectarse, OFFLINE_CACHED conserva los últimos valores conocidos; prioridad horaria CUSTOMER > HOST."]],
    ["远控幂等收敛、自动火警优先与气瓶更换 (V16/V33/V34)",["Remote Control Convergence, Fire Priority & Bottle Lifecycle (V16/V33/V34)","Управление, сверка операций, приоритет пожара и баллоны (V16/V33/V34)","Steuerungskonvergenz, Brandpriorität und Flaschenwartung (V16/V33/V34)","Contrôle distant, priorité incendie et cycle bouteilles (V16/V33/V34)","Control remoto, prioridad de incendio y ciclo de botellas (V16/V33/V34)"]],
    ["ACK 丢失返回 E_TIMEOUT 时须用原 txId 查 GET_OPERATION 收敛，严禁重新发新动作；自动火警激活时停止/旁路强制失败；单人换瓶两阶段检查反馈并递增 bottle_generation。",["On ACK timeout resolve via GET_OPERATION with the same txId. Active automatic fire rejects remote stop/reset/bypass. Bottle replacement advances bottle_generation and isolates stale async events.","При потере ACK используйте GET_OPERATION с тем же txId. Замена баллона увеличивает счётчик поколения.","Bei ACK-Verlust stets GET_OPERATION mit derselben txId nutzen. Flaschentausch erhöht bottle_generation.","En cas de perte ACK, appelez GET_OPERATION avec le même txId. Le remplacement incrémente la génération.","Si se pierde ACK, resuelva con GET_OPERATION usando el mismo txId. El reemplazo incrementa la generación."]],
    ["JSONC 保注释双向编辑与工作流仿真 (V14/V16/V35)",["Comment-Preserving JSONC Bidirectional Editing & Workflow Sim (V14/V16/V35)","Двустороннее редактирование JSONC и симуляция процессов (V14/V16/V35)","Kommentarerhaltende JSONC-Bearbeitung und Workflow-Simulation (V14/V16/V35)","Édition JSONC bidirectionnelle et simulation de flux (V14/V16/V35)","Edición bidireccional JSONC y simulación de flujo (V14/V16/V35)"]],
    ["结构化表单编辑保留原 JSONC 注释与排版；源码出错时在精确行列提示且不覆盖有效表单；点击发布生成标准 JSON 与一致 runtimeHash。",["Structured form edits preserve JSONC comments; invalid raw syntax marks line/column diagnostics without overwriting valid form values.","Редактирование сохраняет комментарии JSONC и проверяет бюджеты перед публикацией.","Formularänderungen erhalten JSONC-Kommentare; fehlerhafte Syntax überschreibt keine gültigen Felder.","L'édition conserve les commentaires JSONC et les positions source tout en validant le schéma.","La edición conserva los comentarios JSONC y valida el presupuesto estático antes de publicar."]],
    ["受控固件升级、火警暂停续传与断电原子恢复 (V08/V29/V38)",["Controlled Firmware Upgrade, Fire Pause Resume & Recovery (V08/V29/V38)","Обновление прошивки, пауза по пожару и восстановление (V08/V29/V38)","Gesteuerte Firmware-Aktualisierung und Ausfallsicherheit (V08/V29/V38)","Mise à niveau contrôlée, reprise et récupération (V08/V29/V38)","Actualización controlada de firmware y recuperación ante fallos (V08/V29/V38)"]],
    ["必须先进入 FIRMWARE_UPDATE 维护上下文；校验 security_counter 防降级与板型签名；升级中遇火警立刻转 PAUSED_FIRE 保留已落盘 offset，火警清除后重新授权续传至 PENDING_INSTALL。",["Requires FIRMWARE_UPDATE context, anti-rollback counter, valid boardId and signature. Automatic fire pauses transfer at PAUSED_FIRE preserving persisted_offset cleanly.","Требуется окно FIRMWARE_UPDATE; при пожаре передача останавливается в PAUSED_FIRE с сохранением смещения.","Erfordert Wartungskontext FIRMWARE_UPDATE; ein Brandalarm pausiert unter Erhalt von persisted_offset in PAUSED_FIRE.","Nécessite FIRMWARE_UPDATE ; un incendie suspend l'envoi à PAUSED_FIRE en conservant l'offset persistant.","Exige contexto FIRMWARE_UPDATE; un incendio pausa el envío en PAUSED_FIRE conservando persisted_offset."]],
    ["不可变分片日志快照、未知时间筛选与安全 CSV 导出 (R19/V25)",["Immutable Log Snapshots, Unknown-Time Filter & Safe CSV Export (R19/V25)","Снимки журналов, фильтр неизвестного времени и безопасный CSV (R19/V25)","Unveränderliche Protokollschnappschüsse und sicherer CSV-Export (R19/V25)","Instantanés immuables, filtre horaire et export CSV sûr (R19/V25)","Instantáneas inmutables, filtro temporal y CSV seguro (R19/V25)"]],
    ["通过 OPEN_LOG_SNAPSHOT 锁定可读区段并核对逐片 SHA-256 与 128 B 记录 CRC32；支持勾选包含冷启动 UNSYNC 无 UTC 记录；CSV 自动对 '= + - @' 开头单元前置单引号防注入。",["Verifies per-chunk SHA-256 & 128B record CRC32; includeUnknownTime controls cold-start UNSYNC rows; CSV neutralizes '= + - @' formula prefixes.","Проверяется SHA-256 каждого фрагмента и CRC32 записей; экспорт CSV нейтрализует формулы.","Prüft Block-SHA-256 und 128B-CRC32; CSV schützt automatisch vor Formelinjektionen ('= + - @').","Vérifie SHA-256 par bloc et CRC32 ; l'export CSV neutralise les préfixes de formule '= + - @'.","Verifica SHA-256 y CRC32; el CSV neutraliza prefijos de fórmulas '= + - @'."]],
    ["D34 只读 Telnet / 串口 / Windows CAN 代理终端 (D34/D51/V13)",["D34 Read-Only Telnet, Serial & Windows CAN Proxy Terminal (D34/D51/V13)","Терминал Telnet D34, Serial и прокси Windows CAN (D34/D51/V13)","D34-Nur-Lese-Telnet, Seriell & Windows-CAN-Proxy (D34/D51/V13)","Terminal Telnet D34, Série et proxy Windows CAN (D34/D51/V13)","Terminal Telnet D34, Serie y proxy CAN Windows (D34/D51/V13)"]],
    ["Telnet 严格限定 info/health/status/logs.tail 只读白名单；PRODUCTION 下严禁 raw CAN 与 bench 注入；Windows USBCAN-2E-U 代理实行多读者 + 单写者租约与断线自动停发。",["Telnet strictly restricts commands to info/health/status/logs.tail. Production blocks raw/bench CAN injection; USBCAN-2E-U enforces single-writer leases and stops periodic TX immediately on disconnect.","Telnet разрешает только команды чтения; в PRODUCTION инъекция CAN заблокирована.","Telnet erlaubt nur info/health/status/logs.tail; im Produktivbetrieb bleibt rohe CAN-Injektion gesperrt.","Telnet limite aux commandes lecture seule ; le proxy CAN impose un bail d'écriture unique.","Telnet restringe a solo lectura; el proxy CAN aplica arrendamiento único de escritura y paro automático."]],
  ]);
  // Prototype vocabulary is kept alongside the Chinese source for offline review.
  const vocabulary = `
工作台导航|Workbench navigation|Навигация рабочей станции|Arbeitsbereichsnavigation|Navigation de la console|Navegación de la consola
跳到工作区|Skip to workspace|Перейти в рабочую область|Zum Arbeitsbereich|Accéder à l’espace de travail|Ir al espacio de trabajo
轨道消防工作台|Rail fire protection console|Пульт пожарной защиты поездов|Bahnbrandschutz-Leitstand|Console incendie ferroviaire|Consola de incendios ferroviarios
轨道消防上位机|Rail fire protection console|Пульт пожарной защиты поездов|Bahnbrandschutz-Leitstand|Console incendie ferroviaire|Consola de incendios ferroviarios
运行总览|Overview|Обзор|Übersicht|Vue d’ensemble|Vista general
设备监控|Device monitor|Мониторинг устройств|Geräteüberwachung|Suivi des équipements|Monitor de equipos
告警中心|Alarms|Тревоги|Alarme|Alarmes|Alarmas
参数配置|Parameters|Параметры|Parameter|Paramètres|Parámetros
协议设计|Protocol designer|Редактор протоколов|Protokolleditor|Éditeur de protocoles|Editor de protocolos
流程设计|Workflow designer|Редактор процессов|Ablaufeditor|Éditeur de séquences|Editor de secuencias
控制与气瓶|Control & cylinders|Управление и баллоны|Steuerung und Flaschen|Commande et bouteilles|Control y botellas
升级中心|Updates|Обновления|Updates|Mises à jour|Actualizaciones
日志与审计|Logs & audit|Журналы и аудит|Protokolle und Audit|Journaux et audit|Registros y auditoría
终端工具|Terminals|Терминалы|Terminals|Terminaux|Terminales
系统管理|Administration|Администрирование|Verwaltung|Administration|Administración
设置|Settings|Настройки|Einstellungen|Paramètres|Configuración
账号设置|Account settings|Настройки учётных записей|Kontoeinstellungen|Paramètres de compte|Configuración de la cuenta
许可设置|License settings|Настройки лицензии|Lizenzeinstellungen|Paramètres de licence|Configuración de licencia
许可证|License|Лицензия|Lizenz|Licence|Licencia
常规|General|Общие|Allgemein|Général|General
通用|General|Общие|Allgemein|Général|General
跟随系统|Use system setting|Как в системе|Systemeinstellung verwenden|Suivre le système|Usar la configuración del sistema
关于|About|О программе|Info|À propos|Acerca de
版本与兼容性|Versions and compatibility|Версии и совместимость|Versionen und Kompatibilität|Versions et compatibilité|Versiones y compatibilidad
离线帮助|Offline help|Автономная справка|Offline-Hilfe|Aide hors ligne|Ayuda sin conexión
帮助|Help|Справка|Hilfe|Aide|Ayuda
登录与许可|Sign-in & license|Вход и лицензия|Anmeldung und Lizenz|Connexion et licence|Acceso y licencia
项目选择|Projects|Выбор проекта|Projektauswahl|Choix du projet|Selección de proyecto
新建项目|New project|Новый проект|Neues Projekt|Nouveau projet|Nuevo proyecto
创建项目|Create project|Создать проект|Projekt erstellen|Créer le projet|Crear proyecto
项目名称|Project name|Название проекта|Projektname|Nom du projet|Nombre del proyecto
示例项目|Example project|Пример проекта|Beispielprojekt|Projet d’exemple|Proyecto de ejemplo
请输入项目名称。|Enter a project name.|Введите название проекта.|Geben Sie einen Projektnamen ein.|Saisissez un nom de projet.|Introduzca un nombre de proyecto.
请选择项目模板。|Select a project template.|Выберите шаблон проекта.|Wählen Sie eine Projektvorlage aus.|Sélectionnez un modèle de projet.|Seleccione una plantilla de proyecto.
项目名称已存在。|This project name already exists.|Проект с таким названием уже существует.|Dieser Projektname ist bereits vergeben.|Ce nom de projet existe déjà.|Ya existe un proyecto con ese nombre.
无法保存新项目。|Could not save the new project.|Не удалось сохранить новый проект.|Das neue Projekt konnte nicht gespeichert werden.|Impossible d’enregistrer le nouveau projet.|No se pudo guardar el proyecto nuevo.
无法保存当前项目。|Could not save the current project selection.|Не удалось сохранить выбор текущего проекта.|Die aktuelle Projektauswahl konnte nicht gespeichert werden.|Impossible d’enregistrer la sélection du projet actuel.|No se pudo guardar la selección del proyecto actual.
项目已创建|Project created|Проект создан|Projekt erstellt|Projet créé|Proyecto creado
项目已创建，当前事务结束后可切换。|Project created. Switch to it after the current operation finishes.|Проект создан. Переключитесь на него после завершения текущей операции.|Projekt erstellt. Wechseln Sie nach Abschluss des laufenden Vorgangs.|Projet créé. Ouvrez-le après la fin de l’opération en cours.|Proyecto creado. Ábralo cuando finalice la operación actual.
运行监控|Operations|Мониторинг|Betriebsüberwachung|Supervision|Supervisión
工程配置|Engineering|Проектирование|Projektierung|Ingénierie|Ingeniería
维护工具|Maintenance|Обслуживание|Wartung|Maintenance|Mantenimiento
系统|System|Система|System|Système|Sistema
工作台|Workbench|Рабочая станция|Arbeitsbereich|Console|Consola
工作区|Workspace|Рабочая область|Arbeitsbereich|Espace de travail|Área de trabajo
当前项目|Current project|Текущий проект|Aktuelles Projekt|Projet actuel|Proyecto actual
监控|Monitoring|Мониторинг|Überwachung|Supervision|Supervisión
当前设备|Current device|Текущее устройство|Aktuelles Gerät|Équipement actuel|Equipo actual
目标设备|Target device|Целевое устройство|Zielgerät|Équipement cible|Equipo de destino
切换视图|Change view|Сменить вид|Ansicht wechseln|Changer de vue|Cambiar vista
视图|View|Вид|Ansicht|Vue|Vista
操作|Action|Действие|Aktion|Action|Acción
操作员|Operator|Оператор|Bediener|Opérateur|Operador
观察员|Observer|Наблюдатель|Beobachter|Observateur|Observador
维护人员|Technician|Техник|Wartungspersonal|Technicien|Técnico
工程师|Engineer|Инженер|Ingenieur|Ingénieur|Ingeniero
管理员|Administrator|Администратор|Administrator|Administrateur|Administrador
用户|User|Пользователь|Benutzer|Utilisateur|Usuario
角色|Role|Роль|Rolle|Rôle|Rol
语言|Language|Язык|Sprache|Langue|Idioma
环线基准项目|Ring line baseline|Базовый проект кольцевой линии|Ringlinie – Basismodell|Projet de base de ligne circulaire|Proyecto base de línea circular
烟感支援项目|Smoke detection & assistance|Дым и межвагонная помощь|Rauchmeldung und Unterstützung|Détection de fumée et assistance|Detección de humo y asistencia
本地模拟|Local simulation|Локальная имитация|Lokale Simulation|Simulation locale|Simulación local
模拟数据|Simulated data|Модельные данные|Simulierte Daten|Données simulées|Datos simulados
模拟环境|Simulation|Имитация|Simulation|Simulation|Simulación
离线原型|Offline prototype|Автономный прототип|Offline-Prototyp|Prototype hors ligne|Prototipo sin conexión
评审原型|Review prototype|Прототип для просмотра|Review-Prototyp|Prototype de revue|Prototipo de revisión
原型评审|Prototype review|Оценка прототипа|Prototyp-Prüfung|Revue du prototype|Revisión del prototipo
评审意见|Review notes|Замечания|Anmerkungen|Observations|Comentarios
添加意见|Add note|Добавить замечание|Anmerkung hinzufügen|Ajouter une remarque|Añadir comentario
导出意见|Export notes|Экспорт замечаний|Anmerkungen exportieren|Exporter les remarques|Exportar comentarios
未保存|Unsaved|Не сохранено|Ungespeichert|Non enregistré|Sin guardar
当前页面|Current page|Текущая страница|Aktuelle Seite|Page actuelle|Página actual
模拟工作站|Simulated workstation|Имитационная станция|Simulationsstation|Station simulée|Estación simulada
板卡|Board|Контроллер|Baugruppe|Carte|Placa
气瓶|Cylinder|Баллон|Flasche|Bouteille|Botella
设备|Device|Устройство|Gerät|Équipement|Equipo
全部设备|All devices|Все устройства|Alle Geräte|Tous les équipements|Todos los equipos
全部|All|Все|Alle|Tous|Todos
设备列表|Device list|Список устройств|Geräteliste|Liste des équipements|Lista de equipos
设备详情|Device details|Сведения об устройстве|Gerätedetails|Détails de l’équipement|Detalles del equipo
在线设备|Online devices|Устройства на связи|Verbundene Geräte|Équipements en ligne|Equipos conectados
离线设备|Offline devices|Устройства вне сети|Getrennte Geräte|Équipements hors ligne|Equipos desconectados
设备状态|Device status|Состояние устройств|Gerätestatus|État des équipements|Estado del equipo
设备编号|Device ID|ID устройства|Geräte-ID|ID de l’équipement|ID del equipo
设备名称|Device name|Имя устройства|Gerätename|Nom de l’équipement|Nombre del equipo
设备标识|Device ID|ID устройства|Gerätekennung|Identifiant de l’équipement|ID del equipo
连接状态|Connection|Связь|Verbindung|Connexion|Conexión
发现设备|Discover devices|Поиск устройств|Geräte suchen|Détecter les équipements|Detectar equipos
最后更新|Last update|Обновлено|Letzte Aktualisierung|Dernière mise à jour|Última actualización
最后刷新|Last refresh|Обновлено|Zuletzt aktualisiert|Dernière actualisation|Última actualización
刷新数据|Refresh data|Обновить данные|Daten aktualisieren|Actualiser les données|Actualizar datos
实时刷新|Live refresh|Автообновление|Live-Aktualisierung|Actualisation en direct|Actualización en vivo
自动刷新|Auto refresh|Автообновление|Automatisch aktualisieren|Actualisation automatique|Actualización automática
最近事件|Recent events|Последние события|Letzte Ereignisse|Événements récents|Eventos recientes
最新事件|Latest events|Новые события|Neueste Ereignisse|Derniers événements|Últimos eventos
事件记录|Event log|Журнал событий|Ereignisprotokoll|Journal des événements|Registro de eventos
查看全部|View all|Показать все|Alle anzeigen|Tout afficher|Ver todo
查看详情|View details|Подробнее|Details anzeigen|Afficher les détails|Ver detalles
返回总览|Back to overview|К обзору|Zur Übersicht|Retour à la vue d’ensemble|Volver al resumen
列车编组|Train consist|Состав поезда|Zugverband|Composition de la rame|Composición del tren
编组状态|Consist status|Состояние состава|Zugstatus|État de la rame|Estado del tren
车厢|Car|Вагон|Wagen|Voiture|Coche
选择车厢|Select car|Выбрать вагон|Wagen auswählen|Choisir une voiture|Seleccionar coche
运行状态|Operating status|Состояние работы|Betriebszustand|État de fonctionnement|Estado operativo
未确认告警|Unacknowledged alarms|Неподтверждённые тревоги|Unquittierte Alarme|Alarmes non acquittées|Alarmas sin reconocer
活动告警|Active alarms|Активные тревоги|Aktive Alarme|Alarmes actives|Alarmas activas
待处理告警|Pending alarms|Тревоги в ожидании|Offene Alarme|Alarmes en attente|Alarmas pendientes
可用气瓶|Available cylinders|Доступные баллоны|Verfügbare Flaschen|Bouteilles disponibles|Botellas disponibles
维护提示|Maintenance alert|Требуется обслуживание|Wartungshinweis|Alerte de maintenance|Aviso de mantenimiento
在线|Online|На связи|Online|En ligne|En línea
离线|Offline|Вне сети|Offline|Hors ligne|Sin conexión
数据过期|Stale data|Данные устарели|Veraltete Daten|Données périmées|Datos obsoletos
自动火警|Automatic fire alarm|Автоматическая пожарная тревога|Automatischer Brandalarm|Alarme incendie automatique|Alarma automática de incendio
火警|Fire alarm|Пожарная тревога|Brandalarm|Alarme incendie|Alarma de incendio
告警|Alarm|Тревога|Alarm|Alarme|Alarma
警告|Warning|Предупреждение|Warnung|Avertissement|Advertencia
故障|Fault|Неисправность|Störung|Défaut|Fallo
正常|Normal|Норма|Normal|Normal|Normal
信息|Info|Информация|Info|Information|Información
诊断|Diagnostics|Диагностика|Diagnose|Diagnostic|Diagnóstico
通信|Communication|Связь|Kommunikation|Communication|Comunicación
审计|Audit|Аудит|Audit|Audit|Auditoría
级别|Level|Уровень|Stufe|Niveau|Nivel
类型|Type|Тип|Typ|Type|Tipo
时间|Time|Время|Zeit|Heure|Hora
状态|Status|Состояние|Status|État|Estado
位置|Location|Расположение|Position|Emplacement|Ubicación
详情|Details|Подробности|Details|Détails|Detalles
事件|Event|Событие|Ereignis|Événement|Evento
分类|Category|Категория|Kategorie|Catégorie|Categoría
设备时间已同步|Device clock synchronized|Часы устройства синхронизированы|Geräteuhr synchronisiert|Horloge de l’équipement synchronisée|Reloj del equipo sincronizado
维护链路心跳中断|Maintenance heartbeat lost|Нет сигнала служебной связи|Wartungsverbindung unterbrochen|Signal de vie de maintenance perdu|Señal de vida de mantenimiento perdida
只读自检通过|Read-only self-test passed|Проверка чтения пройдена|Nur-Lese-Selbsttest bestanden|Autotest en lecture seule réussi|Autoprueba de lectura superada
探测器数据过期|Detector data stale|Данные извещателя устарели|Melderdaten veraltet|Données du détecteur périmées|Datos del detector obsoletos
探测器 03 数据过期|Detector 03 data stale|Данные извещателя 03 устарели|Daten von Melder 03 veraltet|Données du détecteur 03 périmées|Datos del detector 03 obsoletos
维护网络离线|Maintenance network offline|Служебная сеть недоступна|Wartungsnetz offline|Réseau de maintenance hors ligne|Red de mantenimiento desconectada
气瓶 B 等待更换|Cylinder B awaits replacement|Баллон B ожидает замены|Flasche B zum Austausch fällig|Bouteille B en attente de remplacement|Botella B pendiente de sustitución
自动火警已成立|Automatic fire alarm active|Активна автоматическая пожарная тревога|Automatischer Brandalarm aktiv|Alarme incendie automatique active|Alarma automática de incendio activa
已喷放|Discharged|Разряжен|Ausgelöst|Déchargée|Descargada
未喷放|Not discharged|Не разряжен|Nicht ausgelöst|Non déchargée|Sin descargar
活动|Active|Активно|Aktiv|Actif|Activo
已确认|Acknowledged|Подтверждено|Quittiert|Acquitté|Reconocida
未确认|Unacknowledged|Не подтверждено|Unquittiert|Non acquitté|Sin reconocer
状态筛选|Status filter|Фильтр состояния|Statusfilter|Filtre d’état|Filtro de estado
确认告警|Acknowledge alarm|Подтвердить тревогу|Alarm quittieren|Acquitter l’alarme|Reconocer alarma
只读|Read-only|Только чтение|Schreibgeschützt|Lecture seule|Solo lectura
可编辑|Editable|Редактируется|Bearbeitbar|Modifiable|Editable
监测待命|Standby|Дежурный режим|Bereitschaft|Veille|En espera
事件核验|Verify event|Проверка события|Ereignis prüfen|Vérifier l’événement|Verificar evento
记录结果|Record result|Запись результата|Ergebnis erfassen|Consigner le résultat|Registrar resultado
等待复核|Await review|Ожидание проверки|Prüfung abwarten|Attente de vérification|Pendiente de revisión
样本有效|Sample valid|Данные действительны|Probe gültig|Échantillon valide|Muestra válida
样本过期|Sample stale|Данные устарели|Probe veraltet|Échantillon périmé|Muestra obsoleta
记录事件|Record event|Запись события|Ereignis erfassen|Consigner l’événement|Registrar evento
记录超时|Record timeout|Запись тайм-аута|Zeitüberschreitung erfassen|Consigner le délai dépassé|Registrar tiempo de espera agotado
记录确认|Record acknowledgement|Запись подтверждения|Quittierung erfassen|Consigner l’acquittement|Registrar confirmación
任意|Any|Любой|Beliebig|Quelconque|Cualquiera
支援预约|Reserve assistance|Резервирование помощи|Unterstützung reservieren|Réserver une assistance|Reservar asistencia
结果跟踪|Track result|Отслеживание результата|Ergebnis verfolgen|Suivi du résultat|Seguimiento del resultado
结果待查|Result pending|Ожидание результата|Ergebnis ausstehend|Résultat en attente|Resultado pendiente
有未保存修改|Unsaved changes|Есть несохранённые изменения|Ungespeicherte Änderungen|Modifications non enregistrées|Cambios sin guardar
已保存草稿|Draft saved|Черновик сохранён|Entwurf gespeichert|Brouillon enregistré|Borrador guardado
模板基线|Template baseline|Базовый шаблон|Vorlagenbasis|Modèle de référence|Plantilla base
校验草稿|Validate draft|Проверить черновик|Entwurf prüfen|Valider le brouillon|Validar borrador
保存并同步监控|Save and sync monitor|Сохранить и синхронизировать монитор|Speichern und Monitor synchronisieren|Enregistrer et synchroniser la surveillance|Guardar y sincronizar el monitor
多语言名称|Names by language|Названия на разных языках|Namen nach Sprache|Noms par langue|Nombres por idioma
未填写时使用显示名称。|Blank translations use the display name.|Для незаполненных переводов используется основное название.|Ohne Übersetzung wird der Anzeigename verwendet.|Sans traduction, le nom d’affichage est utilisé.|Si falta una traducción, se usa el nombre visible.
未填写时使用用途名称。|Blank translations use the purpose name.|Для незаполненных переводов используется название назначения.|Ohne Übersetzung wird der Verwendungsname verwendet.|Sans traduction, le nom d’usage est utilisé.|Si falta una traducción, se usa el nombre de uso.
保存|Save|Сохранить|Speichern|Enregistrer|Guardar
请检查多语言名称，每项最多 40 个字符。|Check the translations. Each name can be up to 40 characters.|Проверьте переводы. Максимум 40 символов в названии.|Prüfen Sie die Übersetzungen. Jeder Name darf bis zu 40 Zeichen haben.|Vérifiez les traductions. Chaque nom est limité à 40 caractères.|Revise las traducciones. Cada nombre admite hasta 40 caracteres.
数字输入与输出|Digital inputs and outputs|Цифровые входы и выходы|Digitale Ein- und Ausgänge|Entrées et sorties numériques|Entradas y salidas digitales
数字输入|Digital inputs|Цифровые входы|Digitale Eingänge|Entrées numériques|Entradas digitales
数字输出|Digital outputs|Цифровые выходы|Digitale Ausgänge|Sorties numériques|Salidas digitales
板载按钮|On-board button|Кнопка на плате|Taste auf der Platine|Bouton intégré|Botón integrado
接点输入|Contact input|Контактный вход|Kontakteingang|Entrée par contact|Entrada de contacto
状态输入|Status input|Вход состояния|Statuseingang|Entrée d’état|Entrada de estado
按钮输入|Button input|Кнопочный вход|Tasteneingang|Entrée de bouton|Entrada de pulsador
继电器输出|Relay output|Релейный выход|Relaisausgang|Sortie relais|Salida de relé
常开接点|Normally open contact|Нормально разомкнутый контакт|Schließer|Contact normalement ouvert|Contacto normalmente abierto
常闭接点|Normally closed contact|Нормально замкнутый контакт|Öffner|Contact normalement fermé|Contacto normalmente cerrado
低电平有效|Active low|Активный низкий уровень|Aktiv Low|Actif à l’état bas|Activo en nivel bajo
继电器驱动 · 高有效|Relay drive · active high|Драйвер реле · активный высокий уровень|Relaistreiber · Aktiv High|Commande relais · active à l’état haut|Accionamiento de relé · activo en alto
消抖时间（ms）|Debounce (ms)|Подавление дребезга (мс)|Entprellzeit (ms)|Anti-rebond (ms)|Antirrebote (ms)
连击间隔（ms）|Click interval (ms)|Интервал между нажатиями (мс)|Klickabstand (ms)|Intervalle entre appuis (ms)|Intervalo entre pulsaciones (ms)
长按时长（ms）|Long-press duration (ms)|Длительное нажатие (мс)|Dauer für langen Tastendruck (ms)|Durée de l’appui long (ms)|Duración de pulsación larga (ms)
多击次数|Multiple-press count|Число нажатий|Anzahl der Tastendrücke|Nombre d’appuis multiples|Número de pulsaciones
用途名称|Purpose name|Название назначения|Verwendungsname|Nom d’usage|Nombre de uso
输入类型|Input type|Тип входа|Eingangstyp|Type d’entrée|Tipo de entrada
手势与流程事件|Gestures and workflow events|Жесты и события процесса|Gesten und Prozessereignisse|Gestes et événements du processus|Gestos y eventos del flujo
从列表选择流程事件，或输入新的事件标识。|Select a workflow event or enter a new event ID.|Выберите событие процесса или введите новый идентификатор.|Wählen Sie ein Prozessereignis oder geben Sie eine neue Ereignis-ID ein.|Sélectionnez un événement du processus ou saisissez un nouvel identifiant.|Seleccione un evento del flujo o introduzca un identificador nuevo.
手势时序|Gesture timing|Интервалы распознавания|Gestenzeiten|Temporisation des gestes|Tiempos de los gestos
选择输入或输出|Choose an input or output|Выберите вход или выход|Ein- oder Ausgang wählen|Choisir une entrée ou une sortie|Elija una entrada o salida
请检查数字输入与输出配置。|Check the digital input and output configuration.|Проверьте настройки цифровых входов и выходов.|Prüfen Sie die Konfiguration der digitalen Ein- und Ausgänge.|Vérifiez la configuration des entrées et sorties numériques.|Revise la configuración de entradas y salidas digitales.
气瓶 A 动作反馈|Cylinder A activation feedback|Обратная связь срабатывания баллона A|Auslöserückmeldung der Flasche A|Retour d’activation de la bouteille A|Confirmación de activación de la botella A
气瓶 A 欠压反馈|Cylinder A low-pressure feedback|Сигнал низкого давления баллона A|Unterdruckmeldung der Flasche A|Retour de basse pression de la bouteille A|Señal de baja presión de la botella A
气瓶 B 动作反馈|Cylinder B activation feedback|Обратная связь срабатывания баллона B|Auslöserückmeldung der Flasche B|Retour d’activation de la bouteille B|Confirmación de activación de la botella B
气瓶 B 欠压反馈|Cylinder B low-pressure feedback|Сигнал низкого давления баллона B|Unterdruckmeldung der Flasche B|Retour de basse pression de la bouteille B|Señal de baja presión de la botella B
模拟读数|Simulate readings|Имитировать показания|Messwerte simulieren|Simuler les mesures|Simular lecturas
没有可模拟的输入或输出|No inputs or outputs are available to simulate|Нет доступных входов или выходов для имитации|Keine Ein- oder Ausgänge für die Simulation verfügbar|Aucune entrée ni sortie disponible pour la simulation|No hay entradas ni salidas disponibles para simular
已触发|Active|Активно|Aktiv|Actif|Activo
未触发|Inactive|Неактивно|Inaktiv|Inactif|Inactivo
已通电|Energized|Под напряжением|Bestromt|Sous tension|Energizado
未通电|De-energized|Без напряжения|Stromlos|Hors tension|Desenergizado
测试手势|Test gesture|Проверка жеста|Geste testen|Tester le geste|Probar gesto
识别结果|Recognized gesture|Распознанный жест|Erkannte Geste|Geste reconnu|Gesto reconocido
未绑定事件|No event assigned|Событие не назначено|Kein Ereignis zugewiesen|Aucun événement associé|Sin evento asignado
单击|Single press|Одинарное нажатие|Einfachdruck|Appui simple|Pulsación simple
双击|Double press|Двойное нажатие|Doppeldruck|Double appui|Pulsación doble
长按|Long press|Длительное нажатие|Langer Tastendruck|Appui long|Pulsación larga
多击|Multiple presses|Многократное нажатие|Mehrfachdruck|Appuis multiples|Pulsaciones múltiples
接口与接线|Interfaces and wiring|Интерфейсы и подключение|Schnittstellen und Verdrahtung|Interfaces et câblage|Interfaces y cableado
终端电阻已接入|Termination connected|Терминатор подключён|Abschlusswiderstand zugeschaltet|Terminaison raccordée|Terminación conectada
终端电阻未接入|Termination disconnected|Терминатор отключён|Abschlusswiderstand abgeschaltet|Terminaison déconnectée|Terminación desconectada
终端电阻未记录|Termination unrecorded|Положение терминатора не указано|Abschlusswiderstand nicht dokumentiert|Terminaison non renseignée|Terminación sin registrar
辅助接口|Auxiliary interfaces|Вспомогательные интерфейсы|Zusatzschnittstellen|Interfaces auxiliaires|Interfaces auxiliares
用途说明|Purpose|Назначение|Verwendungszweck|Usage|Uso
接线备注|Wiring notes|Примечания по подключению|Verdrahtungshinweise|Notes de câblage|Notas de cableado
终端电阻（实物开关）|Termination resistor (hardware switch)|Терминатор (аппаратный переключатель)|Abschlusswiderstand (Hardware-Schalter)|Résistance de terminaison (interrupteur physique)|Resistencia de terminación (interruptor físico)
拨码开关|DIP switch|DIP-переключатель|DIP-Schalter|Commutateur DIP|Interruptor DIP
未记录|Unrecorded|Не указано|Nicht dokumentiert|Non renseigné|Sin registrar
接入 120 Ω|Connect 120 Ω|Подключить 120 Ом|120 Ω zuschalten|Raccorder 120 Ω|Conectar 120 Ω
直接连接|Direct connection|Прямое подключение|Direktverbindung|Connexion directe|Conexión directa
经交换机|Via switch|Через коммутатор|Über Switch|Via un commutateur|Mediante conmutador
其他|Other|Другое|Sonstiges|Autre|Otro
接线方式|Wiring method|Схема подключения|Verdrahtungsart|Mode de câblage|Método de cableado
单线面板输出|Single-wire panel output|Однопроводной выход панели|Eindraht-Panel-Ausgang|Sortie de panneau monofilaire|Salida de panel de un hilo
单线隔离输出|Isolated single-wire output|Изолированный однопроводной выход|Isolierter Eindrahtausgang|Sortie monofilaire isolée|Salida aislada de un hilo
TTL 调试串口|TTL debug serial port|Отладочный порт TTL|TTL-Debug-Schnittstelle|Port série de débogage TTL|Puerto serie TTL de depuración
固定硬件接口|Fixed hardware interfaces|Фиксированные аппаратные интерфейсы|Feste Hardwareschnittstellen|Interfaces matérielles fixes|Interfaces de hardware fijas
SWD 调试|SWD debugging|Отладка SWD|SWD-Debugging|Débogage SWD|Depuración SWD
硬件复位|Hardware reset|Аппаратный сброс|Hardware-Reset|Réinitialisation matérielle|Reinicio de hardware
USB 主机|USB host|USB-хост|USB-Host|Hôte USB|Host USB
查看设备监控|Open device monitor|Открыть монитор устройств|Gerätemonitor öffnen|Ouvrir la surveillance des équipements|Abrir el monitor de dispositivos
协议已保存并同步到设备监控。|Protocol saved and synced to the device monitor.|Протокол сохранён и синхронизирован с монитором устройств.|Protokoll gespeichert und mit dem Gerätemonitor synchronisiert.|Protocole enregistré et synchronisé avec la surveillance des équipements.|Protocolo guardado y sincronizado con el monitor de dispositivos.
协议信号|Protocol signals|Сигналы протокола|Protokollsignale|Signaux du protocole|Señales del protocolo
此控制器的已启用接口没有可监控的接收信号。|The enabled interfaces on this controller have no receive signals to monitor.|На включённых интерфейсах контроллера нет сигналов приёма для наблюдения.|Die aktiven Schnittstellen dieses Controllers haben keine Empfangssignale zur Überwachung.|Les interfaces actives de ce contrôleur n’ont aucun signal reçu à surveiller.|Las interfaces activas de este controlador no tienen señales de recepción para supervisar.
监控接口|Monitor interface|Интерфейс мониторинга|Überwachte Schnittstelle|Interface surveillée|Interfaz supervisada
全部接口|All interfaces|Все интерфейсы|Alle Schnittstellen|Toutes les interfaces|Todas las interfaces
模拟接收中|Simulating reception|Имитация приёма|Empfangssimulation aktiv|Réception simulée en cours|Simulación de recepción activa
开始模拟接收|Start simulation|Начать имитацию приёма|Empfangssimulation starten|Démarrer la réception simulée|Iniciar recepción simulada
停止模拟接收|Stop simulation|Остановить имитацию приёма|Empfangssimulation beenden|Arrêter la réception simulée|Detener recepción simulada
等待数据|Waiting for data|Ожидание данных|Warte auf Daten|En attente de données|Esperando datos
实时|Live|В реальном времени|Live|En direct|En directo
按接口查看协议定义的信号、实时值和趋势。|View protocol signals, live values and trends by interface.|Просматривайте сигналы протокола, текущие значения и графики по интерфейсам.|Protokollsignale, Livewerte und Trends nach Schnittstelle anzeigen.|Consultez les signaux du protocole, les valeurs et les tendances par interface.|Consulte las señales del protocolo, los valores y las tendencias por interfaz.
保存草稿|Save draft|Сохранить черновик|Entwurf speichern|Enregistrer le brouillon|Guardar borrador
采样与时效|Sampling & freshness|Опрос и актуальность|Abtastung und Datenalter|Échantillonnage et fraîcheur|Muestreo y vigencia
项目能力|Project features|Функции проекта|Projektfunktionen|Fonctions du projet|Funciones del proyecto
网络接口|Network interfaces|Сетевые интерфейсы|Netzwerkschnittstellen|Interfaces réseau|Interfaces de red
参数分类|Parameter groups|Группы параметров|Parametergruppen|Groupes de paramètres|Grupos de parámetros
搜索参数|Search parameters|Поиск параметров|Parameter suchen|Rechercher un paramètre|Buscar parámetros
参数表单|Parameter form|Форма параметров|Parameterformular|Formulaire de paramètres|Formulario de parámetros
应用到草稿|Apply to draft|Применить к черновику|Auf Entwurf anwenden|Appliquer au brouillon|Aplicar al borrador
JSONC 源码|JSONC source|Исходный JSONC|JSONC-Quelltext|Source JSONC|Fuente JSONC
下发与发布|Deploy & export|Загрузка и публикация|Übertragen und veröffentlichen|Déploiement et publication|Despliegue y publicación
撤销源码修改|Discard source edits|Отменить правки исходника|Quelltextänderungen verwerfen|Annuler les modifications du code|Descartar cambios de código
应用源码|Apply source|Применить исходник|Quelltext anwenden|Appliquer le code|Aplicar código
采样周期（ms）|Sample interval (ms)|Период опроса (мс)|Abtastintervall (ms)|Intervalle de mesure (ms)|Intervalo de muestreo (ms)
数据陈旧阈值（ms）|Stale threshold (ms)|Порог устаревания (мс)|Alterungsgrenze (ms)|Seuil de péremption (ms)|Umbral de obsolescencia (ms)
维护网 IPv4|Maintenance IPv4|Служебная сеть IPv4|Wartungsnetz IPv4|IPv4 de maintenance|IPv4 de mantenimiento
业务网 IPv4|Operational IPv4|Рабочая сеть IPv4|Betriebsnetz IPv4|IPv4 d’exploitation|IPv4 operativa
烟感报警|Smoke alarm|Дымовая тревога|Rauchalarm|Alarme de fumée|Alarma de humo
项目支援|Project assistance|Поддержка проекта|Projektunterstützung|Assistance du projet|Asistencia del proyecto
烟感预警阈值（%）|Smoke warning threshold (%)|Порог предупреждения о дыме (%)|Rauchvorwarnschwelle (%)|Seuil de préalarme fumée (%)|Umbral de prealarma de humo (%)
只采集与记录|Monitor and record only|Только опрос и запись|Nur erfassen und aufzeichnen|Acquisition et enregistrement seuls|Solo adquirir y registrar
参与报警|Use in alarm logic|Учитывать для тревоги|Für Alarm auswerten|Inclure dans la détection|Usar para alarmas
启用预约与查询|Enable reservation and query|Разрешить резервирование и опрос|Reservierung und Abfrage aktivieren|Activer réservation et interrogation|Activar reserva y consulta
模板能力|Template feature|Функция шаблона|Vorlagenfunktion|Fonction du modèle|Función de plantilla
当前项目未使用|Unused in this project|Не используется в этом проекте|In diesem Projekt ungenutzt|Inutilisé dans ce projet|Sin uso en este proyecto
没有匹配的参数|No matching parameters|Нет подходящих параметров|Keine passenden Parameter|Aucun paramètre correspondant|No hay parámetros coincidentes
配置事务|Configuration transaction|Транзакция конфигурации|Konfigurationstransaktion|Transaction de configuration|Transacción de configuración
预检查|Precheck|Предварительная проверка|Vorabprüfung|Vérification préalable|Comprobación previa
模拟暂存|Simulate staging|Имитация загрузки|Zwischenspeicherung simulieren|Simuler le transfert provisoire|Simular preparación
激活配置|Activate configuration|Активировать конфигурацию|Konfiguration aktivieren|Activer la configuration|Activar configuración
确认结果|Confirm result|Подтвердить результат|Ergebnis bestätigen|Confirmer le résultat|Confirmar resultado
取消事务|Cancel transaction|Отменить транзакцию|Transaktion abbrechen|Annuler la transaction|Cancelar transacción
新建事务|New transaction|Новая транзакция|Neue Transaktion|Nouvelle transaction|Nueva transacción
尚未开始|Not started|Не начато|Nicht gestartet|Non commencé|Sin iniciar
标准 JSON 预览|Standard JSON preview|Просмотр стандартного JSON|Standard-JSON-Vorschau|Aperçu du JSON standard|Vista previa de JSON estándar
导出评审 JSON|Export review JSON|Экспорт JSON для проверки|Prüf-JSON exportieren|Exporter le JSON de revue|Exportar JSON de revisión
`;
  const operations = `
在线控制板|Online boards|Контроллеры на связи|Verbundene Controller|Cartes en ligne|Placas conectadas
有效探测器|Valid detectors|Активные извещатели|Gültige Melder|Détecteurs valides|Detectores válidos
列车编组状态|Train consist status|Состояние состава|Zustand des Zugverbands|État de la rame|Estado de la composición
查看设备|Inspect device|Открыть устройство|Gerät öffnen|Voir l’équipement|Ver equipo
全部记录|All records|Все записи|Alle Einträge|Tous les enregistrements|Todos los registros
维护地址|Maintenance address|Адрес обслуживания|Wartungsadresse|Adresse de maintenance|Dirección de mantenimiento
仅计入已确认资源|Confirmed resources only|Только подтверждённые ресурсы|Nur bestätigte Ressourcen|Ressources confirmées seules|Solo recursos confirmados
项|items|зап.|Einträge|éléments|elementos
{0} 车|Car {0}|Вагон {0}|Wagen {0}|Voiture {0}|Coche {0}
{0} 车厢|Car {0}|Вагон {0}|Wagen {0}|Voiture {0}|Coche {0}
{0} 台离线|{0} offline|Вне сети: {0}|{0} offline|Hors ligne : {0}|Desconectadas: {0}
{0} 台|{0} boards|Контроллеры: {0}|{0} Controller|{0} cartes|{0} placas
{0} 项待确认|{0} pending|Ожидают: {0}|{0} offen|En attente : {0}|Pendientes: {0}
{0} 项|{0} items|Записи: {0}|{0} Einträge|{0} éléments|{0} elementos
{0} 瓶|{0} cylinders|Баллоны: {0}|{0} Flaschen|{0} bouteilles|{0} botellas
{0} 路|{0} channels|Каналы: {0}|{0} Kanäle|{0} canaux|{0} canales
每板 {0} 路探测|{0} channels per board|Каналов на плату: {0}|{0} Kanäle je Board|{0} canaux par carte|{0} canales por placa
{0} 辆编组|{0}-car consist|Вагонов в составе: {0}|{0}-Wagen-Zug|Rame de {0} voitures|Tren de {0} coches
气瓶 {0}|Cylinder {0}|Баллон {0}|Flasche {0}|Bouteille {0}|Botella {0}
防护区 {0}|Zone {0}|Зона {0}|Schutzbereich {0}|Zone {0}|Zona {0}
设备身份|Device identity|Идентификация|Geräteidentität|Identité de l’équipement|Identidad del equipo
控制板编号|Board ID|ID платы|Board-ID|Identifiant carte|ID de placa
控制板|Control board|Контроллер|Steuergerät|Carte de commande|Placa de control
模拟 UID|Simulated UID|Модельный UID|Simulierte UID|UID simulé|UID simulado
硬件型号|Hardware model|Модель аппаратуры|Hardwaremodell|Modèle matériel|Modelo de hardware
固件 / 引导|Firmware / bootloader|Прошивка / загрузчик|Firmware / Bootloader|Micrologiciel / amorçage|Firmware / cargador
模板|Template|Шаблон|Vorlage|Modèle|Plantilla
网络与运行|Network & runtime|Сеть и работа|Netz und Betrieb|Réseau et fonctionnement|Red y funcionamiento
维护网|Maintenance network|Служебная сеть|Wartungsnetz|Réseau de maintenance|Red de mantenimiento
业务网|Operational network|Рабочая сеть|Betriebsnetz|Réseau d’exploitation|Red operativa
管理协议|Management protocol|Протокол управления|Verwaltungsprotokoll|Protocole de gestion|Protocolo de gestión
当前会话|Current session|Текущий сеанс|Aktuelle Sitzung|Session actuelle|Sesión actual
已断开|Disconnected|Отключено|Getrennt|Déconnecté|Desconectado
已建立（模拟）|Connected (simulated)|Связь есть (имитация)|Verbunden (Simulation)|Connecté (simulation)|Conectado (simulación)
时间源|Time source|Источник времени|Zeitquelle|Source horaire|Fuente de hora
客户 BMS|Customer BMS|BMS заказчика|Kunden-BMS|BMS client|BMS del cliente
认证工作站|Authenticated workstation|Авторизованная станция|Authentifizierte Station|Station authentifiée|Estación autenticada
复位原因|Reset cause|Причина сброса|Resetursache|Motif de réinitialisation|Causa del reinicio
模拟上电|Simulated power-on|Имитация включения|Simulierter Start|Mise sous tension simulée|Encendido simulado
能力|Capabilities|Возможности|Funktionen|Capacités|Capacidades
实时数据|Live data|Текущие данные|Live-Daten|Données en direct|Datos en vivo
输入与反馈|Inputs & feedback|Входы и отклики|Eingänge und Rückmeldung|Entrées et retours|Entradas y respuestas
流程状态|Workflow state|Состояние процесса|Ablaufstatus|État de séquence|Estado de secuencia
设备档案|Device profile|Паспорт устройства|Geräteprofil|Fiche équipement|Ficha del equipo
探测器 01 温度|Detector 01 temperature|Температура извещателя 01|Temperatur von Melder 01|Température du détecteur 01|Temperatura del detector 01
近 1 分钟|Last minute|Последняя минута|Letzte Minute|Dernière minute|Último minuto
近 5 分钟|Last 5 minutes|Последние 5 минут|Letzte 5 Minuten|5 dernières minutes|Últimos 5 minutos
板端摘要|Board summary|Сводка контроллера|Controllerübersicht|Résumé de la carte|Resumen de la placa
BMS 温度|BMS temperature|Температура BMS|BMS-Temperatur|Température BMS|Temperatura BMS
时间质量|Time quality|Качество времени|Zeitqualität|Qualité de l’heure|Calidad horaria
气瓶 A / B|Cylinders A / B|Баллоны A / B|Flaschen A / B|Bouteilles A / B|Botellas A / B
烟雾输入|Smoke input|Данные о дыме|Raucheingang|Entrée fumée|Entrada de humo
仅采集与记录|Monitor & record|Опрос и запись|Erfassen und aufzeichnen|Acquisition et enregistrement|Adquirir y registrar
参与项目报警|Used for project alarms|Используется для тревог|Für Projektalarme aktiv|Intégrée aux alarmes|Usada en alarmas
探测器通道|Detector channels|Каналы извещателей|Melderkanäle|Canaux des détecteurs|Canales de detector
探测器|Detector|Извещатель|Melder|Détecteur|Detector
区域|Zone|Зона|Bereich|Zone|Zona
温度|Temperature|Температура|Temperatur|Température|Temperatura
烟雾|Smoke|Дым|Rauch|Fumée|Humo
数据质量|Data quality|Качество данных|Datenqualität|Qualité des données|Calidad de datos
有效|Valid|Действительно|Gültig|Valide|Válido
未知|Unknown|Неизвестно|Unbekannt|Inconnu|Desconocido
现在|Now|Сейчас|Jetzt|Maintenant|Ahora
无新样本|No new sample|Нет свежих данных|Keine neuen Daten|Aucun échantillon récent|Sin muestra reciente
输出与硬件反馈|Outputs & hardware feedback|Выходы и обратная связь|Ausgänge und Rückmeldungen|Sorties et retours matériels|Salidas y respuestas de hardware
端子 / 通道|Terminal / channel|Клемма / канал|Klemme / Kanal|Borne / canal|Borne / canal
信号|Signal|Сигнал|Signal|Signal|Señal
最近读数|Last reading|Последнее показание|Letzter Messwert|Dernière mesure|Última lectura
质量|Quality|Качество|Qualität|Qualité|Calidad
欠压|Low pressure|Низкое давление|Unterdruck|Pression basse|Presión baja
未动作|Inactive|Не сработал|Inaktiv|Inactif|Inactivo
当前业务状态|Operational state|Рабочее состояние|Betriebsstatus|État opérationnel|Estado operativo
最近快照|Last snapshot|Последний снимок|Letzter Stand|Dernier instantané|Última captura
当前状态|Current state|Текущее состояние|Aktueller Zustand|État actuel|Estado actual
模拟流程运行中|Simulated workflow running|Идёт модельный процесс|Simulierter Ablauf aktiv|Séquence simulée en cours|Secuencia simulada activa
巡检待机|Monitoring standby|Дежурное наблюдение|Überwachung bereit|Veille de supervision|Supervisión en espera
烟雾报警|Smoke alarm|Дымовая тревога|Rauchalarm|Alarme fumée|Alarma de humo
项目启用|Enabled in project|Включено в проекте|Im Projekt aktiviert|Activé dans le projet|Activado en proyecto
仅采集|Monitor only|Только опрос|Nur erfassen|Acquisition seule|Solo adquisición
车厢支援|Inter-car assistance|Межвагонная помощь|Wagenübergreifende Hilfe|Assistance entre voitures|Asistencia entre coches
已启用|Enabled|Включено|Aktiviert|Activé|Activado
项目未启用|Disabled in project|Отключено в проекте|Im Projekt deaktiviert|Désactivé dans le projet|Desactivado en proyecto
打开流程设计|Open workflow designer|Открыть редактор процессов|Ablaufeditor öffnen|Ouvrir l’éditeur de séquences|Abrir editor de secuencias
全部活动告警|All active alarms|Все активные тревоги|Alle aktiven Alarme|Toutes les alarmes actives|Todas las alarmas activas
待确认|Pending|Ожидает подтверждения|Offen|En attente|Pendiente
等级|Severity|Приоритет|Schweregrad|Gravité|Gravedad
告警内容|Alarm message|Текст тревоги|Alarmmeldung|Message d’alarme|Mensaje de alarma
处理状态|Acknowledgement|Подтверждение|Quittierstatus|Acquittement|Reconocimiento
查看|Inspect|Открыть|Anzeigen|Afficher|Ver
气瓶维护|Cylinder maintenance|Обслуживание баллонов|Flaschenwartung|Maintenance des bouteilles|Mantenimiento de botellas
远程控制|Remote control|Дистанционное управление|Fernsteuerung|Commande à distance|Control remoto
操作记录|Action history|История действий|Aktionsverlauf|Historique des opérations|Historial de operaciones
安装编号|Installed cylinder ID|Номер баллона|Einbaukennung|ID de la bouteille posée|ID de botella instalada
当前代次|Generation|Поколение|Generation|Génération|Generación
喷放记录|Discharge record|Запись выпуска|Auslöseprotokoll|Historique de décharge|Registro de descarga
压力反馈|Pressure feedback|Сигнал давления|Druckrückmeldung|Retour de pression|Señal de presión
状态未知|State unknown|Состояние неизвестно|Zustand unbekannt|État inconnu|Estado desconocido
可用|Available|Доступен|Verfügbar|Disponible|Disponible
待更换|Replace|Требует замены|Austausch fällig|À remplacer|Sustituir
继续登记|Continue registration|Продолжить регистрацию|Eintragung fortsetzen|Continuer la saisie|Continuar registro
登记换瓶|Register replacement|Оформить замену|Austausch erfassen|Consigner le remplacement|Registrar sustitución
维护历史|Maintenance history|История обслуживания|Wartungsverlauf|Historique de maintenance|Historial de mantenimiento
命令目录|Command catalog|Каталог команд|Befehlskatalog|Catalogue de commandes|Catálogo de comandos
命令|Command|Команда|Befehl|Commande|Comando
范围|Scope|Область|Bereich|Périmètre|Ámbito
执行条件|Conditions|Условия|Bedingungen|Conditions|Condiciones
启动流程|Start workflow|Запустить процесс|Ablauf starten|Démarrer la séquence|Iniciar secuencia
停止流程|Stop workflow|Остановить процесс|Ablauf stoppen|Arrêter la séquence|Detener secuencia
业务复位|Reset workflow|Сбросить процесс|Ablauf zurücksetzen|Réinitialiser la séquence|Reiniciar secuencia
检修旁路|Maintenance bypass|Сервисный обход|Wartungsüberbrückung|Inhibition de maintenance|Anulación de mantenimiento
解除旁路|Remove bypass|Снять обход|Überbrückung aufheben|Lever l’inhibition|Quitar anulación
只读自检|Read-only self-test|Проверка без записи|Nur-Lese-Selbsttest|Autotest en lecture seule|Autoprueba de lectura
自检|Self-test|Самопроверка|Selbsttest|Autotest|Autoprueba
只读诊断|Read-only diagnostics|Диагностика без записи|Nur-Lese-Diagnose|Diagnostic en lecture seule|Diagnóstico de lectura
可提交模拟请求|Simulation available|Можно выполнить имитацию|Simulation verfügbar|Simulation disponible|Simulación disponible
待机|Standby|Готовность|Bereitschaft|Veille|En espera
固件包|Firmware package|Пакет прошивки|Firmwarepaket|Paquet micrologiciel|Paquete de firmware
选择目标控制器，查看固件包预检、上传及试运行结果。|Select a controller and review package checks, upload, and trial results.|Выберите контроллер и проверьте пакет, загрузку и пробный запуск.|Wählen Sie eine Steuerung und prüfen Sie Paket, Übertragung und Probelauf.|Sélectionnez un contrôleur pour consulter les vérifications, le transfert et l’essai.|Seleccione un controlador y consulte las comprobaciones, la carga y la prueba.
上传中|Uploading|Идёт загрузка|Übertragung läuft|Transfert en cours|Cargando
试运行待确认|Trial awaiting confirmation|Пробный запуск ожидает подтверждения|Probelauf wartet auf Bestätigung|Essai en attente de confirmation|Prueba pendiente de confirmación
正在向设备上传候选固件。|Uploading the candidate firmware to the device.|На устройство передаётся новая прошивка.|Die vorgeschlagene Firmware wird übertragen.|Le micrologiciel candidat est en cours de transfert.|Se está cargando el firmware candidato.
上传进度已保留。维护条件恢复后可继续上传。|Upload progress is saved. Resume when maintenance conditions are met.|Ход загрузки сохранён. Продолжите при выполнении условий обслуживания.|Der Fortschritt ist gespeichert. Setzen Sie die Übertragung fort, sobald die Wartungsbedingungen erfüllt sind.|La progression est conservée. Reprenez une fois les conditions de maintenance réunies.|El progreso se conserva. Reanude cuando se cumplan las condiciones de mantenimiento.
候选固件已通过模拟完整性校验，可以安装。|The candidate passed the simulated integrity check and is ready to install.|Проверка целостности в симуляции пройдена. Прошивка готова к установке.|Die simulierte Integritätsprüfung war erfolgreich. Die Firmware ist installationsbereit.|Le contrôle d’intégrité simulé a réussi. Le micrologiciel est prêt à être installé.|Se superó la comprobación de integridad simulada. El firmware está listo para instalarse.
请检查设备健康状态，再确认新固件。|Check device health, then confirm the new firmware.|Проверьте состояние устройства и подтвердите новую прошивку.|Prüfen Sie den Gerätezustand und bestätigen Sie dann die neue Firmware.|Vérifiez l’état du dispositif, puis confirmez le micrologiciel.|Compruebe el estado del dispositivo y confirme el firmware.
新固件已通过健康确认。|The new firmware has been confirmed.|Новая прошивка подтверждена.|Die neue Firmware wurde bestätigt.|Le nouveau micrologiciel a été confirmé.|Se ha confirmado el nuevo firmware.
当前升级任务已取消。|This update has been canceled.|Это обновление отменено.|Dieses Update wurde abgebrochen.|Cette mise à jour a été annulée.|Se ha cancelado esta actualización.
试运行结束，设备继续使用上一已确认版本。|The trial ended. The device is using the last confirmed version.|Пробный запуск завершён. Устройство использует последнюю подтверждённую версию.|Der Probelauf ist beendet. Das Gerät verwendet die zuletzt bestätigte Version.|L’essai est terminé. Le dispositif utilise la dernière version confirmée.|La prueba ha terminado. El dispositivo usa la última versión confirmada.
上传候选固件|Upload candidate firmware|Загрузка новой прошивки|Firmware-Anwärter übertragen|Transférer le micrologiciel candidat|Cargar firmware candidato
完整性校验|Integrity check|Проверка целостности|Integritätsprüfung|Contrôle d’intégrité|Comprobación de integridad
安装候选固件|Install candidate firmware|Установить новую прошивку|Firmware-Anwärter installieren|Installer le micrologiciel candidat|Instalar firmware candidato
暂停上传|Pause upload|Приостановить загрузку|Übertragung pausieren|Suspendre le transfert|Pausar carga
继续上传|Resume upload|Продолжить загрузку|Übertragung fortsetzen|Reprendre le transfert|Reanudar carga
取消任务|Cancel task|Отменить задачу|Aufgabe abbrechen|Annuler la tâche|Cancelar tarea
确认新固件|Confirm new firmware|Подтвердить новую прошивку|Neue Firmware bestätigen|Confirmer le nouveau micrologiciel|Confirmar el firmware nuevo
请选择固件包|Select a firmware package|Выберите пакет прошивки|Firmwarepaket auswählen|Sélectionnez un paquet de micrologiciel|Seleccione un paquete de firmware
固件包超过候选槽容量|Package exceeds candidate slot capacity|Пакет превышает объём отсека новой прошивки|Paket ist größer als der Steckplatz der neuen Firmware|Le paquet dépasse la capacité de l’emplacement candidat|El paquete supera la capacidad de la ranura candidata
目标版本须高于当前版本|The target version must be newer|Целевая версия должна быть новее|Zielversion muss neuer sein|La version cible doit être plus récente|La versión de destino debe ser más reciente
FireSystem 控制器|FireSystem controller|Контроллер FireSystem|FireSystem-Steuerung|Contrôleur FireSystem|Controlador FireSystem
已确认版本|Confirmed version|Подтверждённая версия|Bestätigte Version|Version confirmée|Versión confirmada
候选镜像|Candidate image|Образ новой прошивки|Firmware-Kandidat|Image candidate|Imagen candidata
固件状态|Firmware status|Состояние прошивки|Firmwarestatus|État du micrologiciel|Estado del firmware
开始上传|Start upload|Начать загрузку|Übertragung starten|Démarrer le transfert|Iniciar carga
固件包与预检|Package and prechecks|Пакет и предварительные проверки|Paket und Vorprüfung|Paquet et vérifications préalables|Paquete y comprobaciones previas
选择固件包|Firmware package|Пакет прошивки|Firmwarepaket|Paquet de micrologiciel|Paquete de firmware
选择模拟固件包|Choose a simulated firmware package|Выберите тестовый пакет|Simuliertes Firmwarepaket auswählen|Choisir un paquet simulé|Elegir un paquete simulado
签名校验|Signature check|Проверка подписи|Signaturprüfung|Vérification de signature|Verificación de firma
模拟通过|Passed in simulation|Пройдено в симуляции|In der Simulation bestanden|Réussi en simulation|Superada en simulación
候选槽容量|Candidate slot capacity|Ёмкость отсека новой прошивки|Kapazität des Firmware-Steckplatzes|Capacité de l’emplacement candidat|Capacidad de la ranura candidata
版本与容量|Version and capacity|Версия и ёмкость|Version und Kapazität|Version et capacité|Versión y capacidad
预检通过|Prechecks passed|Проверки пройдены|Vorprüfung bestanden|Vérifications réussies|Comprobaciones superadas
设备维护条件|Maintenance conditions|Условия обслуживания устройства|Wartungsbedingungen|Conditions de maintenance|Condiciones de mantenimiento
待安装|Awaiting installation|Ожидает установки|Wartet auf Installation|Installation en attente|Pendiente de instalación
升级进度|Update progress|Ход обновления|Updatefortschritt|Progression de la mise à jour|Progreso de la actualización
等待升级|Waiting to update|Ожидает обновления|Wartet auf Update|En attente de mise à jour|En espera de actualización
固件上传进度|Firmware upload progress|Ход загрузки прошивки|Fortschritt der Firmwareübertragung|Progression du transfert du micrologiciel|Progreso de la carga del firmware
上传进度|Upload progress|Ход загрузки|Übertragungsfortschritt|Progression du transfert|Progreso de la carga
当前查看|Selected|Выбрано|Ausgewählt|Sélectionné|Seleccionado
查看进度|View progress|Посмотреть ход|Fortschritt anzeigen|Voir la progression|Ver progreso
升级日志|Update log|Журнал обновления|Updateprotokoll|Journal de mise à jour|Registro de actualización
维护条件变化，上传已暂停|Upload paused because maintenance conditions changed.|Загрузка приостановлена из-за изменения условий обслуживания.|Übertragung wegen geänderter Wartungsbedingungen pausiert.|Transfert suspendu suite à un changement des conditions de maintenance.|Carga pausada por un cambio en las condiciones de mantenimiento.
固件上传并校验完成|Firmware uploaded and verified|Прошивка загружена и проверена|Firmware übertragen und geprüft|Micrologiciel transféré et vérifié|Firmware cargado y verificado
固件已确认|Firmware confirmed|Прошивка подтверждена|Firmware bestätigt|Micrologiciel confirmé|Firmware confirmado
升级策略|Update strategy|Стратегия обновления|Update-Strategie|Stratégie de mise à jour|Estrategia de actualización
本地文件|Local file|Локальный файл|Lokale Datei|Fichier local|Archivo local
GitHub 发布|GitHub Releases|Релизы GitHub|GitHub-Releases|Publications GitHub|Versiones de GitHub
验签样例|Signature samples|Примеры проверки подписи|Signaturbeispiele|Exemples de signature|Ejemplos de firma
固件来源|Firmware source|Источник прошивки|Firmwarequelle|Source du micrologiciel|Origen del firmware
浏览文件|Browse files|Выбрать файл|Datei auswählen|Parcourir les fichiers|Examinar archivos
刷新版本|Refresh releases|Обновить список релизов|Releases aktualisieren|Actualiser les versions|Actualizar versiones
修改来源|Edit source|Изменить источник|Quelle ändern|Modifier la source|Editar origen
修改 GitHub 来源|Edit GitHub source|Изменить источник GitHub|GitHub-Quelle bearbeiten|Modifier la source GitHub|Editar origen de GitHub
GitHub 仓库或发布页|GitHub repository or releases page|Репозиторий или страница релизов GitHub|GitHub-Repository oder Release-Seite|Dépôt GitHub ou page des versions|Repositorio de GitHub o página de versiones
发布版本|Release version|Версия релиза|Release-Version|Version publiée|Versión publicada
固件附件|Firmware asset|Файл прошивки|Firmware-Datei|Fichier du micrologiciel|Archivo de firmware
导入已下载文件|Import downloaded file|Импортировать скачанный файл|Heruntergeladene Datei importieren|Importer le fichier téléchargé|Importar archivo descargado
下载文件|Download file|Скачать файл|Datei herunterladen|Télécharger le fichier|Descargar archivo
下载并校验|Download and verify|Скачать и проверить|Herunterladen und prüfen|Télécharger et vérifier|Descargar y verificar
正在下载并校验固件…|Downloading and verifying firmware…|Загрузка и проверка прошивки…|Firmware wird heruntergeladen und geprüft…|Téléchargement et vérification du micrologiciel…|Descargando y verificando el firmware…
下载失败，可以重试或手动导入。|Download failed. Retry or import the file manually.|Не удалось скачать. Повторите попытку или импортируйте файл вручную.|Download fehlgeschlagen. Erneut versuchen oder die Datei manuell importieren.|Échec du téléchargement. Réessayez ou importez le fichier manuellement.|Descarga fallida. Vuelva a intentarlo o importe el archivo manualmente.
未识别受信签名|No trusted signature found|Доверенная подпись не найдена|Keine vertrauenswürdige Signatur gefunden|Aucune signature de confiance détectée|No se encontró una firma de confianza
固件板型不匹配|Firmware board mismatch|Прошивка для другой платы|Firmware passt nicht zur Platine|Micrologiciel incompatible avec la carte|El firmware no coincide con la placa
正在查询 GitHub 发布…|Loading GitHub releases…|Загрузка релизов GitHub…|GitHub-Releases werden geladen…|Chargement des versions GitHub…|Cargando versiones de GitHub…
未找到 .bin 或 .hex 发布附件。|No .bin or .hex release assets found.|В релизах нет файлов .bin или .hex.|Keine .bin- oder .hex-Dateien in den Releases gefunden.|Aucun fichier .bin ou .hex trouvé.|No se encontraron archivos .bin ni .hex.
正在读取固件文件…|Reading firmware…|Чтение прошивки…|Firmware wird gelesen…|Lecture du micrologiciel…|Leyendo firmware…
GitHub 查询受限，请稍后刷新。|GitHub rate limit reached. Refresh later.|Достигнут лимит запросов GitHub. Обновите список позже.|GitHub-Anfragelimit erreicht. Später aktualisieren.|Limite de requêtes GitHub atteinte. Réessayez plus tard.|Se alcanzó el límite de consultas de GitHub. Actualice más tarde.
找不到该公开 GitHub 仓库。|Public GitHub repository not found.|Публичный репозиторий GitHub не найден.|Öffentliches GitHub-Repository nicht gefunden.|Dépôt GitHub public introuvable.|No se encontró el repositorio público de GitHub.
无法连接 GitHub，请检查网络后刷新。|Could not reach GitHub. Check the connection and refresh.|Нет связи с GitHub. Проверьте сеть и обновите.|GitHub nicht erreichbar. Verbindung prüfen und aktualisieren.|GitHub est inaccessible. Vérifiez la connexion et actualisez.|No se pudo conectar a GitHub. Compruebe la conexión y actualice.
请选择所选版本的固件附件。|Select the firmware asset for the chosen release.|Выберите файл прошивки для выбранного релиза.|Wählen Sie die Firmware-Datei der ausgewählten Version.|Sélectionnez le fichier du micrologiciel pour la version choisie.|Seleccione el archivo de firmware de la versión seleccionada.
固件的 SHA-256 与 GitHub 发布记录不一致。|The firmware SHA-256 does not match the GitHub release.|SHA-256 файла не совпадает с записью релиза GitHub.|Die SHA-256-Prüfsumme stimmt nicht mit dem GitHub-Release überein.|Le SHA-256 du micrologiciel ne correspond pas à la publication GitHub.|El SHA-256 del firmware no coincide con la versión de GitHub.
请选择 .bin 或 .hex 文件。|Select a .bin or .hex file.|Выберите файл .bin или .hex.|Wählen Sie eine .bin- oder .hex-Datei.|Sélectionnez un fichier .bin ou .hex.|Seleccione un archivo .bin o .hex.
请选择 8 MiB 以内的固件文件。|Select a firmware file up to 8 MiB.|Выберите файл прошивки размером до 8 МиБ.|Wählen Sie eine Firmwaredatei mit höchstens 8 MiB.|Sélectionnez un fichier de micrologiciel de 8 Mio maximum.|Seleccione un archivo de firmware de hasta 8 MiB.
请输入 GitHub 仓库名或公开发布页地址。|Enter a GitHub repository name or public releases URL.|Укажите репозиторий GitHub или URL публичных релизов.|Geben Sie ein GitHub-Repository oder eine öffentliche Release-URL ein.|Saisissez un dépôt GitHub ou l’URL de ses versions publiques.|Introduzca un repositorio GitHub o la URL de sus versiones públicas.
固件选择已变更，请重新开始。|The firmware selection changed. Start again.|Выбор прошивки изменён. Начните заново.|Firmwareauswahl geändert. Starten Sie erneut.|Le micrologiciel sélectionné a changé. Recommencez.|La selección de firmware cambió. Vuelva a empezar.
仅允许升级到更高版本|Only allow newer versions|Разрешать только более новые версии|Nur neuere Versionen zulassen|Autoriser uniquement les versions plus récentes|Permitir solo versiones más recientes
升级策略已变更，请重新开始。|The update policy changed. Start again.|Стратегия обновления изменилась. Начните заново.|Die Update-Strategie wurde geändert. Starten Sie erneut.|La stratégie a changé. Recommencez.|La estrategia de actualización cambió. Vuelva a empezar.
无法保存升级策略。|Could not save the update policy.|Не удалось сохранить стратегию обновления.|Die Update-Strategie konnte nicht gespeichert werden.|Impossible d’enregistrer la stratégie.|No se pudo guardar la estrategia de actualización.
是|Yes|Да|Ja|Oui|Sí
否|No|Нет|Nein|Non|No
试运行升级|Trial update|Пробное обновление|Test-Update|Mise à jour à l’essai|Actualización de prueba
永久升级|Permanent update|Постоянное обновление|Permanentes Update|Mise à jour permanente|Actualización permanente
仅上传固件|Upload only|Только загрузка|Nur übertragen|Transfert seul|Solo cargar
安装后进入试运行，检查设备后手动确认。|Run a trial after installation and confirm it after checking the device.|После установки проверьте пробный запуск и подтвердите его вручную.|Nach der Installation den Probelauf prüfen und manuell bestätigen.|Vérifiez l’essai après installation, puis confirmez-le manuellement.|Compruebe la prueba tras la instalación y confírmela manualmente.
安装并通过状态检查后自动确认。|Confirm automatically after installation and status checks.|Подтверждается автоматически после установки и проверки состояния.|Nach der Installation und Statusprüfung automatisch bestätigen.|Confirmation automatique après installation et vérification de l’état.|Confirmación automática tras la instalación y la comprobación del estado.
校验后留在备用分区，暂不重启。|Verify and keep the image in the backup slot without rebooting.|Образ остаётся в резервном разделе после проверки, без перезапуска.|Das geprüfte Abbild bleibt ohne Neustart im Reserveslot.|L’image vérifiée reste dans l’emplacement de secours sans redémarrage.|La imagen verificada permanece en la ranura de reserva sin reiniciar.
签名算法|Signature algorithm|Алгоритм подписи|Signaturalgorithmus|Algorithme de signature|Algoritmo de firma
签名有效|Valid signature|Допустимая подпись|Gültige Signatur|Signature valide|Firma válida
签名无效|Invalid signature|Недействительная подпись|Ungültige Signatur|Signature invalide|Firma no válida
正在验证签名|Checking signature|Проверяется подпись|Signatur wird geprüft|Vérification de la signature|Comprobando firma
验签不可用|Signature verification unavailable|Проверка подписи недоступна|Signaturprüfung nicht verfügbar|Vérification de signature indisponible|Verificación de firma no disponible
当前固件版本|Current firmware version|Текущая версия прошивки|Aktuelle Firmwareversion|Version actuelle du micrologiciel|Versión actual del firmware
固件镜像详情|Firmware image details|Сведения об образах прошивки|Firmware-Abbilder|Détails des images du micrologiciel|Detalles de las imágenes del firmware
运行固件|Running firmware|Текущая прошивка|Aktive Firmware|Micrologiciel actif|Firmware en ejecución
备用固件|Backup firmware|Резервная прошивка|Reserve-Firmware|Micrologiciel de secours|Firmware de reserva
备用镜像|Backup image|Резервный образ|Reserve-Abbild|Image de secours|Imagen de reserva
用于回滚|Available for rollback|Доступен для отката|Für Rollback verfügbar|Disponible pour le retour arrière|Disponible para reversión
可回滚至 v{0}|Can roll back to v{0}|Возможен откат к v{0}|Rollback auf v{0} möglich|Retour à la v{0} possible|Se puede volver a v{0}
无有效镜像|No valid image|Нет действительного образа|Kein gültiges Abbild|Aucune image valide|Sin imagen válida
正在重试连接|Retrying connection|Повтор подключения|Verbindungsaufbau wird wiederholt|Nouvelle tentative de connexion|Reintentando conexión
正在校验完整性|Checking integrity|Проверяется целостность|Integrität wird geprüft|Contrôle d’intégrité en cours|Comprobando integridad
备用固件已就绪|Backup firmware ready|Резервная прошивка готова|Reserve-Firmware bereit|Micrologiciel de secours prêt|Firmware de reserva listo
重启中|Rebooting|Перезапуск|Neustart läuft|Redémarrage|Reiniciando
等待重连|Waiting to reconnect|Ожидание подключения|Warten auf Verbindung|Attente de reconnexion|Esperando reconexión
正在检查最终状态|Checking final status|Проверяется итоговое состояние|Endstatus wird geprüft|Vérification de l’état final|Comprobando el estado final
升级失败|Update failed|Ошибка обновления|Update fehlgeschlagen|Échec de la mise à jour|Error de actualización
正在自动重试连接。|Retrying the connection automatically.|Выполняется автоматическое подключение.|Automatischer Neuverbindungsversuch läuft.|Nouvelle tentative de connexion automatique.|Reintento automático de conexión.
正在检查收到的固件摘要。|Checking the received firmware digest.|Проверяется хеш полученной прошивки.|Prüfsumme der empfangenen Firmware wird geprüft.|Vérification de l’empreinte du micrologiciel reçu.|Comprobando el resumen del firmware recibido.
固件已暂存，设备继续运行原版本。|The image is staged. The device is still running its previous version.|Образ подготовлен, устройство работает с прежней версией.|Das Abbild ist bereitgestellt. Das Gerät verwendet die bisherige Version.|L’image est préparée. Le dispositif utilise encore la version précédente.|La imagen está preparada. El dispositivo sigue usando la versión anterior.
设备正在模拟重启并安装固件。|Simulating a device restart and firmware installation.|Симулируются перезапуск и установка прошивки.|Neustart und Firmware-Installation werden simuliert.|Redémarrage et installation simulés.|Simulando el reinicio y la instalación del firmware.
等待设备重连和版本回报。|Waiting for the device to reconnect and report its version.|Ожидается подключение и отчёт о версии.|Warten auf Wiederverbindung und Versionsmeldung.|Attente de la reconnexion et de la version du dispositif.|Esperando la reconexión y la versión del dispositivo.
正在核对运行版本和设备健康状态。|Checking the running version and device health.|Проверяются текущая версия и состояние устройства.|Laufende Version und Gerätezustand werden geprüft.|Vérification de la version active et de l’état du dispositif.|Comprobando la versión activa y el estado del dispositivo.
重启并安装|Reboot and install|Перезапуск и установка|Neustart und Installation|Redémarrer et installer|Reiniciar e instalar
重连与版本验证|Reconnect and verify version|Подключение и проверка версии|Wiederverbinden und Version prüfen|Reconnexion et vérification de la version|Reconectar y verificar la versión
试运行与确认|Trial and confirmation|Пробный запуск и подтверждение|Probelauf und Bestätigung|Essai et confirmation|Prueba y confirmación
检查最终状态|Check final status|Проверка итогового состояния|Endstatus prüfen|Vérifier l’état final|Comprobar el estado final
试运行安装|Install for trial|Установить для пробного запуска|Für Probelauf installieren|Installer pour essai|Instalar para prueba
自动重试|Automatic retry|Автоповтор|Automatische Wiederholung|Nouvelle tentative automatique|Reintento automático
自动重试次数已耗尽|Automatic retries exhausted|Лимит автоматических попыток исчерпан|Automatische Versuche ausgeschöpft|Tentatives automatiques épuisées|Reintentos automáticos agotados
上传会话已丢失，重新上传。|Upload session lost. Restarting upload.|Сеанс загрузки потерян. Загрузка начинается заново.|Übertragungssitzung verloren. Übertragung startet neu.|Session de transfert perdue. Redémarrage du transfert.|Sesión de carga perdida. Reiniciando la carga.
固件包 SHA-256|Firmware package SHA-256|SHA-256 пакета прошивки|SHA-256 des Firmwarepakets|SHA-256 du paquet micrologiciel|SHA-256 del paquete de firmware
运行镜像 SHA-256|Running image SHA-256|SHA-256 текущего образа|SHA-256 des aktiven Abbilds|SHA-256 de l’image active|SHA-256 de la imagen activa
备用镜像 SHA-256|Backup image SHA-256|SHA-256 резервного образа|SHA-256 des Reserve-Abbilds|SHA-256 de l’image de secours|SHA-256 de la imagen de reserva
SHA-256 完整性详情|SHA-256 integrity details|Проверка целостности SHA-256|SHA-256-Integritätsdetails|Détails d’intégrité SHA-256|Detalles de integridad SHA-256
固件包摘要包含签名，镜像摘要仅计算镜像内容。|The package digest covers the signature. The image digest covers image contents.|Хеш пакета включает подпись. Хеш образа относится к его содержимому.|Die Paketprüfsumme enthält die Signatur. Die Abbildprüfsumme erfasst den Inhalt.|L’empreinte du paquet inclut la signature. Celle de l’image couvre son contenu.|El resumen del paquete incluye la firma. El de la imagen solo cubre su contenido.
高级维护|Advanced maintenance|Расширенное обслуживание|Erweiterte Wartung|Maintenance avancée|Mantenimiento avanzado
通信异常时自动重试（最多 3 次）|Retry automatically after communication errors (up to 3 times)|Автоповтор при ошибках связи (до 3 раз)|Bei Kommunikationsfehlern automatisch erneut versuchen (bis zu 3 Mal)|Réessayer automatiquement après une erreur de communication (3 fois maximum)|Reintentar automáticamente tras errores de comunicación (hasta 3 veces)
异常场景模拟|Simulate fault conditions|Моделирование неисправностей|Fehlerfälle simulieren|Simuler des anomalies|Simular fallos
正常升级|Normal update|Штатное обновление|Normales Update|Mise à jour normale|Actualización normal
短暂断线（保留进度）|Brief disconnect (keep progress)|Краткий разрыв связи (ход сохранён)|Kurzer Verbindungsabbruch (Fortschritt speichern)|Brève déconnexion (progression conservée)|Desconexión breve (conservar progreso)
设备重启（会话丢失）|Device reboot (session lost)|Перезапуск устройства (сеанс потерян)|Geräteneustart (Sitzung verloren)|Redémarrage du dispositif (session perdue)|Reinicio del dispositivo (sesión perdida)
持续通信超时|Persistent communication timeout|Постоянный тайм-аут связи|Anhaltender Kommunikations-Timeout|Délai de communication dépassé en continu|Tiempo de comunicación agotado de forma persistente
Flash 写入失败|Flash write failed|Ошибка записи во флеш-память|Flash-Schreibfehler|Échec d’écriture en mémoire flash|Error de escritura en memoria flash
完整性校验失败|Integrity check failed|Проверка целостности не пройдена|Integritätsprüfung fehlgeschlagen|Échec du contrôle d’intégrité|Error de comprobación de integridad
备用固件管理|Manage backup firmware|Управление резервной прошивкой|Reserve-Firmware verwalten|Gérer le micrologiciel de secours|Gestion del firmware de reserva
清除备用固件|Clear backup firmware|Удалить резервную прошивку|Reserve-Firmware löschen|Effacer le micrologiciel de secours|Borrar firmware de reserva
清除后，设备将无法再安装这一备用镜像。|Clearing the backup makes this image unavailable for installation.|После удаления этот образ нельзя будет установить.|Nach dem Löschen steht dieses Abbild nicht mehr zur Installation bereit.|Après effacement, cette image ne pourra plus être installée.|Tras el borrado, esta imagen ya no podrá instalarse.
已清除备用固件|Backup firmware cleared|Резервная прошивка удалена|Reserve-Firmware gelöscht|Micrologiciel de secours effacé|Firmware de reserva borrado
目标版本|Target version|Целевая версия|Zielversion|Version cible|Versión de destino
等待|Waiting|Ожидание|Warten|En attente|En espera
已完成|Complete|Завершено|Abgeschlossen|Terminé|Completado
进行中|In progress|Выполняется|In Bearbeitung|En cours|En curso
示例包|Sample package|Пример пакета|Beispielpaket|Paquet exemple|Paquete de ejemplo
适用板型|Supported board|Совместимая плата|Kompatible Baugruppe|Carte compatible|Placa compatible
签名状态|Signature status|Статус подписи|Signaturstatus|État de signature|Estado de firma
模拟校验通过|Simulated check passed|Имитационная проверка пройдена|Simulierte Prüfung bestanden|Contrôle simulé réussi|Comprobación simulada superada
当前设备版本|Device version|Версия устройства|Geräteversion|Version de l’équipement|Versión del equipo
模拟包|Simulated package|Модельный пакет|Simulationspaket|Paquet simulé|Paquete simulado
维护预检|Maintenance precheck|Проверка обслуживания|Wartungsvorprüfung|Précontrôle de maintenance|Comprobación de mantenimiento
输出动作|Output activity|Состояние выходов|Ausgangsaktivität|Activité de sortie|Actividad de salida
空闲|Idle|Свободно|Leerlauf|Libre|Inactivo
设备事务|Device transactions|Транзакции устройства|Gerätetransaktionen|Transactions équipement|Transacciones del equipo
已在队列|Queued|В очереди|Eingereiht|En file|En cola
可创建任务|Ready for new task|Можно создать задачу|Bereit für Aufgabe|Prêt pour une tâche|Listo para nueva tarea
建立升级任务|Create update task|Создать задачу обновления|Updateauftrag erstellen|Créer une tâche de mise à jour|Crear tarea de actualización
逐设备升级队列|Device update queue|Очередь обновления устройств|Geräteupdate-Warteschlange|File des mises à jour|Cola de actualizaciones
队列为空，选择设备后可演练升级|Select a device to simulate an update.|Выберите устройство для имитации обновления.|Gerät für eine Update-Simulation wählen.|Sélectionnez un équipement pour simuler une mise à jour.|Seleccione un equipo para simular una actualización.
设备 / 事务|Device / transaction|Устройство / транзакция|Gerät / Transaktion|Équipement / transaction|Equipo / transacción
阶段|Stage|Этап|Phase|Phase|Fase
已持久进度|Saved progress|Сохранённый прогресс|Gesicherter Fortschritt|Progression enregistrée|Progreso guardado
暂停|Pause|Приостановить|Pausieren|Suspendre|Pausar
继续|Resume|Продолжить|Fortsetzen|Reprendre|Reanudar
安装|Install|Установить|Installieren|Installer|Instalar
健康确认|Confirm health|Подтвердить исправность|Betrieb bestätigen|Confirmer l’état|Confirmar estado
模拟下载中|Simulating download|Имитация загрузки|Simulierter Download|Téléchargement simulé|Descarga simulada
等待安装|Awaiting installation|Ожидание установки|Installation ausstehend|Installation en attente|Esperando instalación
试启动|Trial boot|Пробный запуск|Teststart|Démarrage d’essai|Arranque de prueba
已取消|Cancelled|Отменено|Abgebrochen|Annulé|Cancelado
搜索事件、设备或关联 ID|Search event, device or correlation ID|Поиск события, устройства или ID связи|Ereignis, Gerät oder Korrelations-ID suchen|Rechercher événement, équipement ou ID de corrélation|Buscar evento, equipo o ID de correlación
日志等级|Log severity|Уровень журнала|Protokollstufe|Niveau du journal|Nivel de registro
全部等级|All severities|Все уровни|Alle Stufen|Tous niveaux|Todos los niveles
全部类别|All categories|Все категории|Alle Kategorien|Toutes catégories|Todas las categorías
事件类别|Event category|Категория события|Ereigniskategorie|Catégorie d’événement|Categoría de evento
设备筛选|Filter device|Фильтр устройств|Gerätefilter|Filtre équipement|Filtro de equipo
日志日期|Log date|Дата журнала|Protokolldatum|Date du journal|Fecha del registro
事件与审计快照|Event & audit snapshot|Снимок событий и аудита|Ereignis- und Auditstand|Instantané des événements et de l’audit|Captura de eventos y auditoría
导出快照|Export snapshot|Экспортировать снимок|Momentaufnahme exportieren|Exporter l’instantané|Exportar captura
类别|Category|Категория|Kategorie|Catégorie|Categoría
事件详情|Event details|Сведения о событии|Ereignisdetails|Détails de l’événement|Detalles del evento
模拟模板|Simulated template|Модельный шаблон|Simulationsvorlage|Modèle simulé|Plantilla simulada
模板版本|Template version|Версия шаблона|Vorlagenversion|Version du modèle|Versión de plantilla
板型|Board model|Модель платы|Boardtyp|Modèle de carte|Modelo de placa
业务差异|Project features|Особенности проекта|Projekteigenschaften|Spécificités du projet|Características del proyecto
进入工作区|Enter workspace|Открыть рабочую область|Arbeitsbereich öffnen|Ouvrir l’espace de travail|Abrir área de trabajo
切换项目|Switch project|Сменить проект|Projekt wechseln|Changer de projet|Cambiar proyecto
快速切换项目|Quick project switch|Быстро сменить проект|Projekt schnell wechseln|Changer rapidement de projet|Cambiar de proyecto rápidamente
项目详情|Project details|Сведения о проекте|Projektdetails|Détails du projet|Detalles del proyecto
包含编组、接线和协议草稿|Includes consist, wiring and protocol drafts|Содержит состав, подключение и черновики протоколов|Enthält Zugverband, Verdrahtung und Protokollentwürfe|Inclut la rame, le câblage et les brouillons de protocole|Incluye el tren, las conexiones y los borradores de protocolo
配置接线|Configure wiring|Настроить подключение|Verdrahtung konfigurieren|Configurer le câblage|Configurar conexiones
按车厢和控制器配置通信接口、输入、输出和按钮。|Configure communications, inputs, outputs and buttons for each controller and railcar.|Настройте связь, входы, выходы и кнопки для каждого контроллера и вагона.|Konfigurieren Sie Kommunikation, Ein- und Ausgänge und Tasten je Wagen und Controller.|Configurez la communication, les entrées, les sorties et les boutons par voiture et contrôleur.|Configure la comunicación, las entradas, las salidas y los botones por coche y controlador.
查看项目|View projects|Просмотреть проекты|Projekte anzeigen|Voir les projets|Ver proyectos
打开协议设计|Open protocol design|Открыть редактор протоколов|Protokollentwurf öffnen|Ouvrir la conception de protocoles|Abrir diseño de protocolo
接收监视|Receive monitor|Монитор приёма|Empfangsmonitor|Moniteur de réception|Monitor de recepción
打开接收监视|Open receive monitor|Открыть монитор приёма|Empfangsmonitor öffnen|Ouvrir le moniteur de réception|Abrir monitor de recepción
最近解码|Last decoded message|Последнее декодированное сообщение|Zuletzt dekodierte Nachricht|Dernier message décodé|Último mensaje decodificado
选择车厢和控制器，设置 CAN、RS485 或以太网接口。|Select a car and controller, then configure CAN, RS485 or Ethernet.|Выберите вагон и контроллер, затем настройте CAN, RS485 или Ethernet.|Wagen und Steuergerät wählen und CAN, RS485 oder Ethernet einrichten.|Choisissez une voiture et un contrôleur, puis configurez CAN, RS485 ou Ethernet.|Seleccione un coche y controlador, y configure CAN, RS485 o Ethernet.
将报文绑定到接口，在结构图上配置字节和信号位。|Bind messages to interfaces and configure bytes and signal bits in the diagram.|Привяжите сообщения к интерфейсам и настройте байты и биты на схеме.|Nachrichten an Schnittstellen binden und Bytes und Signalbits im Diagramm konfigurieren.|Associez les messages aux interfaces et configurez les octets et bits dans le schéma.|Vincule mensajes a interfaces y configure bytes y bits en el diagrama.
按接口查看报文、原始数据和解码后的信号。|View messages, raw data and decoded signals by interface.|Просматривайте сообщения, исходные данные и декодированные сигналы по интерфейсам.|Nachrichten, Rohdaten und dekodierte Signale nach Schnittstelle anzeigen.|Consultez les messages, données brutes et signaux décodés par interface.|Consulte mensajes, datos en bruto y señales decodificadas por interfaz.
双 CAN|Dual CAN|Два CAN|Zwei CAN-Busse|Double CAN|CAN doble
双瓶|Two cylinders|Два баллона|Zwei Flaschen|Deux bouteilles|Dos botellas
CAN 环网|CAN ring|Кольцевая сеть CAN|CAN-Ring|Anneau CAN|Anillo CAN
编组与 CAN|Consist and CAN|Состав и CAN|Zugverband und CAN|Rame et CAN|Tren y CAN
编组与接线|Consist and wiring|Состав и подключение|Zugverband und Verdrahtung|Rame et câblage|Tren y cableado
选择接口类型|Select interface type|Выбрать тип интерфейса|Schnittstellentyp wählen|Choisir le type d’interface|Seleccionar tipo de interfaz
以太网|Ethernet|Ethernet|Ethernet|Ethernet|Ethernet
配置以太网|Configure Ethernet|Настроить Ethernet|Ethernet konfigurieren|Configurer Ethernet|Configurar Ethernet
启用接口|Enable interface|Включить интерфейс|Schnittstelle aktivieren|Activer l’interface|Activar interfaz
IPv4 地址|IPv4 address|Адрес IPv4|IPv4-Adresse|Adresse IPv4|Dirección IPv4
子网前缀长度|Subnet prefix length|Длина префикса подсети|Subnetzpräfixlänge|Longueur du préfixe de sous-réseau|Longitud del prefijo de subred
例如 24 对应 255.255.255.0。|For example, 24 corresponds to 255.255.255.0.|Например, 24 соответствует 255.255.255.0.|24 entspricht zum Beispiel 255.255.255.0.|Par exemple, 24 correspond à 255.255.255.0.|Por ejemplo, 24 corresponde a 255.255.255.0.
请输入有效的 IPv4 地址。|Enter a valid IPv4 address.|Введите допустимый IPv4-адрес.|Geben Sie eine gültige IPv4-Adresse ein.|Saisissez une adresse IPv4 valide.|Introduce una dirección IPv4 válida.
子网前缀须为 0–32 的整数。|Enter a whole-number subnet prefix from 0 to 32.|Введите целое число от 0 до 32 для префикса.|Geben Sie eine ganze Präfixlänge von 0 bis 32 ein.|Saisissez une longueur de préfixe entière entre 0 et 32.|Introduzca una longitud de prefijo entera entre 0 y 32.
同一控制器的维护网和业务网不能使用相同的地址。|Use separate addresses for the maintenance and operational networks on each controller.|Используйте разные адреса для служебной и рабочей сети каждого контроллера.|Verwenden Sie getrennte Adressen für Wartungs- und Betriebsnetz am selben Steuergerät.|Utilisez des adresses distinctes pour les réseaux de maintenance et d’exploitation de chaque contrôleur.|Use direcciones distintas para las redes de mantenimiento y operación de cada controlador.
保存并配置协议|Save and configure protocols|Сохранить и настроить протоколы|Speichern und Protokolle konfigurieren|Enregistrer et configurer les protocoles|Guardar y configurar protocolos
RS485 接口|RS485 port|Порт RS485|RS485-Anschluss|Port RS485|Puerto RS485
通信接口|Communication port|Порт связи|Kommunikationsanschluss|Port de communication|Puerto de comunicación
按接线统计|Based on wiring|По схеме подключения|Nach Verdrahtung|Selon le câblage|Según el cableado
车厢数量|Car count|Число вагонов|Anzahl der Wagen|Nombre de voitures|Número de coches
控制器数量|Controller count|Число контроллеров|Anzahl der Steuergeräte|Nombre de contrôleurs|Número de controladores
控制器总数|Total controllers|Всего контроллеров|Steuergeräte gesamt|Total des contrôleurs|Total de controladores
控制器|Controller|Контроллер|Steuergerät|Contrôleur|Controlador
控制器 {0}|Controller {0}|Контроллер {0}|Steuergerät {0}|Contrôleur {0}|Controlador {0}
选择控制器|Select controller|Выбрать контроллер|Steuergerät auswählen|Choisir un contrôleur|Seleccionar controlador
无控制器|No controller|Нет контроллера|Kein Steuergerät|Sans contrôleur|Sin controlador
此车厢未配置控制器。|This car has no controller.|В этом вагоне нет контроллера.|Dieser Wagen hat kein Steuergerät.|Cette voiture n’a pas de contrôleur.|Este coche no tiene controlador.
当前项目未配置控制器。|This project has no controllers.|В этом проекте нет контроллеров.|Dieses Projekt hat keine Steuergeräte.|Ce projet n’a aucun contrôleur.|Este proyecto no tiene controladores.
CAN 拓扑|CAN topology|Топология CAN|CAN-Topologie|Topologie CAN|Topología CAN
CAN 接口|CAN port|Порт CAN|CAN-Anschluss|Port CAN|Puerto CAN
未启用 CAN|CAN disabled|CAN отключён|CAN deaktiviert|CAN désactivé|CAN desactivado
CAN1 与 CAN2 连成环路|Connect CAN1 and CAN2 in a ring|Соединить CAN1 и CAN2 в кольцо|CAN1 und CAN2 zum Ring verbinden|Relier CAN1 et CAN2 en anneau|Conectar CAN1 y CAN2 en anillo
两端共用一组探测器，用于检测环路中间断路。|Both ports share the detectors for detecting an open circuit in the ring.|Оба порта используют общие извещатели для выявления обрыва кольца.|Beide Ports nutzen dieselben Melder zur Erkennung von Ringunterbrechungen.|Les deux ports partagent les détecteurs pour repérer une coupure dans l’anneau.|Ambos puertos comparten los detectores para detectar cortes en el anillo.
环路探测器|Ring detectors|Извещатели кольца|Ringmelder|Détecteurs de l’anneau|Detectores del anillo
未接入探测器|No detectors connected|Извещатели не подключены|Keine Melder angeschlossen|Aucun détecteur raccordé|Sin detectores conectados
添加探测器|Add detector|Добавить извещатель|Melder hinzufügen|Ajouter un détecteur|Añadir detector
移除探测器|Remove detector|Удалить извещатель|Melder entfernen|Retirer le détecteur|Quitar detector
移除 {0}|Remove {0}|Удалить {0}|{0} entfernen|Retirer {0}|Quitar {0}
BMS 接入|BMS connection|Подключение BMS|BMS-Anschluss|Raccordement BMS|Conexión BMS
未接入|Not connected|Не подключено|Nicht angeschlossen|Non raccordé|Sin conexión
环路状态|Ring status|Состояние кольца|Ringzustand|État de l’anneau|Estado del anillo
环路闭合|Ring closed|Кольцо замкнуто|Ring geschlossen|Anneau fermé|Anillo cerrado
环路断开|Ring open|Кольцо разомкнуто|Ring unterbrochen|Anneau ouvert|Anillo abierto
CAN 环路断开|CAN ring open|Обрыв кольца CAN|CAN-Ring unterbrochen|Anneau CAN ouvert|Anillo CAN abierto
CAN 环路已恢复|CAN ring restored|Кольцо CAN восстановлено|CAN-Ring wiederhergestellt|Anneau CAN rétabli|Anillo CAN restablecido
模拟 CAN 环路断开|Simulate a CAN ring break|Имитировать обрыв кольца CAN|CAN-Ringunterbrechung simulieren|Simuler une coupure de l’anneau CAN|Simular corte del anillo CAN
恢复 CAN 环路|Restore CAN ring|Восстановить кольцо CAN|CAN-Ring wiederherstellen|Rétablir l’anneau CAN|Restablecer el anillo CAN
CAN1 与 CAN2 分段接收探测器数据。|CAN1 and CAN2 receive detector data on separate segments.|CAN1 и CAN2 принимают данные извещателей на отдельных сегментах.|CAN1 und CAN2 empfangen Melderdaten auf getrennten Segmenten.|CAN1 et CAN2 reçoivent les données sur des segments distincts.|CAN1 y CAN2 reciben datos de detectores en segmentos separados.
按 CAN 接线统计|Based on CAN wiring|По схеме CAN|Nach CAN-Verdrahtung|Selon le câblage CAN|Según el cableado CAN
探测器温度|Detector temperature|Температура извещателя|Meldertemperatur|Température du détecteur|Temperatura del detector
探测器 {0} 温度|Detector {0} temperature|Температура извещателя {0}|Temperatur Melder {0}|Température du détecteur {0}|Temperatura del detector {0}
编组配置已保存|Consist configuration saved|Конфигурация состава сохранена|Zugkonfiguration gespeichert|Configuration de la rame enregistrée|Configuración del tren guardada
无法保存编组配置。|Could not save the consist configuration.|Не удалось сохранить конфигурацию состава.|Die Zugkonfiguration konnte nicht gespeichert werden.|Impossible d’enregistrer la configuration de la rame.|No se pudo guardar la configuración del tren.
请先处理此项目中进行的设备事务。|Finish this project’s active device operations first.|Завершите текущие операции с устройствами этого проекта.|Zuerst die laufenden Gerätevorgänge dieses Projekts abschließen.|Terminez d’abord les opérations en cours sur les appareils du projet.|Termine primero las operaciones de dispositivos de este proyecto.
编组已在其他窗口修改，请重新打开。|The consist changed in another window. Reopen the editor.|Состав изменён в другом окне. Откройте редактор заново.|Der Zugverband wurde in einem anderen Fenster geändert. Öffnen Sie den Editor erneut.|La rame a été modifiée dans une autre fenêtre. Rouvrez l’éditeur.|El tren se modificó en otra ventana. Vuelva a abrir el editor.
烟雾仅采集|Smoke monitoring only|Только измерение дыма|Rauch nur erfassen|Acquisition fumée seule|Solo adquisición de humo
独立双 CAN|Independent dual CAN|Два независимых CAN|Zwei unabhängige CAN-Busse|Double CAN indépendant|CAN doble independiente
烟感与车间支援|Smoke detection and inter-car support|Дым и межвагонная помощь|Rauchmeldung und Wagenunterstützung|Détection de fumée et assistance entre voitures|Detección de humo y asistencia entre coches
`;
  // Add exact UI phrases or anchored {0} templates. Captures retain identifiers and numbers.
  const additional = [`
演示账号|Demo account|Демоаккаунт|Demokonto|Compte de démo|Cuenta de demostración
诊断会话|Diagnostic session|Сеанс диагностики|Diagnosesitzung|Session de diagnostic|Sesión de diagnóstico
已连接|Connected|Подключено|Verbunden|Connecté|Conectado
未连接|Disconnected|Не подключено|Nicht verbunden|Non connecté|Desconectado
串口|Serial|Последовательный порт|Seriell|Port série|Puerto serie
模拟维护网|Simulated maintenance LAN|Модельная служебная сеть|Simuliertes Wartungsnetz|Réseau de maintenance simulé|Red de mantenimiento simulada
未选择设备|No device selected|Устройство не выбрано|Kein Gerät ausgewählt|Aucun équipement sélectionné|Ningún equipo seleccionado
波特率|Baud rate|Скорость порта|Baudrate|Débit en bauds|Baudios
串口校验|Serial parity|Чётность порта|Serielle Parität|Parité série|Paridad serie
同一接口的报文共用串口参数。|Messages on this port share its serial settings.|Сообщения одного порта используют общие параметры.|Nachrichten dieses Ports teilen dieselben seriellen Einstellungen.|Les messages de ce port partagent les paramètres série.|Los mensajes de este puerto comparten la configuración serie.
无校验|No parity|Без контроля чётности|Keine Parität|Sans parité|Sin paridad
偶校验|Even parity|Чётный паритет|Gerade Parität|Parité paire|Paridad par
奇校验|Odd parity|Нечётный паритет|Ungerade Parität|Parité impaire|Paridad impar
停止位|Stop bits|Стоп-биты|Stoppbits|Bits d’arrêt|Bits de parada
串口速率|Serial speed|Скорость порта|Schnittstellenrate|Débit du port série|Velocidad del puerto
维护端口|Maintenance port|Порт обслуживания|Wartungsport|Port de maintenance|Puerto de mantenimiento
适配方式|Adapter|Адаптер|Adapter|Adaptateur|Adaptador
断开连接|Disconnect|Отключить|Trennen|Déconnecter|Desconectar
连接模拟设备|Connect simulated device|Подключить модельное устройство|Simuliertes Gerät verbinden|Connecter l’équipement simulé|Conectar equipo simulado
等待建立本地模拟会话…|Waiting for a local simulation session…|Ожидание модельного сеанса…|Warten auf lokale Simulationssitzung…|En attente de la session simulée…|Esperando una sesión simulada…
诊断命令|Diagnostic command|Команда диагностики|Diagnosebefehl|Commande de diagnostic|Comando de diagnóstico
输入诊断命令|Enter a diagnostic command|Введите команду диагностики|Diagnosebefehl eingeben|Saisissez une commande de diagnostic|Introduzca un comando de diagnóstico
停止录制|Stop recording|Остановить запись|Aufzeichnung stoppen|Arrêter l’enregistrement|Detener grabación
开始录制|Record|Начать запись|Aufzeichnen|Enregistrer|Grabar
导出录制|Export recording|Экспорт записи|Aufzeichnung exportieren|Exporter l’enregistrement|Exportar grabación
清屏|Clear console|Очистить экран|Konsole leeren|Effacer l’écran|Limpiar consola
上限 5 次 / 秒|Limit: 5 per second|Лимит: 5 в секунду|Max. 5 pro Sekunde|Limite de 5 par seconde|Límite de 5 por segundo
台架序列|Bench sequences|Стендовые последовательности|Prüfstandssequenzen|Séquences de banc|Secuencias de banco
模拟帧字节|Simulated frame bytes|Байты модельного кадра|Simulierte Framebytes|Octets de trame simulés|Bytes de trama simulados
发送间隔|Send interval|Интервал отправки|Sendeintervall|Intervalle d’émission|Intervalo de envío
周期回显 5 帧|Echo five frames|Эхо пяти кадров|Fünf Frames spiegeln|Renvoyer cinq trames|Repetir cinco tramas
回放录制帧|Replay recorded frames|Воспроизвести запись|Aufzeichnung abspielen|Rejouer les trames|Reproducir tramas
取消序列|Cancel sequence|Отменить последовательность|Sequenz abbrechen|Annuler la séquence|Cancelar secuencia
演练帧回显|Simulated frame echo|Имитация эха кадра|Simuliertes Frame-Echo|Écho de trame simulé|Eco de trama simulado
通道统计|Channel statistics|Статистика канала|Kanalstatistik|Statistiques du canal|Estadísticas de canal
丢弃|Dropped|Отброшено|Verworfen|Abandonnées|Descartadas
调试环境|Diagnostic environment|Среда диагностики|Diagnoseumgebung|Environnement de diagnostic|Entorno de diagnóstico
现场诊断|Field diagnostics|Диагностика на месте|Felddiagnose|Diagnostic sur site|Diagnóstico de campo
隔离台架演练|Isolated bench simulation|Изолированный стенд|Isolierte Prüfstandssimulation|Simulation sur banc isolé|Simulación en banco aislado
本机账号|Local account|Локальная учётная запись|Lokales Konto|Compte local|Cuenta local
已登录|Signed in|Вход выполнен|Angemeldet|Connecté|Sesión iniciada
未登录|Signed out|Вход не выполнен|Abgemeldet|Déconnecté|Sin sesión
当前账号|Current account|Текущая учётная запись|Aktuelles Konto|Compte actuel|Cuenta actual
选择演示账号进入对应角色工作区。|Choose a demo account to enter its role workspace.|Выберите демоаккаунт для входа в рабочую область роли.|Demokonto für den Rollenarbeitsbereich wählen.|Choisissez le compte de démo du rôle souhaité.|Elija la cuenta de demostración del rol deseado.
切换账号|Switch account|Сменить учётную запись|Konto wechseln|Changer de compte|Cambiar cuenta
模拟登录|Simulate sign-in|Имитировать вход|Anmeldung simulieren|Simuler la connexion|Simular acceso
离线许可|Offline license|Автономная лицензия|Offline-Lizenz|Licence hors ligne|Licencia sin conexión
许可有效|License valid|Лицензия действительна|Lizenz gültig|Licence valide|Licencia válida
许可失效|License invalid|Лицензия недействительна|Lizenz ungültig|Licence non valide|Licencia no válida
绑定工作站|Bound workstation|Привязанная станция|Gebundene Station|Station associée|Estación vinculada
项目范围|Project scope|Область проектов|Projektumfang|Projets couverts|Ámbito de proyectos
基础环线、烟感支援变体|Ring baseline and smoke assistance variant|Базовая кольцевая линия и вариант с поддержкой|Ringlinie und Rauchmeldevariante|Ligne circulaire et variante fumée/assistance|Línea circular y variante de humo/asistencia
有效期|Validity|Срок действия|Gültigkeit|Validité|Vigencia
已失效|Expired|Истекла|Abgelaufen|Expirée|Caducada
管理演示许可|Manage demo license|Управление демолицензией|Demolizenz verwalten|Gérer la licence de démo|Gestionar licencia de demostración
离线恢复|Offline recovery|Автономное восстановление|Offline-Wiederherstellung|Récupération hors ligne|Recuperación sin conexión
许可文件|License file|Файл лицензии|Lizenzdatei|Fichier de licence|Archivo de licencia
工作站标识|Workstation ID|ID станции|Stationskennung|ID de station|ID de estación
授权范围|License scope|Область лицензии|Lizenzumfang|Portée de la licence|Ámbito de licencia
两套模拟项目|Two simulation projects|Два модельных проекта|Zwei Simulationsprojekte|Deux projets simulés|Dos proyectos simulados
导入演示许可|Import demo license|Импорт демолицензии|Demolizenz importieren|Importer la licence de démo|Importar licencia de demostración
下载演示文件|Download demo file|Скачать демофайл|Demodatei herunterladen|Télécharger le fichier de démo|Descargar archivo de demostración
到期场景|Expiry scenario|Сценарий истечения|Ablaufszenario|Scénario d’expiration|Escenario de caducidad
模拟许可到期|Simulate expiry|Имитировать истечение|Lizenzablauf simulieren|Simuler l’expiration|Simular caducidad
管理员离线恢复|Offline admin recovery|Восстановление администратора|Offline-Adminwiederherstellung|Récupération administrateur hors ligne|Recuperación de administrador sin conexión
账号库代次|Account database generation|Поколение базы аккаунтов|Generation der Kontendatenbank|Génération de la base de comptes|Generación de base de cuentas
当前请求|Current request|Текущий запрос|Aktuelle Anforderung|Demande actuelle|Solicitud actual
尚未生成|Not generated|Ещё не создан|Noch nicht erstellt|Non générée|Sin generar
生成并导出请求|Create and export request|Создать и экспортировать запрос|Anforderung erstellen und exportieren|Créer et exporter la demande|Crear y exportar solicitud
下载匹配的演示恢复文件|Download matching demo recovery file|Скачать демофайл восстановления|Passende Demo-Wiederherstellungsdatei laden|Télécharger le fichier de récupération associé|Descargar archivo de recuperación asociado
导入恢复文件|Import recovery file|Импорт файла восстановления|Wiederherstellungsdatei importieren|Importer le fichier de récupération|Importar archivo de recuperación
账号登录|Sign-in|Вход|Anmeldung|Connexion|Acceso
账号恢复|Account recovery|Восстановление аккаунта|Kontowiederherstellung|Récupération de compte|Recuperación de cuenta
设备监测|Device monitoring|Мониторинг устройств|Geräteüberwachung|Supervision des équipements|Supervisión de equipos
允许|Allowed|Разрешено|Erlaubt|Autorisé|Permitido
参数与协议草稿|Parameter & protocol drafts|Черновики параметров и протоколов|Parameter- und Protokollentwürfe|Brouillons de paramètres et protocoles|Borradores de parámetros y protocolos
按授权|By permission|По разрешению|Nach Berechtigung|Selon habilitation|Según permiso
演示授权|Demo permission|Деморазрешение|Demoberechtigung|Droit de démonstration|Permiso de demostración
需独立授权|Separate permission required|Нужно отдельное разрешение|Separate Berechtigung nötig|Habilitation distincte requise|Requiere permiso separado
维护权限|Maintenance permission|Право обслуживания|Wartungsberechtigung|Droit de maintenance|Permiso de mantenimiento
用户与角色|Users & roles|Пользователи и роли|Benutzer und Rollen|Utilisateurs et rôles|Usuarios y roles
独立授权|Separate permission|Отдельное разрешение|Separate Berechtigung|Habilitation distincte|Permiso separado
新增账号|Add account|Создать аккаунт|Konto hinzufügen|Ajouter un compte|Añadir cuenta
搜索本机账号|Find local account|Найти локальный аккаунт|Lokales Konto suchen|Rechercher un compte local|Buscar cuenta local
搜索账号或角色|Search by account or role|Поиск по аккаунту или роли|Konto oder Rolle suchen|Rechercher un compte ou un rôle|Buscar cuenta o rol
请检查账号标识和角色|Check the account ID and role.|Проверьте идентификатор и роль.|Kontokennung und Rolle prüfen.|Vérifiez l’identifiant et le rôle.|Compruebe el identificador y el rol.
账号|Account|Учётная запись|Konto|Compte|Cuenta
启用|Enabled|Включено|Aktiviert|Activé|Activado
停用|Disabled|Отключено|Deaktiviert|Désactivé|Desactivado
编辑|Edit|Изменить|Bearbeiten|Modifier|Editar
新增本机账号|New local account|Новый локальный аккаунт|Neues lokales Konto|Nouveau compte local|Nueva cuenta local
编辑本机账号|Edit local account|Изменить локальный аккаунт|Lokales Konto bearbeiten|Modifier le compte local|Editar cuenta local
账号标识|Account ID|ID аккаунта|Kontokennung|ID du compte|ID de cuenta
启用此账号|Enable account|Включить аккаунт|Konto aktivieren|Activer ce compte|Activar cuenta
保存账号|Save account|Сохранить аккаунт|Konto speichern|Enregistrer le compte|Guardar cuenta
角色能力|Role capabilities|Права ролей|Rollenberechtigungen|Droits par rôle|Permisos por rol
项目模板|Project template|Шаблон проекта|Projektvorlage|Modèle de projet|Plantilla de proyecto
当前模板|Current template|Текущий шаблон|Aktuelle Vorlage|Modèle actuel|Plantilla actual
评审状态|Review status|Статус проверки|Prüfstatus|État de revue|Estado de revisión
待复核|Pending review|Ожидает проверки|Prüfung ausstehend|À vérifier|Pendiente de revisión
记录模板复核|Record template review|Записать проверку шаблона|Vorlagenprüfung erfassen|Consigner la revue du modèle|Registrar revisión de plantilla
已复核|Reviewed|Проверено|Geprüft|Vérifié|Revisado
导出评审清单|Export review manifest|Экспорт перечня проверки|Prüfliste exportieren|Exporter le manifeste de revue|Exportar lista de revisión
信任目录|Trust catalog|Каталог доверия|Vertrauenskatalog|Catalogue de confiance|Catálogo de confianza
目录域|Catalog domain|Домен каталога|Katalogdomäne|Domaine du catalogue|Dominio del catálogo
仅演示|Demo only|Только демонстрация|Nur Demo|Démo seulement|Solo demostración
模板发布|Template release|Выпуск шаблона|Vorlagenfreigabe|Publication du modèle|Publicación de plantilla
演示模板评审|Demo template review|Проверка демошаблона|Prüfung der Demovorlage|Revue du modèle de démo|Revisión de plantilla de demostración
签发根|Signing root|Корень подписи|Signaturwurzel|Racine de signature|Raíz de firma
原型样例根|Prototype sample root|Образец корня прототипа|Beispielwurzel des Prototyps|Racine d’exemple du prototype|Raíz de ejemplo del prototipo
部署许可|Deployment authorization|Разрешение на развёртывание|Bereitstellungsfreigabe|Autorisation de déploiement|Permiso de despliegue
未获生产签发|No production signature|Нет производственной подписи|Keine Produktionssignatur|Sans signature de production|Sin firma de producción
收起详情|Hide details|Скрыть подробности|Details ausblenden|Masquer les détails|Ocultar detalles
查看信任记录|View trust record|Просмотр записи доверия|Vertrauenseintrag anzeigen|Afficher la fiche de confiance|Ver registro de confianza
兼容性|Compatibility|Совместимость|Kompatibilität|Compatibilité|Compatibilidad
组件|Component|Компонент|Komponente|Composant|Componente
版本 / 标识|Version / identifier|Версия / ID|Version / Kennung|Version / identifiant|Versión / ID
适用范围|Scope|Область применения|Geltungsbereich|Portée|Ámbito
桌面兼容基线|Desktop compatibility baseline|Базовая совместимость ПО|Desktop-Kompatibilitätsbasis|Référence de compatibilité bureau|Base de compatibilidad de escritorio
管理 API|Management API|API управления|Verwaltungs-API|API de gestion|API de gestión
配置模型|Configuration model|Модель конфигурации|Konfigurationsmodell|Modèle de configuration|Modelo de configuración
流程 IR|Workflow IR|IR процесса|Ablauf-IR|RI de séquence|RI de secuencia
外观与手册|Appearance & manuals|Оформление и справка|Darstellung und Handbücher|Apparence et manuels|Apariencia y manuales
界面主题|Theme|Тема|Design|Thème|Tema
离线手册语言|Offline manual language|Язык справки|Handbuchsprache|Langue du manuel hors ligne|Idioma del manual sin conexión
打开离线帮助|Open offline help|Открыть справку|Offline-Hilfe öffnen|Ouvrir l’aide hors ligne|Abrir ayuda sin conexión
演示工作站备份|Demo workstation backup|Копия демостанции|Sicherung der Demostation|Sauvegarde de station de démo|Copia de estación de demostración
导出备份|Export backup|Экспорт копии|Sicherung exportieren|Exporter la sauvegarde|Exportar copia
读取备份|Load backup|Загрузить копию|Sicherung laden|Charger la sauvegarde|Cargar copia
确认恢复演示账号|Confirm demo account restore|Подтвердить восстановление аккаунтов|Wiederherstellung der Demokonten bestätigen|Confirmer la restauration des comptes de démo|Confirmar restauración de cuentas de demostración
确认恢复|Confirm restore|Подтвердить восстановление|Wiederherstellung bestätigen|Confirmer la restauration|Confirmar restauración
账号与角色|Accounts & roles|Аккаунты и роли|Konten und Rollen|Comptes et rôles|Cuentas y roles
模板与版本|Templates & versions|Шаблоны и версии|Vorlagen und Versionen|Modèles et versions|Plantillas y versiones
工作站设置|Workstation settings|Настройки станции|Stationseinstellungen|Réglages de station|Ajustes de estación
搜索离线手册|Search offline manual|Поиск в справке|Handbuch durchsuchen|Rechercher dans le manuel|Buscar en el manual
搜索主题、命令、错误码…|Search topics, commands, errors…|Поиск тем, команд, ошибок…|Themen, Befehle, Fehler suchen…|Rechercher sujets, commandes, erreurs…|Buscar temas, comandos o códigos…
手册语言|Manual language|Язык справки|Handbuchsprache|Langue du manuel|Idioma del manual
手册目录|Manual topics|Разделы справки|Handbuchthemen|Sommaire du manuel|Temas del manual
没有匹配的主题|No matching topics|Нет подходящих тем|Keine passenden Themen|Aucun sujet correspondant|Sin temas coincidentes
打开本地手册原文|Open local manual|Открыть локальное руководство|Lokales Handbuch öffnen|Ouvrir le manuel local|Abrir manual local
没有搜索结果|No results|Нет результатов|Keine Ergebnisse|Aucun résultat|Sin resultados
清除搜索|Clear search|Очистить поиск|Suche löschen|Effacer la recherche|Borrar búsqueda
连接|Connect|Подключить|Verbinden|Connecter|Conectar
断开|Disconnect|Отключить|Trennen|Déconnecter|Desconectar
开启|On|Включено|Ein|Activé|Activado
{0} 篇|{0} topics|Тем: {0}|{0} Themen|{0} sujets|{0} temas
{0}演示账号|Demo account: {0}|Демоаккаунт: {0}|Demokonto: {0}|Compte de démo : {0}|Cuenta de demostración: {0}
{0} 详情|Details for {0}|Сведения о {0}|Details zu {0}|Détails de {0}|Detalles de {0}
{0} 路探测器|{0} detectors|Извещателей: {0}|{0} Melder|{0} détecteurs|{0} detectores
{0} 路 / 板|{0} channels per board|Каналов на плату: {0}|{0} Kanäle je Board|{0} canaux par carte|{0} canales por placa
{0} 个端点|{0} endpoints|Точек: {0}|{0} Endpunkte|{0} points|{0} extremos
{0} 个字段|{0} fields|Полей: {0}|{0} Felder|{0} champs|{0} campos
JSONC 第 {0} 行|JSONC line {0}|JSONC, строка {0}|JSONC-Zeile {0}|Ligne JSONC {0}|Línea JSONC {0}
第 {0} 行|Line {0}|Строка {0}|Zeile {0}|Ligne {0}|Línea {0}
选择状态 {0}|Select state {0}|Выбрать состояние {0}|Zustand {0} wählen|Sélectionner l’état {0}|Seleccionar estado {0}
身份、通信与反馈检查完成|Identity, communications and feedback checked|Идентификация, связь и обратная связь проверены|Identität, Kommunikation und Rückmeldung geprüft|Identité, communication et retours vérifiés|Identidad, comunicaciones y respuestas verificadas
模拟设备空闲，通道输出已关闭|Simulated device idle; channel output off|Модельное устройство свободно, выход выключен|Simuliertes Gerät im Leerlauf, Ausgang aus|Équipement simulé inactif, sortie coupée|Equipo simulado inactivo, salida apagada
模拟安装与试启动期间，控制服务暂时中断。|Control is temporarily unavailable during simulated installation and trial boot.|Во время модельной установки и запуска управление временно недоступно.|Während simulierter Installation und Teststart ist die Steuerung kurzzeitig unterbrochen.|La commande est temporairement indisponible durant l’installation simulée et le démarrage d’essai.|El control se interrumpe durante la instalación simulada y el arranque de prueba.
已确认本次模拟维护窗口|I confirm this simulated maintenance window.|Подтверждаю это модельное окно обслуживания.|Ich bestätige das simulierte Wartungsfenster.|Je confirme cette période de maintenance simulée.|Confirmo esta ventana de mantenimiento simulada.
已模拟完成更换，并复核压力与动作反馈|I have simulated the replacement and checked pressure and actuation feedback.|Замена смоделирована, давление и обратная связь проверены.|Austausch simuliert, Druck und Betätigungsrückmeldung geprüft.|Remplacement simulé, pression et retour d’actionnement vérifiés.|Sustitución simulada y señales de presión y accionamiento verificadas.
进入维护后，目标通道退出可用资源集合。|The channel is unavailable while under maintenance.|Во время обслуживания канал недоступен.|Während der Wartung steht der Kanal nicht zur Verfügung.|Le canal est indisponible pendant la maintenance.|El canal queda indisponible durante el mantenimiento.
确认表示已查看此记录，告警将随故障条件解除。|Acknowledgement records review. The alarm clears when the fault clears.|Подтверждение фиксирует просмотр. Тревога снимается при устранении причины.|Quittieren bestätigt die Sichtung. Der Alarm endet nach Behebung der Ursache.|L’acquittement consigne la lecture. L’alarme cesse à la disparition du défaut.|El reconocimiento registra la lectura. La alarma termina cuando desaparece el fallo.
没有匹配的日志，请调整筛选条件|No matching records. Adjust the filters.|Нет записей. Измените фильтры.|Keine Einträge. Filter anpassen.|Aucun journal correspondant. Ajustez les filtres.|Sin registros coincidentes. Ajuste los filtros.
此筛选条件下没有活动告警|No active alarms match these filters.|Нет активных тревог по фильтрам.|Keine aktiven Alarme für diese Filter.|Aucune alarme active pour ces filtres.|Sin alarmas activas para estos filtros.
目标设备已离线|Target device offline|Устройство вне сети|Zielgerät offline|Équipement cible hors ligne|Equipo de destino desconectado
目标设备未连接|Target disconnected|Устройство не подключено|Zielgerät getrennt|Cible déconnectée|Destino desconectado
当前角色未获模拟控制授权|Role lacks simulation permission|Нет права управления моделью|Keine Berechtigung zur Steuersimulation|Rôle non habilité à la simulation|Rol sin permiso de control simulado
输入过期，等待新样本|Stale input. Awaiting a fresh sample.|Данные устарели. Ожидание нового образца.|Eingangsdaten veraltet. Neue Probe abwarten.|Entrée périmée. Attente d’un échantillon récent.|Entrada obsoleta. Esperando una muestra nueva.
存在设备维护事务|Maintenance transaction active|Идёт обслуживание устройства|Wartungstransaktion aktiv|Transaction de maintenance active|Transacción de mantenimiento activa
资源或流程状态不满足|Resources or workflow state unavailable|Ресурсы или состояние не позволяют|Ressourcen oder Ablaufstatus ungeeignet|Ressources ou état incompatibles|Recursos o estado incompatibles
没有远程流程运行|No remote workflow running|Нет удалённого процесса|Kein Fernablauf aktiv|Aucune séquence distante en cours|Ninguna secuencia remota activa
当前流程状态不适用|Unavailable in this state|Недоступно в этом состоянии|In diesem Zustand nicht verfügbar|Indisponible dans cet état|No disponible en este estado
需要换瓶维护权限|Replacement permission required|Нужно право замены баллонов|Berechtigung zum Flaschentausch nötig|Habilitation de remplacement requise|Requiere permiso de sustitución
需要升级维护权限|Update permission required|Нужно право обновления|Updateberechtigung nötig|Habilitation de mise à jour requise|Requiere permiso de actualización
需要设备在线、反馈有效且维护空闲|Requires an online, idle device with valid feedback.|Нужны доступное свободное устройство и достоверная обратная связь.|Verbundenes, freies Gerät mit gültiger Rückmeldung erforderlich.|Équipement connecté, libre et retours valides requis.|Requiere equipo conectado, libre y con señales válidas.
需要设备在线、数据有效且维护空闲|Requires an online, idle device with valid data.|Нужны доступное свободное устройство и действительные данные.|Verbundenes, freies Gerät mit gültigen Daten erforderlich.|Équipement connecté, libre et données valides requis.|Requiere equipo conectado, libre y con datos válidos.
已有进行中的升级|Update already active|Уже выполняется обновление|Update läuft bereits|Mise à jour déjà en cours|Actualización en curso
已安装此版本|Version already installed|Версия уже установлена|Version bereits installiert|Version déjà installée|Versión ya instalada
当前角色无导出权限|Export permission required|Нет права экспорта|Exportberechtigung nötig|Habilitation d’export requise|Requiere permiso de exportación
通道 A 输出|Channel A output|Выход канала A|Ausgang A|Sortie A|Salida A
通道 B 输出|Channel B output|Выход канала B|Ausgang B|Sortie B|Salida B
气瓶 {0} 动作反馈|Cylinder {0} actuation feedback|Обратная связь баллона {0}|Betätigungsrückmeldung Flasche {0}|Retour d’actionnement de bouteille {0}|Señal de accionamiento de botella {0}
气瓶 {0} 欠压反馈|Cylinder {0} low-pressure feedback|Сигнал низкого давления баллона {0}|Unterdruckrückmeldung Flasche {0}|Retour de pression basse de bouteille {0}|Señal de baja presión de botella {0}
设备已离线。此页保留设备档案，实时读数等待下一次连接。|Device offline. Its profile is retained; readings resume on reconnection.|Устройство вне сети. Паспорт сохранён, показания возобновятся при подключении.|Gerät offline. Profil bleibt verfügbar, Messwerte folgen bei Wiederverbindung.|Équipement hors ligne. Sa fiche est conservée et les mesures reprendront à la connexion.|Equipo desconectado. Su ficha se conserva y las lecturas se reanudarán al conectar.
离线期间没有新样本|No new samples while offline|Вне сети нет новых измерений|Offline keine neuen Messwerte|Aucun échantillon hors ligne|Sin muestras nuevas durante la desconexión
探测器 01 模拟温度趋势，单位摄氏度|Detector 01 simulated temperature trend in °C|График температуры модели извещателя 01, °C|Simulierter Temperaturtrend von Melder 01 in °C|Évolution simulée de température du détecteur 01 en °C|Tendencia simulada de temperatura del detector 01 en °C
`,`
查看当前编组的设备、告警与保护资源。|Inspect devices, alarms and protection resources for this train.|Устройства, тревоги и средства защиты этого состава.|Geräte, Alarme und Schutzressourcen dieses Zuges prüfen.|Consultez les équipements, les alarmes et les moyens de protection de cette rame.|Consulte equipos, alarmas y medios de protección del tren.
查看控制板身份、实时信号与数据质量。|Inspect board identity, live signals and data quality.|Идентификация контроллера, сигналы и качество данных.|Controllerdaten, Echtzeitsignale und Datenqualität prüfen.|Consultez l’identité de la carte, les signaux et leur qualité.|Consulte la identidad de la placa, las señales y la calidad de los datos.
查看活动告警，追踪设备与处理状态。|Track active alarms, affected devices and acknowledgements.|Активные тревоги, затронутые устройства и подтверждения.|Aktive Alarme, betroffene Geräte und Quittierungen verfolgen.|Suivez les alarmes actives, les équipements et les acquittements.|Siga las alarmas activas, los equipos afectados y su reconocimiento.
编辑项目参数和 JSONC 草稿，预览模拟配置事务。|Edit parameters and JSONC drafts, then preview a configuration transaction.|Редактируйте параметры и JSONC, проверяйте модельную транзакцию.|Parameter und JSONC bearbeiten und Konfigurationstransaktionen simulieren.|Modifiez les paramètres et le brouillon JSONC puis simulez son transfert.|Edite los parámetros y el borrador JSONC y simule su transferencia.
配置端点、信号映射与报文布局。|Configure endpoints, signals and message layouts.|Настройте конечные точки, сигналы и структуру сообщений.|Endpunkte, Signalzuordnung und Nachrichtenaufbau konfigurieren.|Configurez les points de communication, les signaux et les trames.|Configure extremos, señales y estructuras de mensajes.
编辑业务状态与转移，在本地运行仿真。|Edit states and transitions and run a local simulation.|Изменяйте состояния и переходы, запускайте локальную модель.|Zustände und Übergänge bearbeiten und lokal simulieren.|Modifiez les états et les transitions et simulez-les localement.|Edite estados y transiciones y simúlelos localmente.
查看控制条件，登记换瓶并追踪维护记录。|Inspect control conditions, register cylinders and track maintenance.|Проверяйте условия управления, регистрируйте замену баллонов и обслуживание.|Steuerbedingungen prüfen, Flaschentausch erfassen und Wartung verfolgen.|Consultez les conditions de commande, consignez les remplacements et la maintenance.|Revise las condiciones de control y registre cambios de botella y mantenimiento.
按设备管理模拟下载、安装与健康确认。|Manage simulated downloads, installation and health checks by device.|Управляйте модельной загрузкой, установкой и проверкой устройств.|Simulierte Downloads, Installationen und Funktionsprüfungen je Gerät verwalten.|Gérez les téléchargements simulés, installations et vérifications par équipement.|Gestione descargas simuladas, instalaciones y verificaciones por equipo.
按设备和事件检索运行记录与操作轨迹。|Search operating and audit records by device or event.|Ищите записи работы и действий по устройствам и событиям.|Betriebs- und Auditprotokolle nach Gerät oder Ereignis durchsuchen.|Recherchez les journaux d’exploitation et d’audit par équipement ou événement.|Busque registros operativos y de auditoría por equipo o evento.
使用模拟 Telnet、串口和 CAN 诊断会话。|Run simulated Telnet, serial and CAN diagnostics.|Модельная диагностика Telnet, последовательного порта и CAN.|Diagnosesitzungen für Telnet, serielle Schnittstelle und CAN simulieren.|Simulez des sessions de diagnostic Telnet, série et CAN.|Simule sesiones de diagnóstico Telnet, serie y CAN.
管理工作站外观、账号、模板与版本。|Manage appearance, accounts, templates and versions.|Настраивайте оформление, учётные записи, шаблоны и версии.|Darstellung, Konten, Vorlagen und Versionen verwalten.|Gérez l’apparence, les comptes, les modèles et les versions.|Gestione la apariencia, las cuentas, las plantillas y las versiones.
查找操作手册、字段说明与故障排查。|Find operating instructions, field descriptions and troubleshooting help.|Инструкции, пояснения полей и устранение неисправностей.|Bedienhinweise, Feldbeschreibungen und Fehlerhilfe finden.|Retrouvez les procédures, la description des champs et le dépannage.|Consulte instrucciones, descripciones de campos y resolución de problemas.
管理模拟工作站的身份与离线许可。|Manage workstation sign-in and the simulated offline license.|Вход на станцию и автономная демонстрационная лицензия.|Anmeldung und simulierte Offline-Lizenz der Station verwalten.|Gérez la session et la licence hors ligne de la station simulée.|Gestione el acceso y la licencia sin conexión de la estación simulada.
工作站|Workstation|Рабочая станция|Arbeitsstation|Station de travail|Estación de trabajo
本地仿真|Local simulation|Локальная модель|Lokale Simulation|Simulation locale|Simulación local
监控中|Monitoring|Наблюдение|Überwachung aktiv|Supervision active|Supervisión activa
切换导航|Toggle navigation|Переключить навигацию|Navigation umschalten|Basculer la navigation|Alternar navegación
评审记录|Review notes|Журнал замечаний|Prüfanmerkungen|Notes de revue|Notas de revisión
页面搜索|Find a page|Поиск страницы|Seitensuche|Recherche de page|Buscar página
页面评审|Page review|Оценка страницы|Seitenprüfung|Revue de la page|Revisión de página
修改意见|Requested change|Предлагаемое изменение|Änderungswunsch|Modification souhaitée|Cambio solicitado
记录希望调整的字段、布局或操作步骤|Describe a field, layout or step to change|Укажите поле, компоновку или шаг для изменения|Feld, Layout oder zu ändernden Schritt angeben|Indiquez le champ, la disposition ou l’étape à modifier|Indique el campo, el diseño o el paso que desea cambiar
尚无意见|No notes yet|Замечаний пока нет|Noch keine Anmerkungen|Aucune remarque|Sin comentarios
请填写修改意见|Enter a review note.|Введите замечание.|Bitte Anmerkung eingeben.|Saisissez une remarque.|Escriba un comentario.
评审意见已保存|Review note saved|Замечание сохранено|Anmerkung gespeichert|Remarque enregistrée|Comentario guardado
保存意见|Save note|Сохранить замечание|Anmerkung speichern|Enregistrer la remarque|Guardar comentario
导出全部意见（{0}）|Export all notes ({0})|Экспорт замечаний ({0})|Alle Anmerkungen exportieren ({0})|Exporter les remarques ({0})|Exportar comentarios ({0})
未找到页面|Page not found|Страница не найдена|Seite nicht gefunden|Page introuvable|Página no encontrada
搜索页面|Find a page|Поиск страницы|Seite suchen|Rechercher une page|Buscar página
输入页面名称|Enter a page name|Введите название страницы|Seitennamen eingeben|Saisissez le nom d’une page|Introduzca el nombre de una página
错误码|Error code|Код ошибки|Fehlercode|Code d’erreur|Código de error
处置|Response|Действия|Maßnahme|Traitement|Actuación
操作模式|Mode|Режим|Betriebsart|Mode|Modo
本地控制仿真|Local control simulation|Локальная имитация управления|Lokale Steuersimulation|Simulation locale de commande|Simulación local de control
操作原因|Reason|Причина|Begründung|Motif|Motivo
填写本次模拟操作的原因|Enter a reason for this simulated action|Укажите причину модельной операции|Grund für die simulierte Aktion eingeben|Indiquez le motif de cette opération simulée|Indique el motivo de la operación simulada
控制|Control|Управление|Steuerung|Commande|Control
运行自检|Run self-test|Запустить самопроверку|Selbsttest starten|Lancer l’autotest|Ejecutar autoprueba
确认模拟操作|Confirm simulation|Подтвердить имитацию|Simulation bestätigen|Confirmer la simulation|Confirmar simulación
进入换瓶维护|Begin cylinder replacement|Начать замену баллона|Flaschentausch einleiten|Commencer le remplacement|Iniciar sustitución de botella
目标|Target|Цель|Ziel|Cible|Destino
旧瓶编号|Previous cylinder ID|Номер старого баллона|Alte Flaschenkennung|ID de l’ancienne bouteille|ID de botella anterior
开始维护|Begin maintenance|Начать обслуживание|Wartung beginnen|Démarrer la maintenance|Iniciar mantenimiento
登记新瓶|Register new cylinder|Регистрация нового баллона|Neue Flasche erfassen|Enregistrer la nouvelle bouteille|Registrar botella nueva
旧瓶|Previous cylinder|Старый баллон|Alte Flasche|Ancienne bouteille|Botella anterior
自动检查|Automatic checks|Автопроверки|Automatische Prüfungen|Vérifications automatiques|Comprobaciones automáticas
新瓶编号|New cylinder ID|Номер нового баллона|Neue Flaschenkennung|ID de la nouvelle bouteille|ID de botella nueva
输入与旧瓶不同的编号|Enter a different cylinder ID|Введите другой номер баллона|Andere Flaschenkennung eingeben|Saisissez un autre ID de bouteille|Introduzca otro ID de botella
更换原因|Replacement reason|Причина замены|Austauschgrund|Motif du remplacement|Motivo de la sustitución
确认换瓶|Confirm replacement|Подтвердить замену|Austausch bestätigen|Confirmer le remplacement|Confirmar sustitución
确认维护窗口|Confirm maintenance window|Подтвердить окно обслуживания|Wartungsfenster bestätigen|Confirmer la période de maintenance|Confirmar ventana de mantenimiento
版本|Version|Версия|Version|Version|Versión
验证方式|Verification|Проверка|Prüfverfahren|Vérification|Verificación
本地模拟包与兼容性检查|Local package and compatibility check|Локальная проверка пакета и совместимости|Lokale Paket- und Kompatibilitätsprüfung|Contrôle local du paquet et de compatibilité|Verificación local del paquete y compatibilidad
升级|Update|Обновление|Update|Mise à jour|Actualización
开始模拟下载|Start simulated download|Начать модельную загрузку|Simulierten Download starten|Démarrer le téléchargement simulé|Iniciar descarga simulada
安装模拟固件|Install simulated firmware|Установить модельную прошивку|Simulierte Firmware installieren|Installer le micrologiciel simulé|Instalar firmware simulado
事务|Transaction|Транзакция|Transaktion|Transaction|Transacción
影响|Impact|Влияние|Auswirkung|Impact|Impacto
确认安装|Confirm installation|Подтвердить установку|Installation bestätigen|Confirmer l’installation|Confirmar instalación
目标项目|Target project|Целевой проект|Zielprojekt|Projet cible|Proyecto de destino
本地草稿|Local drafts|Локальные черновики|Lokale Entwürfe|Brouillons locaux|Borradores locales
保留在原项目中|Retained in original project|Хранятся в исходном проекте|Verbleiben im ursprünglichen Projekt|Conservés dans le projet d’origine|Se conservan en el proyecto original
记录 ID|Record ID|ID записи|Eintrags-ID|ID de l’enregistrement|ID de registro
操作人|Actor|Исполнитель|Ausführender|Intervenant|Responsable
模拟设备|Simulated device|Модельное устройство|Simuliertes Gerät|Équipement simulé|Equipo simulado
确认已查看|Mark as reviewed|Отметить просмотр|Als gelesen markieren|Confirmer la lecture|Marcar como revisada
当前没有事件|No events|Нет событий|Keine Ereignisse|Aucun événement|Sin eventos
趋势时间窗口|Trend time range|Интервал тренда|Trendzeitraum|Plage de tendance|Intervalo de tendencia
已暂停|Paused|Приостановлено|Pausiert|Suspendu|Pausado
未选择|Not selected|Не выбрано|Nicht ausgewählt|Non sélectionné|Sin seleccionar
模块|Module|Модуль|Modul|Module|Módulo
经典 CAN|Classic CAN|Классический CAN|Klassischer CAN|CAN classique|CAN clásico
端点属性|Endpoint properties|Свойства точки|Endpunkteigenschaften|Propriétés du point|Propiedades del extremo
端点标识|Endpoint ID|ID точки|Endpunktkennung|ID du point|ID de extremo
协议类型|Protocol type|Тип протокола|Protokolltyp|Type de protocole|Tipo de protocolo
总线|Bus|Шина|Bus|Bus|Bus
对端地址|Peer address|Адрес узла|Gegenstellenadresse|Adresse du pair|Dirección del par
对端端口|Peer port|Порт узла|Gegenstellenport|Port du pair|Puerto del par
方向|Direction|Направление|Richtung|Sens|Dirección
接收|Receive|Приём|Empfangen|Recevoir|Recibir
发送|Send|Передача|Senden|Envoyer|Enviar
收发|Send & receive|Приём и передача|Senden und empfangen|Émission et réception|Enviar y recibir
报文标识|Message ID|ID сообщения|Nachrichtenkennung|ID de message|ID de mensaje
通信报文|Messages|Сообщения|Nachrichten|Messages|Mensajes
结构图|Frame diagram|Схема кадра|Frame-Diagramm|Schéma de trame|Diagrama de trama
报文结构|Frame layout|Структура кадра|Frame-Aufbau|Structure de la trame|Estructura de la trama
报文字节图|Message byte diagram|Схема байтов сообщения|Byte-Diagramm|Schéma des octets|Diagrama de bytes
点击字节，查看或修改它的用途。|Select a byte to view or change its purpose.|Выберите байт, чтобы просмотреть или изменить его назначение.|Wählen Sie ein Byte, um seine Funktion zu sehen oder zu ändern.|Sélectionnez un octet pour consulter ou modifier son rôle.|Seleccione un byte para ver o cambiar su función.
通信设置|Communication settings|Настройки связи|Kommunikationseinstellungen|Paramètres de communication|Configuración de comunicación
本机以太网接口|Local Ethernet interface|Локальный интерфейс Ethernet|Lokale Ethernet-Schnittstelle|Interface Ethernet locale|Interfaz Ethernet local
绑定接口|Bound interface|Привязанный интерфейс|Zugeordnete Schnittstelle|Interface associée|Interfaz vinculada
当前设备可用|Available on this device|Доступно на этом устройстве|Auf diesem Gerät verfügbar|Disponible sur cet appareil|Disponible en este dispositivo
当前设备未启用|Disabled on this device|Отключено на этом устройстве|Auf diesem Gerät deaktiviert|Désactivée sur cet appareil|Desactivada en este dispositivo
请选择有效的本机以太网接口。|Select a valid local Ethernet interface.|Выберите допустимый локальный интерфейс Ethernet.|Wählen Sie eine gültige lokale Ethernet-Schnittstelle.|Sélectionnez une interface Ethernet locale valide.|Seleccione una interfaz Ethernet local válida.
对端或组播地址|Peer or multicast address|Адрес узла или группы|Gegenstellen- oder Multicast-Adresse|Adresse distante ou multicast|Dirección remota o multicast
UDP 接收按地址、端口和报文内容匹配。|UDP messages are matched by address, port and payload.|Сообщения UDP сопоставляются по адресу, порту и содержимому.|UDP-Nachrichten werden nach Adresse, Port und Nutzdaten zugeordnet.|Les messages UDP sont identifiés par leur adresse, leur port et leur contenu.|Los mensajes UDP se identifican por dirección, puerto y contenido.
已解码|Decoded|Декодировано|Dekodiert|Décodé|Decodificado
未匹配报文|Unmatched message|Сообщение не сопоставлено|Keine passende Nachricht|Message non reconnu|Mensaje sin coincidencia
报文校验失败|Message validation failed|Ошибка проверки сообщения|Nachrichtenprüfung fehlgeschlagen|Échec de la validation du message|Falló la validación del mensaje
匹配冲突|Ambiguous match|Неоднозначное совпадение|Mehrdeutige Zuordnung|Correspondance ambiguë|Coincidencia ambigua
此接口上没有匹配的接收报文。|No matching receive message on this interface.|На этом интерфейсе нет подходящего сообщения.|Auf dieser Schnittstelle gibt es keine passende Empfangsnachricht.|Aucun message correspondant sur cette interface.|Ningún mensaje coincide en esta interfaz.
接收字节数与报文长度不一致。|Received byte count differs from the message length.|Число принятых байтов не соответствует длине сообщения.|Die Anzahl empfangener Bytes stimmt nicht mit der Nachrichtenlänge überein.|Le nombre d’octets reçus diffère de la longueur du message.|La cantidad de bytes recibidos difiere de la longitud del mensaje.
请输入 1–256 个以空格分隔的十六进制字节。|Enter 1–256 hex bytes separated by spaces.|Введите 1–256 шестнадцатеричных байтов через пробел.|Geben Sie 1–256 durch Leerzeichen getrennte Hex-Bytes ein.|Saisissez 1 à 256 octets hexadécimaux séparés par des espaces.|Introduzca entre 1 y 256 bytes hexadecimales separados por espacios.
请输入有效的报文标识。|Enter a valid message identifier.|Введите допустимый идентификатор сообщения.|Geben Sie eine gültige Nachrichtenkennung ein.|Saisissez un identifiant de message valide.|Introduzca un identificador de mensaje válido.
请输入有效的 IPv4 地址和端口。|Enter a valid IPv4 address and port.|Введите допустимый IPv4-адрес и порт.|Geben Sie eine gültige IPv4-Adresse und einen Port ein.|Saisissez une adresse IPv4 et un port valides.|Introduzca una dirección IPv4 y un puerto válidos.
目标设备没有启用接收接口。|The target device has no enabled receive interfaces.|На целевом устройстве нет включённых интерфейсов приёма.|Am Zielgerät ist keine Empfangsschnittstelle aktiviert.|L’appareil cible ne dispose d’aucune interface de réception active.|El dispositivo de destino no tiene interfaces de recepción activas.
请选择目标设备。|Select a target device.|Выберите целевое устройство.|Wählen Sie ein Zielgerät aus.|Sélectionnez un appareil cible.|Seleccione un dispositivo de destino.
等待接收数据。|Waiting for data.|Ожидание данных.|Warten auf Daten.|En attente de données.|Esperando datos.
接收结果|Receive result|Результат приёма|Empfangsergebnis|Résultat de la réception|Resultado de recepción
原始报文|Raw message|Исходное сообщение|Rohnachricht|Message brut|Mensaje en bruto
接收记录|Receive log|Журнал приёма|Empfangsprotokoll|Journal de réception|Registro de recepción
手动输入报文|Enter a message manually|Ввести сообщение вручную|Nachricht manuell eingeben|Saisir un message manuellement|Introducir un mensaje manualmente
接收接口|Receive interface|Интерфейс приёма|Empfangsschnittstelle|Interface de réception|Interfaz de recepción
接收示例|Receive sample|Пример приёма|Empfangsbeispiel|Exemple de réception|Ejemplo de recepción
此接口无接收报文|No receive messages on this interface|На этом интерфейсе нет сообщений приёма|Keine Empfangsnachrichten auf dieser Schnittstelle|Aucun message de réception sur cette interface|Esta interfaz no tiene mensajes de recepción
模拟接收|Simulate reception|Имитировать приём|Empfang simulieren|Simuler la réception|Simular recepción
模拟接收示例|Simulate receiving sample|Имитировать приём примера|Empfang des Beispiels simulieren|Simuler la réception d’un exemple|Simular recepción de ejemplo
连续接收|Continuous reception|Непрерывный приём|Fortlaufender Empfang|Réception continue|Recepción continua
停止接收|Stop receiving|Остановить приём|Empfang stoppen|Arrêter la réception|Detener recepción
按字节|Bytes|По байтам|Bytes|Par octet|Por bytes
按位|Bits|По битам|Bits|Par bit|Por bits
布局单位|Layout units|Единицы схемы|Layouteinheit|Unité du schéma|Unidad del diagrama
报文位图|Message bit layout|Схема битов сообщения|Bitlayout der Nachricht|Disposition des bits du message|Disposición de bits del mensaje
字节/位|Byte/bit|Байт/бит|Byte/Bit|Octet/bit|Byte/bit
{0} 个信号|{0} signals|Сигналов: {0}|{0} Signale|{0} signaux|{0} señales
点选单个位。每个字节的第 0 位是最低位。|Select a bit. Bit 0 is the least significant bit in each byte.|Выберите бит. Бит 0 — младший бит каждого байта.|Wählen Sie ein Bit. Bit 0 ist das niederwertigste Bit jedes Bytes.|Sélectionnez un bit. Le bit 0 est le bit de poids faible de chaque octet.|Seleccione un bit. El bit 0 es el menos significativo de cada byte.
起始位（0–7）|Start bit (0–7)|Начальный бит (0–7)|Startbit (0–7)|Bit de départ (0–7)|Bit de inicio (0–7)
位长度（1–32）|Bit length (1–32)|Длина в битах (1–32)|Bitlänge (1–32)|Longueur en bits (1–32)|Longitud en bits (1–32)
从起始位向较高位延伸，满一字节后继续到下一字节。|Starts at the selected bit and continues toward higher bits, then to the next byte.|От начального бита к старшим битам, затем к следующему байту.|Läuft vom Startbit zu höheren Bits und dann zum nächsten Byte.|Part du bit indiqué vers les bits supérieurs, puis passe à l’octet suivant.|Desde el bit inicial avanza a los bits superiores y después al siguiente byte.
跨字节时，此选项决定哪段占高位。|For fields spanning bytes, sets which byte contributes the most significant bits.|Для полей из нескольких байтов задаёт старшую часть.|Legt bei Feldern über mehrere Bytes den höherwertigen Abschnitt fest.|Pour un champ couvrant plusieurs octets, définit la partie de poids fort.|Si el campo abarca varios bytes, determina qué parte ocupa los bits más significativos.
无符号整数|Unsigned integer|Целое без знака|Vorzeichenlose Ganzzahl|Entier non signé|Entero sin signo
有符号整数|Signed integer|Целое со знаком|Vorzeichenbehaftete Ganzzahl|Entier signé|Entero con signo
添加位信号|Add bit field|Добавить битовое поле|Bitfeld hinzufügen|Ajouter un champ de bits|Añadir campo de bits
展开位布局|Open bit layout|Открыть схему битов|Bitlayout öffnen|Ouvrir la disposition des bits|Abrir la disposición de bits
这一个字节含有位信号。|This byte contains bit fields.|В этом байте есть битовые поля.|Dieses Byte enthält Bitfelder.|Cet octet contient des champs de bits.|Este byte contiene campos de bits.
字段超出报文长度。|The field extends past the message length.|Поле выходит за пределы сообщения.|Das Feld überschreitet die Nachrichtenlänge.|Le champ dépasse la longueur du message.|El campo excede la longitud del mensaje.
此位为空白。|This bit is unused.|Этот бит не используется.|Dieses Bit ist unbelegt.|Ce bit est inutilisé.|Este bit no se utiliza.
此字节的固定值可在按字节视图中修改。|Edit this fixed value in the byte view.|Измените фиксированное значение в побайтовом режиме.|Bearbeiten Sie den Festwert in der Byteansicht.|Modifiez la valeur fixe dans la vue par octet.|Edite el valor fijo en la vista por bytes.
上一组字节|Previous bytes|Предыдущие байты|Vorherige Bytes|Octets précédents|Bytes anteriores
下一组字节|Next bytes|Следующие байты|Nächste Bytes|Octets suivants|Bytes siguientes
第 {0} 字节 · 位 {1}|Byte {0} · bit {1}|Байт {0} · бит {1}|Byte {0} · Bit {1}|Octet {0} · bit {1}|Byte {0} · bit {1}
第 {0} 字节 · 位 {1} · {2} 位|Byte {0} · bit {1} · {2} bits|Байт {0} · бит {1} · битов: {2}|Byte {0} · Bit {1} · {2} Bits|Octet {0} · bit {1} · {2} bits|Byte {0} · bit {1} · {2} bits
请填写 0–7 的起始位和 1–32 的位长度。|Enter a start bit from 0 to 7 and a width from 1 to 32.|Введите начальный бит от 0 до 7 и длину от 1 до 32.|Geben Sie ein Startbit von 0 bis 7 und eine Länge von 1 bis 32 ein.|Saisissez un bit de départ de 0 à 7 et une longueur de 1 à 32.|Indique un bit inicial de 0 a 7 y una longitud de 1 a 32.
应用通信设置|Apply communication settings|Применить настройки связи|Kommunikationseinstellungen anwenden|Appliquer les paramètres de communication|Aplicar configuración de comunicación
高级设置|Advanced settings|Расширенные настройки|Erweiterte Einstellungen|Paramètres avancés|Configuración avanzada
样本验证|Sample check|Проверка образца|Beispiel prüfen|Vérifier un échantillon|Validar muestra
读取样本|Read sample|Прочитать образец|Beispiel lesen|Lire l’échantillon|Leer muestra
十六进制报文|Hex message|Шестнадцатеричное сообщение|Hex-Nachricht|Message hexadécimal|Mensaje hexadecimal
探测器数据|Detector data|Данные извещателя|Melderdaten|Données du détecteur|Datos del detector
烟雾浓度|Smoke concentration|Концентрация дыма|Rauchkonzentration|Concentration de fumée|Concentración de humo
设备地址|Device address|Адрес устройства|Geräteadresse|Adresse de l’appareil|Dirección del dispositivo
BMS 状态|BMS status|Состояние BMS|BMS-Status|État BMS|Estado de BMS
烟雾数据|Smoke data|Данные о дыме|Rauchdaten|Données de fumée|Datos de humo
支援状态|Assistance status|Состояние поддержки|Unterstützungsstatus|État de l’assistance|Estado de asistencia
对端设备|Peer device|Удалённое устройство|Gegenstelle|Équipement distant|Dispositivo remoto
报文长度（字节）|Message length (bytes)|Длина сообщения (байты)|Nachrichtenlänge (Byte)|Longueur du message (octets)|Longitud del mensaje (bytes)
选中项设置|Selected byte settings|Настройки выбранного байта|Einstellungen des gewählten Bytes|Réglages de l’octet sélectionné|Ajustes del byte seleccionado
第 {0} 字节|Byte {0}|Байт {0}|Byte {0}|Octet {0}|Byte {0}
第 {0}–{1} 字节|Bytes {0}–{1}|Байты {0}–{1}|Bytes {0}–{1}|Octets {0}–{1}|Bytes {0}–{1}
固定值|Fixed value|Фиксированное значение|Fester Wert|Valeur fixe|Valor fijo
校验|Checksum|Контрольная сумма|Prüfsumme|Somme de contrôle|Suma de comprobación
空白|Unused|Не используется|Unbelegt|Inutilisé|Sin uso
此字节为空白。|This byte is unused.|Этот байт не используется.|Dieses Byte ist unbelegt.|Cet octet est inutilisé.|Este byte no se utiliza.
设置校验|Set checksum|Настроить контрольную сумму|Prüfsumme einstellen|Régler la somme de contrôle|Configurar suma de comprobación
查看校验|View checksum|Просмотреть контрольную сумму|Prüfsumme ansehen|Voir la somme de contrôle|Ver suma de comprobación
校验方式|Checksum method|Метод контрольной суммы|Prüfsummenverfahren|Méthode de contrôle|Método de comprobación
校验结果放在报文末尾，占用最后 1 或 2 个字节。|The checksum occupies the last one or two bytes.|Контрольная сумма занимает один или два последних байта.|Die Prüfsumme belegt die letzten ein oder zwei Bytes.|La somme de contrôle occupe le ou les deux derniers octets.|La suma ocupa el último byte o los dos últimos.
应用校验|Apply checksum|Применить контрольную сумму|Prüfsumme anwenden|Appliquer la somme de contrôle|Aplicar suma de comprobación
添加信号|Add signal|Добавить сигнал|Signal hinzufügen|Ajouter un signal|Añadir señal
用来读取温度、地址等数值|Read values such as temperature or address|Чтение значений, например температуры или адреса|Werte wie Temperatur oder Adresse lesen|Lire des valeurs comme la température ou l’adresse|Leer valores como temperatura o dirección
设为固定值|Set fixed value|Задать фиксированное значение|Festen Wert setzen|Définir une valeur fixe|Asignar valor fijo
用在帧头或固定命令|Use for frame headers or fixed commands|Для заголовков кадра или фиксированных команд|Für Frame-Kopf und feste Befehle|Pour les en-têtes de trame ou les commandes fixes|Para cabeceras de trama o comandos fijos
固定值（十六进制）|Fixed value (hex)|Фиксированное значение (hex)|Fester Wert (hex)|Valeur fixe (hex)|Valor fijo (hex)
应用固定值|Apply fixed value|Применить фиксированное значение|Festen Wert anwenden|Appliquer la valeur fixe|Aplicar valor fijo
清除固定值|Clear fixed value|Очистить фиксированное значение|Festen Wert löschen|Effacer la valeur fixe|Borrar valor fijo
信号用途|Signal purpose|Назначение сигнала|Signalfunktion|Rôle du signal|Finalidad de la señal
数值类型|Number type|Тип числа|Zahlentyp|Type de nombre|Tipo numérico
整数（1 字节）|Integer (1 byte)|Целое (1 байт)|Ganzzahl (1 Byte)|Entier (1 octet)|Entero (1 byte)
整数（2 字节）|Integer (2 bytes)|Целое (2 байта)|Ganzzahl (2 Bytes)|Entier (2 octets)|Entero (2 bytes)
可为负数（2 字节）|Signed integer (2 bytes)|Со знаком (2 байта)|Vorzeichenbehaftet (2 Bytes)|Entier signé (2 octets)|Entero con signo (2 bytes)
整数（4 字节）|Integer (4 bytes)|Целое (4 байта)|Ganzzahl (4 Bytes)|Entier (4 octets)|Entero (4 bytes)
数值换算|Value conversion|Преобразование значения|Wertumrechnung|Conversion de la valeur|Conversión del valor
例如填 0.1，原始值 250 显示为 25。|With a factor of 0.1, a raw value of 250 appears as 25.|При множителе 0.1 исходное значение 250 отображается как 25.|Mit Faktor 0.1 wird der Rohwert 250 als 25 angezeigt.|Avec un facteur de 0.1, la valeur brute 250 devient 25.|Con un factor de 0.1, el valor bruto 250 se muestra como 25.
字节顺序|Byte order|Порядок байтов|Byte-Reihenfolge|Ordre des octets|Orden de bytes
高字节在前|Most significant byte first|Старший байт первым|Höchstwertiges Byte zuerst|Octet de poids fort en premier|Byte más significativo primero
低字节在前|Least significant byte first|Младший байт первым|Niederwertigstes Byte zuerst|Octet de poids faible en premier|Byte menos significativo primero
应用信号|Apply signal|Применить сигнал|Signal anwenden|Appliquer le signal|Aplicar señal
移除信号|Remove signal|Удалить сигнал|Signal entfernen|Supprimer le signal|Quitar señal
报文属性|Message properties|Свойства сообщения|Nachrichteneigenschaften|Propriétés du message|Propiedades del mensaje
报文用途|Message purpose|Назначение сообщения|Nachrichtenzweck|Rôle du message|Finalidad del mensaje
通用报文|General message|Общее сообщение|Allgemeine Nachricht|Message générique|Mensaje general
新建报文|New message|Новое сообщение|Neue Nachricht|Nouveau message|Nuevo mensaje
添加报文|Add message|Добавить сообщение|Nachricht hinzufügen|Ajouter un message|Añadir mensaje
移除报文|Remove message|Удалить сообщение|Nachricht entfernen|Supprimer le message|Quitar mensaje
应用报文|Apply message|Применить сообщение|Nachricht anwenden|Appliquer le message|Aplicar mensaje
已添加报文|Message added|Сообщение добавлено|Nachricht hinzugefügt|Message ajouté|Mensaje añadido
报文已从草稿移除|Message removed from draft|Сообщение удалено из черновика|Nachricht aus Entwurf entfernt|Message retiré du brouillon|Mensaje quitado del borrador
报文已应用到草稿|Message applied to draft|Сообщение применено к черновику|Nachricht auf Entwurf angewendet|Message appliqué au brouillon|Mensaje aplicado al borrador
CAN 探测器|CAN detector|Извещатель CAN|CAN-Melder|Détecteur CAN|Detector CAN
RS485 探测器|RS485 detector|Извещатель RS485|RS485-Melder|Détecteur RS485|Detector RS485
CAN 帧格式|CAN frame format|Формат кадра CAN|CAN-Frameformat|Format de trame CAN|Formato de trama CAN
标准帧（11 位）|Standard (11-bit)|Стандартный (11 бит)|Standard (11 Bit)|Standard (11 bits)|Estándar (11 bits)
扩展帧（29 位）|Extended (29-bit)|Расширенный (29 бит)|Erweitert (29 Bit)|Étendu (29 bits)|Extendido (29 bits)
支持十进制或 0x 十六进制|Accepts decimal or 0x hexadecimal|Десятичный или шестнадцатеричный с 0x|Dezimal oder hexadezimal mit 0x|Décimal ou hexadécimal avec 0x|Decimal o hexadecimal con 0x
固定字节模板|Fixed byte pattern|Шаблон фиксированных байтов|Festes Bytemuster|Motif d’octets fixes|Patrón de bytes fijos
从第 0 字节起填入十六进制，用 ?? 跳过可变字节。|Enter hexadecimal from byte 0. Use ?? for variable bytes.|Укажите шестнадцатеричные байты с позиции 0. Для переменных байтов используйте ??.|Hexadezimal ab Byte 0 eingeben. ?? steht für variable Bytes.|Saisissez les octets en hexadécimal à partir de 0. Utilisez ?? pour les octets variables.|Introduzca bytes hexadecimales desde 0. Use ?? para bytes variables.
固定字节|Fixed byte|Фиксированный байт|Festes Byte|Octet fixe|Byte fijo
帧尾校验|Trailing checksum|Контрольная сумма в конце кадра|Prüfsumme am Frameende|Somme de contrôle de fin de trame|Suma de comprobación final
覆盖校验位之前的字节。|Covers the bytes before the checksum.|Охватывает байты перед контрольной суммой.|Deckt die Bytes vor der Prüfsumme ab.|Couvre les octets avant la somme de contrôle.|Abarca los bytes previos a la suma de comprobación.
此报文未定义可变字段。|This message has no variable fields.|В сообщении нет переменных полей.|Diese Nachricht hat keine variablen Felder.|Ce message ne contient aucun champ variable.|Este mensaje no tiene campos variables.
生成样本|Generate sample|Создать образец|Beispiel erzeugen|Générer un échantillon|Generar muestra
校验样本|Validate sample|Проверить образец|Beispiel prüfen|Valider l’échantillon|Validar muestra
样本已生成|Sample generated|Образец создан|Beispiel erzeugt|Échantillon généré|Muestra generada
样本校验通过|Sample validation passed|Образец прошёл проверку|Beispielprüfung bestanden|Échantillon validé|Muestra validada
样本的固定字节不匹配。|The sample’s fixed bytes do not match.|Фиксированные байты образца не совпадают.|Die festen Bytes des Beispiels stimmen nicht überein.|Les octets fixes de l’échantillon ne correspondent pas.|Los bytes fijos de la muestra no coinciden.
样本的帧尾校验失败。|The sample checksum is invalid.|Контрольная сумма образца неверна.|Die Prüfsumme des Beispiels ist ungültig.|La somme de contrôle de l’échantillon est invalide.|La suma de comprobación de la muestra es incorrecta.
CAN ID 超出所选帧格式的范围。|CAN ID is outside the range for the selected format.|ID CAN вне диапазона выбранного формата.|Die CAN-ID liegt außerhalb des gewählten Formats.|L’ID CAN dépasse la plage du format sélectionné.|El ID CAN está fuera del intervalo del formato seleccionado.
数据长度（字节）|Data length (bytes)|Длина данных (байты)|Datenlänge (Byte)|Longueur (octets)|Longitud (bytes)
移除端点|Remove endpoint|Удалить точку|Endpunkt entfernen|Supprimer le point|Eliminar extremo
应用端点|Apply endpoint|Применить точку|Endpunkt übernehmen|Appliquer le point|Aplicar extremo
字段布局|Field layout|Структура полей|Feldaufbau|Disposition des champs|Estructura de campos
添加字段|Add field|Добавить поле|Feld hinzufügen|Ajouter un champ|Añadir campo
字节布局|Byte layout|Размещение байтов|Bytebelegung|Disposition des octets|Distribución de bytes
字段标识|Field ID|ID поля|Feldkennung|ID du champ|ID de campo
数据类型|Data type|Тип данных|Datentyp|Type de données|Tipo de datos
起始字节|Start byte|Начальный байт|Startbyte|Octet initial|Byte inicial
按 0 起始计算|Zero-based|Нумерация с нуля|Nullbasiert|Indexé à partir de zéro|Desde cero
字节序|Byte order|Порядок байтов|Byte-Reihenfolge|Ordre des octets|Orden de bytes
大端|Big endian|От старшего байта|Big Endian|Gros-boutiste|Big endian
小端|Little endian|От младшего байта|Little Endian|Petit-boutiste|Little endian
比例因子|Scale factor|Масштаб|Skalierungsfaktor|Facteur d’échelle|Factor de escala
单位|Unit|Единица|Einheit|Unité|Unidad
移除字段|Remove field|Удалить поле|Feld entfernen|Supprimer le champ|Eliminar campo
应用字段|Apply field|Применить поле|Feld übernehmen|Appliquer le champ|Aplicar campo
编解码预览|Codec preview|Проверка кодека|Codec-Vorschau|Aperçu du codec|Vista previa de códec
本地样本|Local sample|Локальный образец|Lokale Probe|Échantillon local|Muestra local
编码至样本|Encode sample|Закодировать образец|Probe codieren|Encoder l’échantillon|Codificar muestra
十六进制样本|Hex sample|Образец в hex|Hex-Probe|Échantillon hexadécimal|Muestra hexadecimal
解码样本|Decode sample|Декодировать образец|Probe decodieren|Décoder l’échantillon|Decodificar muestra
通信端点|Endpoints|Конечные точки|Endpunkte|Points de communication|Extremos de comunicación
添加端点|Add endpoint|Добавить точку|Endpunkt hinzufügen|Ajouter un point|Añadir extremo
信号字段|Signal fields|Поля сигналов|Signalfelder|Champs de signaux|Campos de señales
编解码|Codec|Кодек|Codec|Codec|Códec
状态属性|State properties|Свойства состояния|Zustandseigenschaften|Propriétés de l’état|Propiedades de estado
显示名称|Display name|Отображаемое имя|Anzeigename|Nom affiché|Nombre visible
状态标识|State ID|ID состояния|Zustandskennung|ID de l’état|ID de estado
设为初始状态|Set initial state|Сделать начальным|Als Startzustand setzen|Définir comme état initial|Establecer como inicial
进入此状态时暂停|Break on entry|Останов при входе|Bei Eintritt anhalten|Pause à l’entrée|Pausar al entrar
移除状态|Remove state|Удалить состояние|Zustand entfernen|Supprimer l’état|Eliminar estado
应用状态|Apply state|Применить состояние|Zustand übernehmen|Appliquer l’état|Aplicar estado
事件转移|Event transitions|Переходы по событиям|Ereignisübergänge|Transitions événementielles|Transiciones por evento
添加转移|Add transition|Добавить переход|Übergang hinzufügen|Ajouter une transition|Añadir transición
转移属性|Transition properties|Свойства перехода|Übergangseigenschaften|Propriétés de la transition|Propiedades de transición
源状态|Source state|Исходное состояние|Quellzustand|État d’origine|Estado origen
目标状态|Target state|Целевое состояние|Zielzustand|État cible|Estado destino
触发事件|Trigger event|Событие запуска|Auslöseereignis|Événement déclencheur|Evento disparador
条件|Condition|Условие|Bedingung|Condition|Condición
记录动作|Log action|Запись действия|Protokollaktion|Action à consigner|Acción a registrar
等待时间（ms）|Wait time (ms)|Ожидание (мс)|Wartezeit (ms)|Attente (ms)|Espera (ms)
移除转移|Remove transition|Удалить переход|Übergang entfernen|Supprimer la transition|Eliminar transición
应用转移|Apply transition|Применить переход|Übergang übernehmen|Appliquer la transition|Aplicar transición
等待输入|Waiting for input|Ожидание ввода|Warten auf Eingabe|En attente d’entrée|Esperando entrada
事件仿真|Event simulation|Имитация событий|Ereignissimulation|Simulation d’événements|Simulación de eventos
下一输入事件|Next input event|Следующее событие|Nächstes Eingangsereignis|Prochain événement|Siguiente evento
输入数据质量|Input quality|Качество входа|Eingangsqualität|Qualité de l’entrée|Calidad de entrada
重新开始|Restart|Начать заново|Neu starten|Recommencer|Reiniciar
单步|Single step|Один шаг|Einzelschritt|Pas à pas|Un paso
运行至断点|Run to breakpoint|До точки останова|Bis zum Haltepunkt|Exécuter jusqu’au point d’arrêt|Ejecutar hasta la pausa
执行轨迹|Execution trace|Трасса выполнения|Ausführungsprotokoll|Trace d’exécution|Traza de ejecución
流程状态图|Workflow graph|Граф процесса|Ablaufdiagramm|Graphe de séquence|Grafo de secuencia
添加状态|Add state|Добавить состояние|Zustand hinzufügen|Ajouter un état|Añadir estado
初始状态|Initial state|Начальное состояние|Startzustand|État initial|Estado inicial
断点|Breakpoint|Точка останова|Haltepunkt|Point d’arrêt|Punto de pausa
状态图|State graph|Граф состояний|Zustandsgraph|Graphe d’états|Grafo de estados
转移表|Transitions|Переходы|Übergänge|Transitions|Transiciones
断点仿真|Simulation|Имитация|Simulation|Simulation|Simulación
虚拟时钟|Virtual clock|Виртуальные часы|Virtuelle Uhr|Horloge virtuelle|Reloj virtual
{0} 个状态|{0} states|Состояний: {0}|{0} Zustände|{0} états|{0} estados
{0} 条转移|{0} transitions|Переходов: {0}|{0} Übergänge|{0} transitions|{0} transiciones
关联 {0} 条转移|Linked transitions: {0}|Связанные переходы: {0}|Verknüpfte Übergänge: {0}|Transitions liées : {0}|Transiciones vinculadas: {0}
{0} 路径|{0} paths|Пути: {0}|{0} Pfade|{0} chemins|{0} rutas
采样周期、陈旧阈值|Sample interval, stale threshold|Период опроса, порог устаревания|Abtastintervall, Alterungsgrenze|Intervalle, seuil de péremption|Intervalo, umbral de obsolescencia
烟感报警、支援握手|Smoke alarm, assistance handshake|Дымовая тревога и согласование помощи|Rauchalarm, Unterstützungsdialog|Alarme fumée, demande d’assistance|Alarma de humo y solicitud de asistencia
维护网、业务网|Maintenance and operational networks|Служебная и рабочая сети|Wartungs- und Betriebsnetz|Réseaux de maintenance et d’exploitation|Redes de mantenimiento y operación
`];
  const languages = Object.freeze({"zh-CN":"简体中文",en:"English",ru:"Русский",de:"Deutsch",fr:"Français",es:"Español"});
  const supported = Object.keys(languages);
  additional.push(`
调试员|Debugger|Наладчик|Inbetriebnehmer|Technicien de mise au point|Técnico de depuración
初始化调试员账号|Set up the debugger account|Настройка учётной записи наладчика|Inbetriebnehmerkonto einrichten|Configurer le compte de mise au point|Configurar la cuenta de depuración
首次使用时，为本机唯一的调试员账号设置密码。|Set a password for this workstation’s single debugger account.|Задайте пароль для единственной учётной записи наладчика на этой станции.|Legen Sie das Passwort für das einzige Inbetriebnehmerkonto dieser Station fest.|Définissez le mot de passe du compte de mise au point unique de ce poste.|Establezca la contraseña de la única cuenta de depuración de esta estación.
设置密码|Set password|Задать пароль|Passwort festlegen|Définir le mot de passe|Establecer contraseña
确认密码|Confirm password|Подтвердить пароль|Passwort bestätigen|Confirmer le mot de passe|Confirmar contraseña
设置密码并登录|Set password and sign in|Задать пароль и войти|Passwort festlegen und anmelden|Définir le mot de passe et se connecter|Establecer contraseña e iniciar sesión
登录|Sign in|Войти|Anmelden|Se connecter|Iniciar sesión
电脑名称|Computer name|Имя компьютера|Computername|Nom de l’ordinateur|Nombre del equipo
未获取电脑名称|Computer name unavailable|Имя компьютера недоступно|Computername nicht verfügbar|Nom de l’ordinateur indisponible|Nombre del equipo no disponible
密码（可留空）|Password (optional)|Пароль (необязательно)|Passwort (optional)|Mot de passe (facultatif)|Contraseña (opcional)
生成许可文件|Generate license file|Создать файл лицензии|Lizenzdatei erstellen|Générer le fichier de licence|Generar archivo de licencia
生成恢复文件|Generate recovery file|Создать файл восстановления|Wiederherstellungsdatei erstellen|Générer le fichier de récupération|Generar archivo de recuperación
工作站许可已启用|Workstation license activated|Лицензия рабочей станции активирована|Arbeitsplatzlizenz aktiviert|Licence du poste activée|Licencia de la estación activada
许可与本工作站不匹配|The license does not match this workstation.|Лицензия не соответствует этой станции.|Die Lizenz passt nicht zu diesem Arbeitsplatz.|La licence ne correspond pas à ce poste.|La licencia no corresponde a esta estación.
请检查账号和角色|Check the account and role.|Проверьте учётную запись и роль.|Konto und Rolle prüfen.|Vérifiez le compte et le rôle.|Compruebe la cuenta y el rol.
此账号已存在|This account already exists.|Эта учётная запись уже существует.|Dieses Konto ist bereits vorhanden.|Ce compte existe déjà.|La cuenta ya existe.
首次使用 admin 登录时，密码留空。|Leave the password blank the first time you sign in as admin.|При первом входе под учётной записью admin оставьте пароль пустым.|Lassen Sie bei der ersten Anmeldung als admin das Passwort leer.|À la première connexion avec le compte admin, laissez le mot de passe vide.|Deje la contraseña en blanco al iniciar sesión como admin por primera vez.
账号管理|Manage accounts|Управление учётными записями|Konten verwalten|Gérer les comptes|Administrar cuentas
导入许可文件|Import license file|Импортировать лицензию|Lizenzdatei importieren|Importer la licence|Importar licencia
导出请求文件|Export request file|Экспортировать запрос|Anfrage exportieren|Exporter la demande|Exportar solicitud
导入请求文件|Import request file|Импортировать запрос|Anfrage importieren|Importer la demande|Importar solicitud
导出许可文件|Export license file|Экспортировать лицензию|Lizenzdatei exportieren|Exporter la licence|Exportar licencia
导出恢复文件|Export recovery file|Экспортировать файл восстановления|Wiederherstellungsdatei exportieren|Exporter le fichier de récupération|Exportar archivo de recuperación
签发许可文件|Issue license file|Выдача лицензии|Lizenz ausstellen|Délivrer une licence|Emitir licencia
签发恢复文件|Issue recovery file|Выдача файла восстановления|Wiederherstellungsdatei ausstellen|Délivrer un fichier de récupération|Emitir archivo de recuperación
先导入目标电脑导出的请求文件。|Import the request exported by the target computer.|Импортируйте запрос с целевого компьютера.|Importieren Sie die Anfrage vom Zielcomputer.|Importez la demande exportée par le poste cible.|Importe la solicitud exportada por el equipo de destino.
目标电脑|Target computer|Целевой компьютер|Zielcomputer|Poste cible|Equipo de destino
请求编号|Request ID|Номер запроса|Anfrage-ID|Identifiant de demande|ID de solicitud
清除许可|Clear license|Удалить лицензию|Lizenz entfernen|Effacer la licence|Eliminar licencia
确认清除|Confirm removal|Подтвердить удаление|Entfernen bestätigen|Confirmer la suppression|Confirmar eliminación
清除后，工作站将进入许可失效状态。重新启用需要申请新许可。|Clearing the license deactivates this workstation. Request a new license to reactivate it.|Удаление лицензии деактивирует станцию. Для активации запросите новую лицензию.|Das Entfernen der Lizenz deaktiviert den Arbeitsplatz. Zur Aktivierung eine neue Lizenz beantragen.|Effacer la licence désactive le poste. Demandez une nouvelle licence pour le réactiver.|Eliminar la licencia desactiva la estación. Solicite una licencia nueva para reactivarla.
许可已失效|License inactive|Лицензия недействительна|Lizenz inaktiv|Licence inactive|Licencia inactiva
按年数|By number of years|По количеству лет|Nach Anzahl der Jahre|Par nombre d’années|Por número de años
按截止日期|By expiration date|По дате окончания|Nach Ablaufdatum|Par date d’expiration|Por fecha de vencimiento
有效年数|Validity in years|Срок в годах|Gültigkeit in Jahren|Durée en années|Validez en años
截止日期（UTC）|Expiration date (UTC)|Дата окончания (UTC)|Ablaufdatum (UTC)|Date d’expiration (UTC)|Fecha de vencimiento (UTC)
请输入有效的许可年数。|Enter a valid number of years.|Введите допустимое количество лет.|Geben Sie eine gültige Anzahl von Jahren ein.|Saisissez un nombre d’années valide.|Introduzca un número de años válido.
许可有效期无效或已到期|The license expiration date is invalid or has passed.|Дата окончания лицензии недействительна или уже прошла.|Das Ablaufdatum der Lizenz ist ungültig oder liegt in der Vergangenheit.|La date d’expiration de la licence est invalide ou dépassée.|La fecha de vencimiento de la licencia no es válida o ya pasó.
导入设置|Import settings|Импортировать настройки|Einstellungen importieren|Importer les paramètres|Importar configuración
导出设置|Export settings|Экспортировать настройки|Einstellungen exportieren|Exporter les paramètres|Exportar configuración
确认导入设置|Confirm settings import|Подтвердить импорт настроек|Import der Einstellungen bestätigen|Confirmer l’importation des paramètres|Confirmar la importación de la configuración
将应用文件中的语言和主题。|The language and theme from the file will be applied.|Будут применены язык и тема из файла.|Sprache und Design aus der Datei werden übernommen.|La langue et le thème du fichier seront appliqués.|Se aplicarán el idioma y el tema del archivo.
将用文件中的 {0} 个账号替换本机的操作员和管理员账号，并退出登录。|The {0} accounts in the file will replace local operators and administrators, and you will be signed out.|{0} учётных записей из файла заменят местные записи операторов и администраторов. Сеанс завершится.|Die {0} Konten aus der Datei ersetzen die lokalen Bediener- und Administratorkonten. Sie werden abgemeldet.|Les {0} comptes du fichier remplaceront les comptes opérateurs et administrateurs locaux. Votre session sera fermée.|Las {0} cuentas del archivo sustituirán a las cuentas locales de operador y administrador, y se cerrará la sesión.
确认导入|Confirm import|Подтвердить импорт|Import bestätigen|Confirmer l’importation|Confirmar importación
请选择有效的设置文件。|Select a valid settings file.|Выберите действительный файл настроек.|Wählen Sie eine gültige Einstellungsdatei aus.|Sélectionnez un fichier de paramètres valide.|Seleccione un archivo de configuración válido.
设置已导入|Settings imported|Настройки импортированы|Einstellungen importiert|Paramètres importés|Configuración importada
无法保存通用设置。|Could not save general settings.|Не удалось сохранить общие настройки.|Allgemeine Einstellungen konnten nicht gespeichert werden.|Impossible d’enregistrer les paramètres généraux.|No se pudo guardar la configuración general.
账号已导入，但通用设置保存失败。|Accounts imported. General settings could not be saved.|Учётные записи импортированы. Общие настройки не сохранены.|Konten importiert. Allgemeine Einstellungen konnten nicht gespeichert werden.|Comptes importés. Les paramètres généraux n’ont pas pu être enregistrés.|Cuentas importadas. No se pudo guardar la configuración general.
重设密码|Reset password|Сбросить пароль|Passwort zurücksetzen|Réinitialiser le mot de passe|Restablecer contraseña
请选择对应的请求文件|Select the matching request file.|Выберите соответствующий файл запроса.|Passende Anfragedatei auswählen.|Sélectionnez le fichier de demande correspondant.|Seleccione el archivo de solicitud correspondiente.
请选择许可请求文件。|Select a license request file.|Выберите файл запроса лицензии.|Wählen Sie eine Lizenzanfrage aus.|Sélectionnez un fichier de demande de licence.|Seleccione un archivo de solicitud de licencia.
请选择账号恢复请求文件。|Select an account recovery request file.|Выберите файл запроса восстановления учётной записи.|Wählen Sie eine Anfrage zur Kontowiederherstellung aus.|Sélectionnez un fichier de demande de récupération de compte.|Seleccione un archivo de solicitud de recuperación de cuenta.
请在目标电脑重新导出新版请求文件。|Export a new request from the target computer.|Экспортируйте новый запрос с целевого компьютера.|Exportieren Sie eine neue Anfrage vom Zielcomputer.|Exportez une nouvelle demande depuis le poste cible.|Exporte una nueva solicitud desde el equipo de destino.
请求文件内容不完整或已损坏。|The request file is incomplete or damaged.|Файл запроса неполный или повреждён.|Die Anfragedatei ist unvollständig oder beschädigt.|Le fichier de demande est incomplet ou endommagé.|El archivo de solicitud está incompleto o dañado.
无法读取文件，请重新选择本地文件。|Could not read the file. Select a local file again.|Не удалось прочитать файл. Выберите локальный файл снова.|Die Datei konnte nicht gelesen werden. Wählen Sie erneut eine lokale Datei aus.|Impossible de lire le fichier. Sélectionnez de nouveau un fichier local.|No se pudo leer el archivo. Seleccione de nuevo un archivo local.
文件与本机当前请求不匹配|The file does not match this workstation’s current request.|Файл не соответствует текущему запросу этой станции.|Die Datei passt nicht zur aktuellen Anfrage dieses Arbeitsplatzes.|Le fichier ne correspond pas à la demande en cours sur ce poste.|El archivo no coincide con la solicitud actual de esta estación.
请选择由新版请求签发的对应文件|Select a file issued for a current-format request.|Выберите файл, выданный по запросу нового формата.|Eine für das aktuelle Anfrageformat ausgestellte Datei auswählen.|Sélectionnez un fichier délivré pour une demande au format actuel.|Seleccione un archivo emitido para una solicitud del formato actual.
需要调试员权限|Debugger privileges required.|Требуются права наладчика.|Inbetriebnahmerechte erforderlich.|Les droits de mise au point sont requis.|Se requieren permisos de depuración.
导出许可请求|Exported license request|Экспортирован запрос лицензии|Lizenzanfrage exportiert|Demande de licence exportée|Solicitud de licencia exportada
导出账号恢复请求|Exported account recovery request|Экспортирован запрос восстановления|Wiederherstellungsanfrage exportiert|Demande de récupération exportée|Solicitud de recuperación exportada
密码|Password|Пароль|Passwort|Mot de passe|Contraseña
修改自己的密码|Change my password|Изменить свой пароль|Eigenes Passwort ändern|Modifier mon mot de passe|Cambiar mi contraseña
当前密码|Current password|Текущий пароль|Aktuelles Passwort|Mot de passe actuel|Contraseña actual
新密码|New password|Новый пароль|Neues Passwort|Nouveau mot de passe|Nueva contraseña
确认新密码|Confirm new password|Подтвердить новый пароль|Neues Passwort bestätigen|Confirmer le nouveau mot de passe|Confirmar nueva contraseña
保存新密码|Save new password|Сохранить новый пароль|Neues Passwort speichern|Enregistrer le nouveau mot de passe|Guardar nueva contraseña
重设密码（留空保留原密码）|Reset password (leave blank to keep it)|Новый пароль (оставьте пустым, чтобы сохранить старый)|Passwort zurücksetzen (leer lassen zum Beibehalten)|Réinitialiser le mot de passe (laisser vide pour le conserver)|Restablecer contraseña (dejar vacío para conservarla)
可管理操作员和管理员账号。调试员在登录页维护自己的密码。|Manage operator and administrator accounts. The debugger changes their own password on the sign-in page.|Здесь можно управлять операторами и администраторами. Наладчик меняет свой пароль на странице входа.|Hier verwalten Sie Bediener und Administratoren. Der Inbetriebnehmer ändert sein Passwort auf der Anmeldeseite.|Gérez les comptes opérateur et administrateur. Le technicien modifie son mot de passe sur la page de connexion.|Gestione las cuentas de operadores y administradores. El técnico cambia su contraseña en la página de acceso.
删除账号|Delete account|Удалить учётную запись|Konto löschen|Supprimer le compte|Eliminar cuenta
确认删除|Confirm deletion|Подтвердить удаление|Löschen bestätigen|Confirmer la suppression|Confirmar eliminación
待设置密码|Password required|Требуется пароль|Passwort erforderlich|Mot de passe requis|Contraseña pendiente
请输入密码|Enter a password|Введите пароль|Passwort eingeben|Saisissez un mot de passe|Introduzca una contraseña
账号或密码错误|Incorrect account or password|Неверная учётная запись или пароль|Konto oder Passwort falsch|Compte ou mot de passe incorrect|Cuenta o contraseña incorrecta
两次输入的密码不一致|Passwords do not match|Пароли не совпадают|Passwörter stimmen nicht überein|Les mots de passe ne correspondent pas|Las contraseñas no coinciden
密码已更新|Password updated|Пароль обновлён|Passwort aktualisiert|Mot de passe mis à jour|Contraseña actualizada
当前密码错误|Incorrect current password|Неверный текущий пароль|Aktuelles Passwort falsch|Mot de passe actuel incorrect|Contraseña actual incorrecta
运行诊断需要调试员账号。|Running diagnostics requires the debugger account.|Для диагностики нужна учётная запись наладчика.|Für die Diagnose ist das Inbetriebnehmerkonto erforderlich.|Les diagnostics nécessitent le compte de mise au point.|Se necesita la cuenta de depuración para ejecutar diagnósticos.
备份操作员和管理员的账号、密码校验信息及手册语言。调试员账号独立保存。|Back up operator and administrator accounts, password verifiers and the manual language. The debugger account is stored separately.|Копируются учётные записи операторов и администраторов, данные проверки паролей и язык справки. Запись наладчика хранится отдельно.|Bediener- und Administratorkonten, Passwortprüfwerte und Handbuchsprache sichern. Das Inbetriebnehmerkonto wird separat verwaltet.|Sauvegardez les comptes opérateur et administrateur, les vérificateurs de mot de passe et la langue du manuel. Le compte de mise au point reste séparé.|Guarde las cuentas de operador y administrador, los verificadores de contraseña y el idioma del manual. La cuenta de depuración se conserva por separado.
将恢复 {0} 个普通账号，并结束当前会话。|Restore {0} managed accounts and end the current session.|Восстановить {0} учётных записей и завершить сеанс.|{0} verwaltete Konten wiederherstellen und die aktuelle Sitzung beenden.|Restaurer {0} comptes gérés et fermer la session en cours.|Restaurar {0} cuentas administradas y cerrar la sesión actual.
请先登录|Sign in first|Сначала войдите|Bitte zuerst anmelden|Connectez-vous d’abord|Inicie sesión primero
许可有效时，由管理员或调试员管理许可文件。|An administrator or debugger manages active licenses.|Действующими лицензиями управляет администратор или наладчик.|Aktive Lizenzen werden vom Administrator oder Inbetriebnehmer verwaltet.|Les licences actives sont gérées par un administrateur ou un technicien de mise au point.|Las licencias activas se gestionan desde una cuenta de administración o depuración.
模拟工况|Simulate conditions|Моделировать условия|Zustand simulieren|Simuler les conditions|Simular condiciones
模拟设备工况|Simulate device conditions|Моделирование состояния устройства|Gerätezustand simulieren|Simuler l’état de l’appareil|Simular el estado del dispositivo
工况|Condition|Состояние|Zustand|État|Estado
正常在线|Online and healthy|В сети, исправно|Online und betriebsbereit|En ligne et opérationnel|En línea y operativo
维护网络断开|Maintenance link disconnected|Сеть обслуживания отключена|Wartungsnetz getrennt|Réseau de maintenance déconnecté|Red de mantenimiento desconectada
模拟解除火警|Simulate clearing the fire alarm|Смоделировать снятие пожарной тревоги|Brandalarm simuliert aufheben|Simuler la levée de l’alarme incendie|Simular el fin de la alarma de incendio
自动火警成立|Automatic fire alarm active|Активна автоматическая пожарная тревога|Automatischer Brandalarm aktiv|Alarme incendie automatique active|Alarma automática de incendio activa
应用工况|Apply condition|Применить состояние|Zustand übernehmen|Appliquer l’état|Aplicar estado
模拟设备工况已更新|Simulated device condition updated|Состояние модели обновлено|Simulierter Gerätezustand aktualisiert|État simulé actualisé|Estado simulado actualizado
切换 {0} 的模拟输入，检查总览、告警与操作联锁。|Change the simulated inputs for {0} to review the overview, alarms and interlocks.|Измените входы модели {0} для проверки обзора, тревог и блокировок.|Simulierte Eingänge für {0} ändern und Übersicht, Alarme und Verriegelungen prüfen.|Modifiez les entrées simulées de {0} pour vérifier la vue générale, les alarmes et les verrouillages.|Cambie las entradas simuladas de {0} para revisar la vista general, las alarmas y los enclavamientos.
无未保存修改|No unsaved changes|Нет несохранённых изменений|Keine ungespeicherten Änderungen|Aucune modification en attente|Sin cambios pendientes
待复核|Awaiting verification|Ожидает проверки|Prüfung ausstehend|À vérifier|Pendiente de verificación
设备层覆盖|Device override|Настройка устройства|Geräteanpassung|Surcharge par appareil|Ajuste por dispositivo
站点层覆盖|Site override|Настройка площадки|Standortanpassung|Surcharge par site|Ajuste por instalación
业务通道|Operational channel|Рабочий канал|Betriebskanal|Canal d’exploitation|Canal operativo
CAN 标识（十进制）|CAN ID (decimal)|ID CAN (десятичный)|CAN-ID (dezimal)|ID CAN (décimal)|ID CAN (decimal)
1–8 字节|1–8 bytes|1–8 байт|1–8 Byte|1 à 8 octets|1–8 bytes
引用会随标识同步更新|References follow changes to the ID.|Ссылки обновляются при смене ID.|Verweise werden bei einer ID-Änderung aktualisiert.|Les références suivent les changements d’identifiant.|Las referencias se actualizan al cambiar el ID.
设备标识与版本|Device identity and version|Идентификатор и версия устройства|Gerätekennung und Version|Identité et version de l’appareil|Identidad y versión del dispositivo
设备健康检查|Device health check|Проверка устройства|Gerätezustand prüfen|Vérification de l’appareil|Verificación del dispositivo
最近运行记录|Recent runtime records|Последние записи работы|Letzte Betriebsprotokolle|Derniers journaux d’exécution|Registros de ejecución recientes
当前角色可以查看账号与权限。使用管理员演示账号可编辑。|This role can view accounts and permissions. Select the demo administrator to edit them.|Можно просматривать учётные записи и права. Для изменения выберите администратора демоверсии.|Diese Rolle kann Konten und Rechte einsehen. Zum Bearbeiten das Demo-Administratorkonto wählen.|Ce rôle permet de consulter les comptes et les droits. Sélectionnez le compte administrateur de démonstration pour les modifier.|Este rol permite ver cuentas y permisos. Elija el administrador de demostración para editarlos.
草稿|Draft|Черновик|Entwurf|Brouillon|Borrador
模拟试启动失败|Simulate trial boot failure|Имитировать сбой пробного запуска|Teststartfehler simulieren|Simuler un échec du démarrage d’essai|Simular fallo del arranque de prueba
已回滚|Rolled back|Выполнен откат|Zurückgesetzt|Version restaurée|Versión revertida
进行中的升级|Upgrades in progress|Текущие обновления|Laufende Updates|Mises à jour en cours|Actualizaciones en curso
授权到期前的升级事务|Upgrade transactions submitted before expiry|Обновления, начатые до окончания лицензии|Vor Lizenzablauf gestartete Updates|Mises à jour engagées avant expiration|Actualizaciones iniciadas antes del vencimiento
`);
  additional.push(`
调试工具|Debug tools|Инструменты отладки|Debug-Werkzeuge|Outils de débogage|Herramientas de depuración
连接设置|Connection settings|Параметры подключения|Verbindungseinstellungen|Paramètres de connexion|Ajustes de conexión
最大化工作区|Maximize workspace|Развернуть рабочую область|Arbeitsbereich maximieren|Agrandir l’espace de travail|Maximizar el espacio de trabajo
还原工作区|Restore workspace|Восстановить рабочую область|Arbeitsbereich wiederherstellen|Restaurer l’espace de travail|Restaurar el espacio de trabajo
隐藏命令面板|Hide commands|Скрыть команды|Befehle ausblenden|Masquer les commandes|Ocultar comandos
显示命令面板|Show commands|Показать команды|Befehle anzeigen|Afficher les commandes|Mostrar comandos
恢复默认布局|Reset layout|Сбросить расположение|Layout zurücksetzen|Réinitialiser la disposition|Restablecer la disposición
调整输出区高度|Resize output height|Изменить высоту вывода|Ausgabehöhe ändern|Ajuster la hauteur de sortie|Ajustar la altura de salida
调整命令面板宽度|Resize command panel|Изменить ширину панели команд|Befehlsbereich in der Breite ändern|Ajuster la largeur du volet des commandes|Ajustar el ancho del panel de comandos
当前设备离线，请切换在线设备进行诊断演示。|The device is offline. Select an online device to simulate diagnostics.|Устройство не в сети. Выберите доступное устройство для имитации диагностики.|Das Gerät ist offline. Wählen Sie ein Online-Gerät für die Diagnosesimulation.|L’appareil est hors ligne. Sélectionnez un appareil en ligne pour simuler les diagnostics.|El dispositivo está sin conexión. Seleccione uno en línea para simular el diagnóstico.
断开模拟调试会话|Simulated debug session disconnected|Сеанс имитации отладки закрыт|Simulierte Debug-Sitzung getrennt|Session de débogage simulée déconnectée|Sesión de depuración simulada desconectada
建立模拟调试会话|Simulated debug session connected|Сеанс имитации отладки открыт|Simulierte Debug-Sitzung verbunden|Session de débogage simulée connectée|Sesión de depuración simulada conectada
授权本次模拟发送|Authorize simulated transmission|Разрешить имитацию передачи|Simuliertes Senden freigeben|Autoriser la transmission simulée|Autorizar la transmisión simulada
调试探针|Debug probe|Отладочный пробник|Debug-Sonde|Sonde de débogage|Sonda de depuración
目标芯片|Target chip|Целевая микросхема|Zielchip|Puce cible|Chip de destino
SWD 时钟|SWD clock|Частота SWD|SWD-Takt|Horloge SWD|Reloj SWD
连接方式|Connection method|Способ подключения|Verbindungsart|Mode de connexion|Modo de conexión
连接运行中目标|Attach to running target|Подключиться к работающей цели|Laufendes Ziel verbinden|Attacher à la cible en cours d’exécution|Conectar al destino en ejecución
复位后暂停|Halt after reset|Остановить после сброса|Nach Reset anhalten|Arrêter après réinitialisation|Pausar tras reiniciar
请检查 SWD 连接参数。|Check the SWD connection settings.|Проверьте параметры подключения SWD.|Prüfen Sie die SWD-Verbindungseinstellungen.|Vérifiez les paramètres de connexion SWD.|Revise los parámetros de conexión SWD.
当前目标不可执行核心控制。|Core controls are unavailable for this target.|Управление ядром недоступно для этой цели.|Kernsteuerung für dieses Ziel nicht verfügbar.|Le contrôle du cœur est indisponible pour cette cible.|El control del núcleo no está disponible para este destino.
核心控制|Core control|Управление ядром|Kernsteuerung|Contrôle du cœur|Control del núcleo
模拟复位|Simulate reset|Имитировать сброс|Reset simulieren|Simuler la réinitialisation|Simular reinicio
寄存器|Registers|Регистры|Register|Registres|Registros
读取寄存器|Read registers|Читать регистры|Register lesen|Lire les registres|Leer registros
连接调试探针后查看寄存器。|Connect a debug probe to view registers.|Подключите отладочный пробник для просмотра регистров.|Verbinden Sie eine Debug-Sonde, um Register anzuzeigen.|Connectez une sonde de débogage pour afficher les registres.|Conecte una sonda de depuración para ver los registros.
读取长度须为 1–256 字节。|Read length must be 1–256 bytes.|Длина чтения должна составлять 1–256 байт.|Die Leselänge muss 1–256 Byte betragen.|La longueur à lire doit être comprise entre 1 et 256 octets.|La longitud de lectura debe ser de 1 a 256 bytes.
地址或读取范围超出所选板型的内存区域。|The address or read range is outside the selected board’s memory.|Адрес или диапазон чтения выходит за пределы памяти платы.|Adresse oder Lesebereich liegt außerhalb des Speichers der Platine.|L’adresse ou la plage de lecture est hors de la mémoire de la carte sélectionnée.|La dirección o el intervalo de lectura está fuera de la memoria de la placa seleccionada.
已读取模拟内存|Simulated memory read|Имитация чтения памяти завершена|Simulierter Speicher gelesen|Mémoire simulée lue|Memoria simulada leída
已读取模拟寄存器|Simulated registers read|Имитация чтения регистров завершена|Simulierte Register gelesen|Registres simulés lus|Registros simulados leídos
内存查看|Memory viewer|Просмотр памяти|Speicheransicht|Visionneuse de mémoire|Visor de memoria
内存区域|Memory region|Область памяти|Speicherbereich|Zone mémoire|Región de memoria
内部 Flash|Internal flash|Внутренняя флеш-память|Interner Flash|Flash interne|Flash interna
起始地址|Start address|Начальный адрес|Startadresse|Adresse de début|Dirección inicial
字节数|Byte count|Количество байт|Byteanzahl|Nombre d’octets|Número de bytes
读取内存|Read memory|Читать память|Speicher lesen|Lire la mémoire|Leer memoria
导出 BIN|Export BIN|Экспорт BIN|BIN exportieren|Exporter en BIN|Exportar BIN
选择内存区域或输入地址以查看读回数据。|Select a memory region or enter an address to read.|Выберите область памяти или введите адрес для чтения.|Wählen Sie einen Speicherbereich oder geben Sie eine Leseadresse ein.|Sélectionnez une zone mémoire ou saisissez une adresse à lire.|Seleccione una región de memoria o especifique una dirección de lectura.
连接调试探针后显示操作记录。|Connect a debug probe to show action history.|Подключите отладочный пробник для просмотра истории действий.|Verbinden Sie eine Debug-Sonde, um den Aktionsverlauf anzuzeigen.|Connectez une sonde de débogage pour afficher l’historique.|Conecte una sonda de depuración para ver el historial.
打开固件升级|Open firmware update|Открыть обновление прошивки|Firmwareaktualisierung öffnen|Ouvrir la mise à jour du micrologiciel|Abrir actualización de firmware
地址|Address|Адрес|Adresse|Adresse|Dirección
十六进制|Hex|Шестнадцатеричный|Hexadezimal|Hexadécimal|Hexadecimal
标准帧|Standard frame|Стандартный кадр|Standard-Frame|Trame standard|Trama estándar
扩展帧|Extended frame|Расширенный кадр|Erweiterter Frame|Trame étendue|Trama extendida
项目未启用此 CAN 接口。|This CAN interface is disabled in the project.|Интерфейс CAN отключён в проекте.|Diese CAN-Schnittstelle ist im Projekt deaktiviert.|Cette interface CAN est désactivée dans le projet.|Esta interfaz CAN está desactivada en el proyecto.
Windows 直连|Windows direct|прямое подключение к Windows|Windows-Direktverbindung|connexion Windows directe|conexión directa a Windows
Windows 代理|Windows proxy|прокси Windows|Windows-Proxy|proxy Windows|proxy de Windows
CAN 标识超出所选帧格式的范围。|The CAN ID is out of range for the selected frame format.|Идентификатор CAN выходит за допустимый диапазон для формата кадра.|Die CAN-ID liegt außerhalb des Bereichs für das ausgewählte Frameformat.|L’identifiant CAN est hors de la plage du format de trame sélectionné.|El ID de CAN está fuera del intervalo del formato de trama seleccionado.
请输入最多 8 个十六进制字节。|Enter up to 8 hexadecimal bytes.|Введите до 8 шестнадцатеричных байт.|Geben Sie bis zu 8 Hexadezimalbytes ein.|Saisissez jusqu’à 8 octets hexadécimaux.|Introduzca hasta 8 bytes hexadecimales.
没有匹配的报文|No matching frames|Нет подходящих кадров|Keine passenden Frames|Aucune trame correspondante|No hay tramas coincidentes
等待采集报文|Waiting for captured frames|Ожидание кадров|Warte auf erfasste Frames|En attente de trames capturées|En espera de tramas capturadas
暂停采集|Pause capture|Приостановить захват|Aufzeichnung pausieren|Suspendre la capture|Pausar captura
开始采集|Start capture|Начать захват|Aufzeichnung starten|Démarrer la capture|Iniciar captura
导出 CSV|Export CSV|Экспорт CSV|CSV exportieren|Exporter en CSV|Exportar CSV
清空报文|Clear frames|Очистить кадры|Frames löschen|Effacer les trames|Borrar tramas
按 ID 或数据筛选|Filter by ID or data|Фильтр по ID или данным|Nach ID oder Daten filtern|Filtrer par ID ou par données|Filtrar por ID o datos
收发方向|Frame direction|Направление кадра|Übertragungsrichtung|Sens de transmission|Dirección de transmisión
全部方向|All directions|Все направления|Alle Richtungen|Tous les sens|Todas las direcciones
模拟发送|Simulate send|Имитировать передачу|Senden simulieren|Simuler l’envoi|Simular envío
重复 5 帧|Repeat for 5 frames|Повторить 5 кадров|5 Frames wiederholen|Répéter sur 5 trames|Repetir 5 tramas
回放最近发送|Replay recent transmissions|Воспроизвести последние передачи|Letzte Sendungen wiederholen|Rejouer les dernières transmissions|Reproducir envíos recientes
CAN 模拟发送|Simulated CAN transmission|Имитация передачи CAN|Simulierte CAN-Übertragung|Transmission CAN simulée|Transmisión CAN simulada
CAN 适配器|CAN adapter|Адаптер CAN|CAN-Adapter|Adaptateur CAN|Adaptador CAN
总线速率|Bus bit rate|Скорость шины|Busbitrate|Débit du bus|Velocidad del bus
格式|Format|Формат|Format|Format|Formato
数据（HEX）|Data (hex)|Данные (HEX)|Daten (Hex)|Données (hex.)|Datos (hex.)
匹配报文|Matching message|Соответствующее сообщение|Passende Nachricht|Message correspondant|Mensaje coincidente
报文采集|Frame capture|Захват кадров|Frame-Aufzeichnung|Capture de trames|Captura de tramas
模拟报文发送|Simulated frame transmission|Имитация передачи кадров|Simulierte Frame-Übertragung|Transmission de trames simulée|Transmisión simulada de tramas
帧格式|Frame format|Формат кадра|Frameformat|Format de trame|Formato de trama
Shell 控制台|Shell console|Консоль Shell|Shell-Konsole|Console Shell|Consola Shell
Shell 输出|Shell output|Вывод Shell|Shell-Ausgabe|Sortie Shell|Salida de Shell
串口收发|Serial I/O|Обмен через порт|Serielle Ein- und Ausgabe|E/S série|E/S serie
文本|Text|Текст|Text|Texte|Texto
调试串口|Debug UART|Отладочный UART|Debug-UART|UART de débogage|UART de depuración
串口输出|Serial output|Вывод порта|Serielle Ausgabe|Sortie série|Salida serie
串口设备|Serial device|Последовательное устройство|Serielles Gerät|Périphérique série|Dispositivo serie
主机地址|Host address|Адрес узла|Hostadresse|Adresse de l’hôte|Dirección del host
TCP 端口|TCP port|Порт TCP|TCP-Port|Port TCP|Puerto TCP
RTT 通道|RTT channel|Канал RTT|RTT-Kanal|Canal RTT|Canal RTT
探针序列号|Probe serial number|Серийный номер пробника|Seriennummer der Debug-Sonde|Numéro de série de la sonde|Número de serie de la sonda
自动选择|Automatic selection|Автовыбор|Automatische Auswahl|Sélection automatique|Selección automática
查找输出|Find in output|Поиск в выводе|Ausgabe durchsuchen|Rechercher dans la sortie|Buscar en la salida
未找到匹配输出。|No matching output.|Совпадений в выводе нет.|Keine passende Ausgabe.|Aucune sortie correspondante.|No hay resultados en la salida.
命令历史|Command history|История команд|Befehlsverlauf|Historique des commandes|Historial de comandos
自动补全|Autocomplete|Автодополнение|Autovervollständigung|Saisie automatique|Autocompletar
导出日志|Export log|Экспорт журнала|Protokoll exportieren|Exporter le journal|Exportar registro
数据位|Data bits|Биты данных|Datenbits|Bits de données|Bits de datos
校验位|Parity|Чётность|Parität|Parité|Paridad
接收格式|Receive format|Формат приёма|Empfangsformat|Format de réception|Formato de recepción
发送格式|Send format|Формат передачи|Sendeformat|Format d’envoi|Formato de envío
行尾|Line ending|Окончание строки|Zeilenende|Fin de ligne|Fin de línea
回环数据|Loopback data|Данные петли|Loopback-Daten|Données de bouclage|Datos de bucle
输入文本|Enter text|Введите текст|Text eingeben|Saisir du texte|Introducir texto
发送回环|Send loopback|Передать в петлю|Loopback senden|Envoyer en bouclage|Enviar en bucle
本地回环将发送的数据原样记录为接收。|Local loopback records sent data as received unchanged.|Локальная петля записывает отправленные данные как принятые без изменений.|Lokales Loopback zeichnet gesendete Daten unverändert als empfangen auf.|Le bouclage local enregistre les données envoyées comme reçues sans modification.|El bucle local registra los datos enviados como recibidos sin cambios.
显示命令列表|List commands|Список команд|Befehle auflisten|Lister les commandes|Listar comandos
读取控制器信息|Read controller information|Сведения о контроллере|Controllerinformationen lesen|Lire les informations du contrôleur|Leer la información del controlador
读取运行健康状态|Read health status|Проверить состояние работы|Betriebszustand lesen|Lire l’état de fonctionnement|Consultar el estado de funcionamiento
读取当前会话状态|Read session status|Состояние сеанса|Sitzungsstatus lesen|Lire l’état de la session|Consultar el estado de la sesión
查看最近的模拟日志|View recent simulated logs|Просмотреть последние журналы симуляции|Letzte simulierte Protokolle ansehen|Voir les derniers journaux simulés|Ver los últimos registros simulados
当前没有记录。|No records yet.|Записей пока нет.|Keine Einträge vorhanden.|Aucun enregistrement pour le moment.|Todavía no hay registros.
连接模拟会话后查看输出。|Connect a simulated session to see output.|Подключите сеанс симуляции для просмотра вывода.|Eine simulierte Sitzung herstellen, um die Ausgabe zu sehen.|Connectez une session simulée pour voir la sortie.|Conecte una sesión simulada para ver la salida.
已连接本地模拟会话。|Local simulated session connected.|Локальный сеанс симуляции подключён.|Lokale simulierte Sitzung verbunden.|Session simulée locale connectée.|Sesión simulada local conectada.
调试串口已在当前控制器停用。|Debug UART is disabled on this controller.|Отладочный UART отключён на этом контроллере.|Der Debug-UART dieses Controllers ist deaktiviert.|L’UART de débogage est désactivé sur ce contrôleur.|El UART de depuración está desactivado en este controlador.
此接口已在当前控制器停用。|This interface is disabled on this controller.|Интерфейс отключён на этом контроллере.|Diese Schnittstelle ist auf diesem Controller deaktiviert.|Cette interface est désactivée sur ce contrôleur.|Esta interfaz está desactivada en este controlador.
请输入有效的主机地址和 TCP 端口。|Enter a valid host address and TCP port.|Введите допустимый адрес и порт TCP.|Gültige Hostadresse und gültigen TCP-Port eingeben.|Saisissez une adresse d’hôte et un port TCP valides.|Introduzca una dirección de host y un puerto TCP válidos.
请检查探针序列号和 RTT 通道（0–15）。|Check the probe serial number and RTT channel (0–15).|Проверьте серийный номер пробника и канал RTT (0–15).|Seriennummer und RTT-Kanal (0–15) prüfen.|Vérifiez le numéro de série de la sonde et le canal RTT (0–15).|Compruebe el número de serie de la sonda y el canal RTT (0–15).
请输入有效的 COM 端口，例如 COM3。|Enter a valid COM port, such as COM3.|Введите допустимый порт COM, например COM3.|Gültigen COM-Port eingeben, z. B. COM3.|Saisissez un port COM valide, par exemple COM3.|Introduzca un puerto COM válido, como COM3.
此命令不在只读诊断列表中。请输入 help。|Command unavailable in read-only diagnostics. Enter help.|Команда недоступна в режиме чтения. Введите help.|Befehl für die schreibgeschützte Diagnose nicht verfügbar. Geben Sie help ein.|Commande indisponible en diagnostic en lecture seule. Saisissez help.|Comando no disponible en diagnóstico de solo lectura. Escriba help.
请输入 1–256 字节。HEX 格式使用成对的十六进制数字。|Enter 1–256 bytes. Use pairs of hexadecimal digits for HEX.|Введите 1–256 байт. Для HEX используйте пары шестнадцатеричных цифр.|1–256 Bytes eingeben. HEX benötigt Paare aus Hexadezimalziffern.|Saisissez de 1 à 256 octets. En HEX, utilisez des paires de chiffres hexadécimaux.|Introduzca entre 1 y 256 bytes. En HEX, utilice pares de dígitos hexadecimales.
控制台帧（Base64）|Console framing (Base64)|Консольные кадры (Base64)|Konsolenframes (Base64)|Trames console (Base64)|Tramas de consola (Base64)
原始二进制|Raw binary|Бинарный поток|Binärer Rohdatenstrom|Binaire brut|Binario sin formato
Echo 回显|Echo|Эхо-запрос|Echo|Écho|Eco
OS／应用信息|OS and application info|Сведения об ОС и приложении|Betriebssystem und Anwendung|Informations système et application|Información del sistema y la aplicación
引导加载程序|Bootloader|Загрузчик|Bootloader|Chargeur d’amorçage|Cargador de arranque
固件槽位|Firmware slots|Слоты прошивки|Firmware-Slots|Emplacements du micrologiciel|Ranuras de firmware
统计组列表|Statistics groups|Группы статистики|Statistikgruppen|Groupes de statistiques|Grupos de estadísticas
读取统计组|Read statistics group|Читать группу статистики|Statistikgruppe lesen|Lire le groupe de statistiques|Leer grupo de estadísticas
超时范围为 100–30000 ms。|Timeout must be 100–30000 ms.|Тайм-аут должен быть в диапазоне 100–30000 мс.|Das Zeitlimit muss zwischen 100 und 30000 ms liegen.|Le délai doit être compris entre 100 et 30000 ms.|El tiempo de espera debe ser de 100 a 30000 ms.
请输入有效的主机名或 IP 地址。|Enter a valid hostname or IP address.|Введите допустимое имя хоста или IP-адрес.|Geben Sie einen gültigen Hostnamen oder eine gültige IP-Adresse ein.|Saisissez un nom d’hôte ou une adresse IP valide.|Introduzca un nombre de host o una dirección IP válida.
端口范围为 1–65535。|Port must be 1–65535.|Номер порта должен быть от 1 до 65535.|Die Portnummer muss zwischen 1 und 65535 liegen.|Le port doit être compris entre 1 et 65535.|El puerto debe estar entre 1 y 65535.
请输入有效的串口名称。|Enter a valid serial port name.|Введите допустимое имя последовательного порта.|Geben Sie einen gültigen Namen für die serielle Schnittstelle ein.|Saisissez un nom de port série valide.|Introduzca un nombre de puerto serie válido.
超时（ms）|Timeout (ms)|Тайм-аут (мс)|Zeitlimit (ms)|Délai (ms)|Tiempo de espera (ms)
主机名或 IP|Hostname or IP|Имя хоста или IP|Hostname oder IP|Nom d’hôte ou IP|Nombre de host o IP
UDP 端口|UDP port|Порт UDP|UDP-Port|Port UDP|Puerto UDP
串口名称|Serial port name|Имя последовательного порта|Name der seriellen Schnittstelle|Nom du port série|Nombre del puerto serie
SMP 封装|SMP framing|Формат кадров SMP|SMP-Framing|Encapsulation SMP|Encapsulado SMP
Echo 内容最多 256 字节。|Echo content is limited to 256 bytes.|Данные эхо-запроса ограничены 256 байтами.|Echo-Daten dürfen höchstens 256 Byte lang sein.|Le contenu de l’écho est limité à 256 octets.|El contenido del eco admite hasta 256 bytes.
MCUmgr 命令|MCUmgr commands|Команды MCUmgr|MCUmgr-Befehle|Commandes MCUmgr|Comandos de MCUmgr
发送回显|Send echo|Отправить эхо-запрос|Echo senden|Envoyer un écho|Enviar eco
读取|Read|Читать|Lesen|Lire|Leer
待启动|Pending boot|Ожидает запуска|Start ausstehend|Démarrage en attente|Arranque pendiente
已响应|Responded|Получен ответ|Antwort erhalten|Réponse reçue|Respuesta recibida
超时|Timed out|Время ожидания истекло|Zeitüberschreitung|Délai dépassé|Tiempo de espera agotado
回显内容|Echo content|Данные эхо-запроса|Echo-Inhalt|Contenu de l’écho|Contenido del eco
统计组|Statistics group|Группа статистики|Statistikgruppe|Groupe de statistiques|Grupo de estadísticas
槽位|Slot|Слот|Slot|Emplacement|Ranura
镜像状态|Image status|Состояние образа|Image-Status|État de l’image|Estado de la imagen
请求|Request|Запрос|Anfrage|Requête|Solicitud
响应|Response|Ответ|Antwort|Réponse|Respuesta
未收到响应|No response received|Ответ не получен|Keine Antwort erhalten|Aucune réponse reçue|No se recibió respuesta
SMP 记录|SMP history|История SMP|SMP-Verlauf|Historique SMP|Historial de SMP
导出记录|Export history|Экспорт истории|Verlauf exportieren|Exporter l’historique|Exportar historial
清空记录|Clear history|Очистить историю|Verlauf löschen|Effacer l’historique|Borrar historial
序号|Sequence|Номер пакета|Sequenznummer|Numéro de séquence|Secuencia
耗时|Elapsed time|Затраченное время|Verstrichene Zeit|Temps écoulé|Tiempo transcurrido
结果|Result|Результат|Ergebnis|Résultat|Resultado
暂无 SMP 记录|No SMP records yet|Записей SMP пока нет|Noch keine SMP-Einträge|Aucun enregistrement SMP|Todavía no hay registros de SMP
`);
  const rules = [];
  const quote = s => s.replace(/[.*+?^$()|[\]\\]/g,"\\$&");
  for (const group of [vocabulary, operations, ...additional]) {
    for (const line of group.trim().split(/\r?\n/)) {
      const [source,...targets] = line.split("|");
      if (targets.length !== supported.length - 1) throw new Error("Incomplete translation: "+source);
      if (source.includes("{")) {
        const tokens = source.split(/(\{\d+\})/);
        rules.push({pattern:new RegExp("^"+tokens.map(t=>/^\{\d+\}$/.test(t)?"(.+?)":quote(t)).join("")+"$"),targets,weight:source.replace(/\{\d+\}/g,"").length});
      } else dictionary.set(source,targets);
    }
  }
  rules.sort((a,b)=>b.weight-a.weight);
  function translated(source, index, depth) {
    const value = source.trim();
    if (depth > 3 || !/[\u3400-\u9fff]/.test(value)) return source;
    const item = dictionary.get(value);
    let replacement = item?.[index];
    if (!replacement) {
      for (const rule of rules) {
        const m = rule.pattern.exec(value);
        if (m) {
          replacement = rule.targets[index].replace(/\{(\d+)\}/g,(_,i)=>translated(m[Number(i)+1] || "",index,depth+1).trim());
          break;
        }
      }
    }
    if (!replacement) {
      const pieces = value.split(/(\s+·\s+|\s+\/\s+)/);
      if (pieces.length > 1) replacement = pieces.map((p,i)=>i%2?p:translated(p,index,depth+1)).join("");
    }
    return replacement && replacement!==value ? source.slice(0,source.indexOf(value))+replacement+source.slice(source.indexOf(value)+value.length) : source;
  }
  function translate(zh, lang) {
    if (typeof zh !== "string") return zh;
    const index = supported.indexOf(lang) - 1;
    return index < 0 ? zh : translated(zh,index,0);
  }

  const textCache = new WeakMap(), attrCache = new WeakMap();
  const excluded = "script,style,noscript,pre,code,kbd,samp,textarea,[contenteditable=true],[translate=no],[data-no-i18n],.sv-console,.sv-topic,.sv-article h3,.sv-article p,.st-node-id";
  const attributes = ["placeholder","aria-label","aria-description","title","alt"];
  function localizeNode(node, lang) {
    if (node.nodeType === 3) {
      if (!node.parentElement || node.parentElement.closest(excluded)) return;
      const value = node.nodeValue;
      const old = textCache.get(node);
      if (old?.output===value && old.lang===lang) return;
      const source = old?.output===value ? old.source : value;
      if (!/[\u3400-\u9fff]/.test(source)) return;
      const output=translate(source,lang);
      if (value!==output) node.nodeValue=output;
      textCache.set(node,{source,output,lang});
      return;
    }
    if (node.nodeType!==1) return;
    for (const attr of attributes) {
      const value=node.getAttribute(attr);
      if (!value) continue;
      let map=attrCache.get(node), old=map?.get(attr);
      if (old?.output===value && old.lang===lang) continue;
      const source=old?.output===value?old.source:value;
      if (!/[\u3400-\u9fff]/.test(source)) continue;
      const output=translate(source,lang);
      if (value!==output) node.setAttribute(attr,output);
      if (!map) {map=new Map(); attrCache.set(node,map);}
      map.set(attr,{source,output,lang});
    }
  }
  function apply(root,lang) {
    if (!root || !Object.hasOwn(languages,lang)) return;
    const doc=root.ownerDocument || root;
    if (root===doc || root===doc.body || root===doc.documentElement) doc.documentElement.lang=lang;
    if (root.nodeType===1 && root.closest("[translate=no],[data-no-i18n]")) return;
    localizeNode(root,lang);
    const it=doc.createTreeWalker(root,5,{acceptNode(node) {
      if (node.nodeType===1 && node.matches("script,style,noscript,[data-no-i18n],[translate=no],pre,code,kbd,samp,[contenteditable=true]")) return 2;
      return 1;
    }});
    while(it.nextNode()) localizeNode(it.currentNode,lang);
  }
  window.PrototypeLocale = Object.freeze({languages,apply,translate});
})();
