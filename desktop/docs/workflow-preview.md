# 离线流程预览（子步 1.x）

本页是模拟器，不是安全控制器、设备配置下载器或现场验收工具。当前只支持一个输入条件；不能任意编排节点或定时器。未应用的编辑仅随当前页面存在；可以把规则应用到当前离线工程并通过「参数配置」另存工程。流程页的另存日志操作只导出**本次模拟日志**。输入映射不是现场 I/O 地址。

## 复现

1. 在已解锁的工作台选择「工程配置 → 流程设计」。将逻辑输入命名为 `cabinet.temperature`，绑定模拟通道 `T1`，设置条件 `≥ 80 °C`、自定义事件 `USER.TEMP_HIGH`。
2. 设置 T1=80、T2=25，运行离线预览：记录应依次为 `PREVIEW_STARTED`、T1 的 `INPUT_SAMPLED`、`ALARM_LEVEL1`、`USER.TEMP_HIGH`、T2 的 `INPUT_SAMPLED`。时间是模拟相对时间，不是当前时间。
3. 只把映射改为 T2，原结果随即失效。重新运行：两个输入仍可见，但 T2 未达标，不产生报警或自定义日志。
4. 将 T2 改为 80，留空自定义日志再运行：审计事件 `ALARM_LEVEL1` 仍在，没有可选自定义事件。
5. 点击「另存模拟日志」，在「维护工具 → 日志与审计」打开保存文件：可核对来源、时间、级别、逻辑名、映射通道、输入值与阈值。无设备通信。

日志中的可选 `fields` 是机器可读的元数据（至多 12 项；键不超过 48 个 UTF-16 码元；值为布尔、数值或不超过 96 码元的文本），其纯文本摘要放在 `detail`。回放连续相同高值不会重复报告同一上升沿；只有绑定通道低于阈值后再次达标才重发。一级报警仅为模拟事件，没有动作输出。

自动验收：在包含已固定 FluentUI 子模块、Qt >= 6.8 与 Linux X11 开发头文件的环境，从仓库根目录执行：

```sh
cmake -S desktop -B build -DBUILD_TESTING=ON
cmake --build build --parallel
QT_QPA_PLATFORM=offscreen QT_QUICK_BACKEND=software ctest --test-dir build --output-on-failure
```
