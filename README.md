---
summary: ChatRooms 提供一次安装入口：Bridge、Chat、Webhooks 一起装；不创建新服务或迁移数据。
---

# ChatRooms（dsh-chatrooms）

每台机器只需启用一个配置 bundle，依次挂载 Bridge（本机会话）、Chat（Rooms，内置 Weave 传输）、Webhooks（外部事件入口）。配对仍需双方确认；安装不会改变信任关系，也不提供远程桌面或 Web 登录。

## 这是什么

`dsh-chatrooms` 本身没有运行代码，是对三个插件的一次安装编排：`dependencies` 锁定 `dsh-bridge`、`dsh-chat`、`dsh-webhooks`，`cordis.patch.yml` 按原有顶层行 ID 挂载它们（外加 `team-agent` 预设这一行）。真正的实现都在各自仓库。

## 安装边界

- 已发布到 npm（`dsh-chatrooms`）。按版本锁定三个依赖（`dsh-bridge`、`dsh-chat`、`dsh-webhooks`），必须保证安装源提供对应构建；验证时以 `package.json` 锁定的版本为准，不要在生产 profile 直接安装开发目录。
- 新部署只选择 `dsh-chatrooms`；已有拆分部署不必迁移。如果要迁移，在隔离环境将三个独立 bundle 替换为本套件，保留原配置和数据目录，确认服务、配对和房间后再按工作区流程晋级。回退时恢复原来的三个 bundle。
- 使用原有顶层行 ID，不额外调用 `ctx.plugin`。DSH 0.3.0-rc.1 的 `composeEntries` 会保留重复插入，Cordis `EntryGroup.update` 在创建实例前按 ID 取最后一行；较高优先级的用户补丁仍作用于这行。若多个 bundle 指向不同构建，DSH 的模块绑定却以首个 bundle 为准。因此不要长期混装。手工改 ID、嵌套组或第三方重复注册不在保证范围内。

## 验证

在工作区根目录、已设置 `DSH_INSTALL_DIR` 的 DSH Shell 中运行：

```sh
DSH_HOME=$(mktemp -d) npm --prefix dsh-chatrooms test
DSH_HOME=$(mktemp -d) node --test dsh-chatrooms/test/{paired,mesh}.mjs
bash dsh-chatrooms/test/docker.sh
```

单测使用安装版 DSH 和 Loader，覆盖拆分子集、不同顺序、用户禁用。容器测试依赖本机 `dsh-lab:0.3.0-rc.1` 镜像，使用独立 profile 和 pnpm 本地依赖覆盖，执行一次 `dsh plugin --profile web add file:/lab/dsh-chatrooms`。没有宿主端口映射、凭据或生产挂载。另在同容器私网地址建立两个临时节点，验证 TLS 直连、停用 LAN 后转 Iroh 和跨线路去重。此专项验证不生成生产晋级凭据；根目录发布脚本未收录本包。
