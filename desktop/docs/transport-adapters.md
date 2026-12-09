# 维修工具的实现与验证边界

默认窗口只连接本机独立的模拟控制器。工程文件不能指定任意程序、远端主机或现场驱动。下面的“已测”仅指可重复的本机替身。

| 工具 | 实际编译的客户端 | 已测 / 未测 |
|---|---|---|
| J-Link | 固定参数的 QProcess 客户端，独立临时目录、命令文件、读回文件，按字节及哈希比对；命令语义参考 [SEGGER J-Link Commander](https://kb.segger.com/J-Link_Commander) | 启动独立 FireSystemVirtualProbe、核对输入实际字节、缺程序/超时/退出失败/回读不符；没有调用商业程序，不能证明任何 MCU 或 Flash 的兼容性 |
| 周立功经典 USB-CAN II | 类型化 VCI 设备、通道、波特率、过滤、发送、独立接收、复位、关闭；可选 Windows 绑定显式加载 ControlCAN SDK；经典时序见[厂商 CAN 接口手册](https://zlg.cn/data/upload/software/Can/CAN_cs_V3.10.pdf) | 跨动态库边界测试实际符号解析和生命周期、不同回复而非回显；设备列表列登记项，不伪称硬件在线。未使用真实 SDK/DLL、驱动和物理总线 |
| Telnet | 编译 QTcpSocket 和双向 QIODevice 的 [RFC 854 NVT](https://www.rfc-editor.org/rfc/rfc854.html) 客户端；只允许明确的只读查询 | 相同客户端连接独立本机替身的回环 TCP 端口，测分段、协商、错误/超时；不连接现场主机、不提供任意命令 shell |

两工程的 CAN/RS‑485 可按各自 ID/地址、偏移、类型映射到流程图输入。RS‑485 的地址、帧有效载荷和总线时序都是模拟适配约定，不是 Modbus RTU、CRC、真实网卡、接线或电气认证。无效/不完整帧不刷新任何输入，数据静默超时会转为未知。安装回执与读回独立：控制器答复收下镜像后还须读回代号/校验；此后掉线标“已接收、未核实”。连提交回执都没收到则标“结果未知”，不把失联当拒绝。两者均保存尝试的标识及 SHA-256，不能盲重试，先重连只读核对完整镜像。

图日志可配置短文本和一个输入快照；记录包含通道、质量、有效时的数值。基础审计独立，日志页面可读取保存的最近/上一模拟会话。每会话最多保留 128 条基础操作记录并记录遗漏数，条目详情超过上限有明示截断。桌面伴随模拟控制器用 QSaveFile 原子提交；Zephyr native_sim 可独立选择双槽 flash_area 设备，跨进程恢复，损坏槽回退。真板 Flash 未验证。

完整复核：
- desktop CTest：tst_registered_tools、tst_transport_clients、tst_vci_binding、tst_virtual_workbench、tst_gui_project_cold_restart。
- FSSIM/1：test_nonvolatile.py、test_links.py、test_mapped_inputs.py。两者需要同一冻结桌面/Zephyr 程序；后者用真正经界面导出的 gui-bus-bound.json，验证仅靠帧进入图并记录反馈。


工作台包含三种明确隔离的入口：虚拟控制器；使用实际客户端加隔离替身做联调；只允许安装时登记的维护接口。切换会关闭旧 CAN 会话，不从项目文件读取主机、可执行文件、脚本或厂商库路径。登记项默认全部为空。实物授权、SDK/驱动及兼容验证不属于这批模拟证据。

已登记的 J-Link 操作还要求固定的探针序号、可执行程序、F407VG 板型下已批准的应用分区首址/扇区容量、准许镜像 SHA-256；不得使用跨分区或过大镜像。ZLG 产品绑定只在有相匹配的 Windows 厂商头文件/库时编进桌面程序。终端仅对登记的维护端点执行允许的只读查询；UID 区分替身、设备上报与不可读，真实板子不会因打包工作台而自动启用 Telnet。工具审计记录提供者与 UTC。真实设备从未连接。
