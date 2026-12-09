# 离线模拟日志

从已解锁的工作台打开 **维护工具 → 日志与审计**。“加载示例”使用随程序附带的五条模拟记录；“打开日志文件”读取本机 JSON，不会连接设备、发命令或更改配置。未加载时不显示虚构的在线状态；退出页面时丢弃本次查看的快照。文件内容是离线数据，不是当前现场状态，也不是防篡改审计凭证。

样例见 [sample.simlog.json](../src/examples/sample.simlog.json)。这是桌面侧的模拟交换格式，不是控制器日志协议：

- 顶层对象：`format: "firesystem.simulation-journal"`、`version: 1`、`simulated: true`、`records: []`。
- 每条记录：`timeMs` 为从模拟开始起非递减的整数毫秒（0–2147483647，可同刻）；`level` 为 `info`、`warning` 或 `error`；`source`、`event`、`detail` 为非空纯文本，最长分别为 64、120、1024 个 UTF-16 码元。
- 单文件至多 256 KiB、256 条；超限或格式错误则整份拒绝，保留上一次成功加载的快照。可按级别筛选，超过 12 条时分页。
