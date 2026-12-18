---
summary: 首个可选的 Weave 通信套件，适配 DSH 0.3.0-rc.1。
---

## 0.1.0-rc.43 · 2026-12-18 (published)

Chat rc.78: group-level TeamAgent auto-recovery and nightly worklogs, first-class abstract members with lazy Session creation and remote authorized creation, single-delivery unmentioned Team chat, owner-queried TeamAgent presence, shared TeamAgent avatar, preset-scoped team tools, and Shift+Enter to send.

## 0.1.0-rc.42 · 2026-12-18 (published)

Chat rc.77: TeamAgent root gets a directory picker button that reuses DSH's adaptive directory.browser flow (native OS chooser or remote in-app directory dialog), plus a created-by-default `$DSH_HOME/team-agents` root. Settings yields the native top layer while the picker is open and returns with state intact.

## 0.1.0-rc.41 · 2026-12-18 (published)

Chat rc.76: text/name forms keep explicit Save, and the button itself becomes Saved then reverts to Save on the next edit, with no inserted Saved line or layout shift. Discrete local-permission and network-route controls keep autosave in a fixed-height status slot. Pairing-code Copy icon remains.

## 0.1.0-rc.40 · 2026-12-18 (published)

Chat rc.75: settings now autosave discrete changes and save text on blur/Enter instead of a Save button per section; the success indicator is a single in-place Saved status. Pairing-code Copy is an icon at the top-right of the field with a checkmark Copied state.

## 0.1.0-rc.39 · 2026-12-18 (published)

Chat rc.74: one device name across Profile, Pair, machine lists and new chat messages (with legacy label reconciliation); Rooms search moved from a permanent field to a title-row icon with a keyboard-opened quick-search dialog using DSH's native shortcuts registry. DSH owns Mod+K, so the ChatRooms binding is Mod+Shift+K where DSH permits it.

## 0.1.0-rc.38 · 2026-12-18 (published)

Chat rc.73: settings spacing and controls now follow the native DSH settings screenshot (row gap, padding, description gutter, type scale, card rows, 36px gray control surface); Profile gains its proper group label and English navigation labels no longer truncate. No host behavior change.

## 0.1.0-rc.37 · 2026-12-18 (published)

Chat rc.72: cleaner ChatRooms empty states and a reusable Chat Room settings section. With no rooms, the right pane is a visual welcome with scattered portraits and a room-name input instead of a small No rooms yet. label. Empty devices offer a direct pair action, and devices without shared sessions render a quiet status row. Chat Room settings now always use a room selector; choosing a room navigates to it, and the room gear opens that same dialog with its room preselected. Bridge rc.19 and Webhooks rc.7 are unchanged.

## 0.1.0-rc.36 · 2026-12-18 (published)

Chat rc.71: ChatRooms settings use the DSH settings layout and visual treatment (title/header grid, icon navigation, no divider, native cards and rows). Paired machines move from Sharing & permissions into the Pair device section. The TeamAgent root directory can be configured in Profile before any TeamAgent exists and persists across restarts. The duplicate Team section and menu entry are removed. Bridge rc.19 and Webhooks rc.7 are unchanged.

## 0.1.0-rc.35 · 2026-12-17 (published)

Chat rc.70: ChatRooms header now follows the DSH header language: solid speech-bubble mark, lowercase `chatrooms` wordmark, compact inverted `HARNESS` badge, and the DSH 60px / 24px / 18px typographic rhythm. ChatRooms stays on its own brand and the native DSH sidebar is untouched. Bridge rc.19 and Webhooks rc.7 are unchanged.

## 0.1.0-rc.34 · 2026-12-17 (published)

Chat rc.69: the Rooms rail now opens with its own ChatRooms brand header and network-node mark, using the same restrained row rhythm as the DSH and AI Dream Factory sidebars. The native DSH sidebar stays unchanged. Bridge rc.19 and Webhooks rc.7 are unchanged.

## 0.1.0-rc.33 · 2026-12-16 (published)

Bridge rc.19 and Webhooks rc.7: message delivery defaults to Steer, so room messages and webhook events enter a running session at its next step instead of waiting for the next turn. Each sender can still choose Follow-up or Inject; webhook bindings carry their own delivery mode and default to Steer. Chat remains rc.68; no room or Chat source changes.

## 0.1.0-rc.32 · 2026-12-15 (published)

Chat rc.68: an expanded project in 共享与权限 shows one row per paired machine with its access select; the session list is gone (speech is project-level).

## 0.1.0-rc.31 · 2026-12-15 (published)

Chat rc.67: settings pass — 共享与权限 is a list of expandable rows (no second-level sidebar), 配对 edits 本机名称 (default system hostname, local only) and no longer shows serial-like host ids, and saving a setting keeps the dialog open until it is closed with the ×.

## 0.1.0-rc.30 · 2026-12-15 (published)

Chat rc.66: room data ownership pass — TeamAgent directories are <teamAgentsDir>/<roomId> (legacy nested dir moved), the room transcript messages.jsonl lives there (host-written; Team owner mirrors its timeline), only the host deletes its room (including Teams: archive directory, audit entry, room.deleted to linked peers, signed tombstone for offline Team peers), linked-room caches expire after 30 days without host contact, and deletions are audited.

## 0.1.0-rc.29 · 2026-12-15 (published)

Chat rc.65: the room header always shows the TeamAgent's session chip first, then other member sessions.

## 0.1.0-rc.28 · 2026-12-15 (published)

Chat rc.60–rc.64: room header follows the DSH session header — room name, member session chips with avatars that open the real session, and a trailing … menu folding overflow members plus Add member. Device state in the Rooms rail is a StateDot. The right panel tabs are 概览 / 成员 / 日历 / 记忆 with a gear opening room settings; 概览 is a room status card (machines, recent work, memory documents). All settings open one fixed 824×800 ChatRooms settings dialog with a section sidebar (profile, sharing, pair, network, team, this room). 此群 gains a Webhook block to list/create this room's webhooks.

## 0.1.0-rc.27 · 2026-12-15 (published)

Chat rc.59: room right panel layout pass — the members header carries "+", the TeamAgent row owns its actions, 团队管理 is only the collapsed project-memory form, the calendar toolbar is regrouped with tasks before routines, and the panel copy is shorter; fixes missing delete-room labels.

## 0.1.0-rc.26 · 2026-12-15 (published)

Chat rc.58: 共享与权限 is project-first (sidebar lists 本机上限, projects and paired machines; a project shows its sessions then machine access; a machine opens its settings in the body), and the gear next to each machine in the Rooms panel is gone.

## 0.1.0-rc.25 · 2026-12-15 (published)

Chat rc.57: SuperAgent removed — only the per-room TeamAgent and its preset remain. Team state, members, calendar, routines, sharing and webhooks are unchanged.

## 0.1.0-rc.24 · 2026-12-15 (published)

Chat rc.56: lost member sessions are rebuilt on demand (mention, task, routine, webhook or 「立即重建」), the TeamAgent holds a seat in the room roster, and the members tab gains a 「+」 add-member dialog.

## 0.1.0-rc.23 · 2026-12-15

Chat rc.55: calendar routines (daily/weekdays) wake the room TeamAgent; TeamAgent proposals wait for the owner's confirmation.

## 0.1.0-rc.22 · 2026-12-15 (published)

Chat rc.54: room calendar week/month view toggle.

## 0.1.0-rc.21 · 2026-12-15 (published)

Chat rc.53: the room sidebar is three tabs (成员 / 日历 / 设置); team administration sits under members and tasks under the calendar.

## 0.1.0-rc.20 · 2026-12-15 (published)

Chat rc.52 + Webhooks rc.6: a room's TeamAgent can create a webhook for its own session with `hook_create`; URL and secret stay owner-only.

## 0.1.0-rc.19 · 2026-12-15 (published)

Chat rc.51: a room's settings can delete a local room after confirmation.

## 0.1.0-rc.18 · 2026-12-15 (published)

Chat rc.50: new rooms get a TeamAgent automatically, and a Team settings section lists the manager directories.

## 0.1.0-rc.17 · 2026-12-15 (published)

Chat rc.49: managers start in their own memory directories (`teamAgentsDir`), and sharing is approved per project in the「共享与权限」settings page.

## 0.1.0-rc.16 · 2026-12-15 (published)

Chat rc.48: manager presets get their limited tool set (files, time, instructions; bash for TeamAgent only).

## 0.1.0-rc.15 · 2026-12-15

Chat rc.47: the room's right side is a single sidebar with DSH's SegmentedTabs (members, calendar, tasks, team, settings) instead of the narrow icon rail.

## 0.1.0-rc.14 · 2026-12-15

Chat rc.46: removed the member-selection helper line and its Clear selection control.

## 0.1.0-rc.13 · 2026-12-14

Webhooks rc.5: adds the missing `./client` export so the Webhook settings page actually loads in a host.

## 0.1.0-rc.12 · 2026-12-14

显示名称改为 ChatRooms（中英文），替换遗留的"Weave 通信套件 / Weave Connect"；说明文字同步为 Bridge + Chat + Webhooks + 内置 Weave 传输。

## 0.1.0-rc.11 · 2026-12-14

再次改名：`dsh-rooms` → `dsh-chatrooms`（`dsh-teams` 与 `dsh-team` 也已被占用）。Chat 钉到 rc.45（去掉 dsh-weave peer）。`dsh-rooms` 会被标记 deprecated 并指向本包。

## 0.1.0-rc.10 · 2026-12-14

不再依赖独立的 `dsh-weave`：Chat rc.43 起内置设备传输，发现宿主没有 `dshWeave` 服务时自行启动，也不会注册 `weave_*` 工具。本单元现在只挂 Bridge rc.18、Chat rc.44、Webhooks rc.4 与两个预设。容器测试改为不安装 dsh-weave，断言内嵌传输能提供 `dshWeave` 服务、Chat 成功向 Webhooks 注册 `room-member` 目标。

## 0.1.0-rc.9 · 2026-12-14

首个公开发布的安装单元，由私有 `dsh-connect` 改名而来（npm 上 `dsh-connect` 与 `dsh-team` 已被占用）。一个 bundle 挂载 Bridge rc.18、Weave rc.20、Chat rc.44、Webhooks rc.4 与两个管理预设；这四个插件仍是各自独立的包，用户只装本单元。Webhooks 默认 `exposure: off`，只监听本机回环地址。

## 0.1.0-rc.8 · 未发布

Chat rc.43、Weave rc.20、Bridge rc.18。Bridge 新增本机 agent socket 与 CLI，Codex/Claude 等可直接向 DSH 会话发消息。

## 0.1.0-rc.7 · 未发布

Chat rc.43、Weave rc.20、Bridge rc.17。Rooms 自包含设备传输；本套件保留独立 dsh-weave 供需要单独使用 Weave 工具的宿主。

## 0.1.0-rc.6 · 未发布

Chat rc.42、Weave rc.20、Bridge rc.17。DSH `>=0.3.0-rc.1 <0.3.0`。新增本机人类、SuperAgent、TeamAgent 和成员的离线头像选择与随机预览。

Chat rc.42、Weave rc.20、Bridge rc.17。DSH `>=0.3.0-rc.1 <0.3.0`。新增本机人类、SuperAgent、TeamAgent 和成员的离线头像选择与随机预览。

## 0.1.0-rc.5 · 未发布

Chat rc.41、Weave rc.20、Bridge rc.17。DSH `>=0.3.0-rc.1 <0.3.0`。原生 Storage Domain 保存本机群管理身份与交接信息。

## 0.1.0-rc.4 · 未发布

Chat rc.40、Weave rc.20、Bridge rc.17。DSH `>=0.3.0-rc.1 <0.3.0`。新增本机直连限制、邀请开关和「更多」菜单。

## 0.1.0-rc.3 · 未发布

Chat 升至 rc.39，Bridge rc.17、Weave rc.19 不变。DSH `>=0.3.0-rc.1 <0.3.0`。新增群聊头像与设备来源；Team 需要各端同步升级以接受新签名字段。

## 0.1.0-rc.2 · 未发布

锁定 Bridge rc.17、Weave rc.19、Chat rc.38。面向 DSH `>=0.3.0-rc.1 <0.3.0`，新增可选 Team 副本和多线路设备配对。旧房间不自动升级，私网监听默认关闭。

## 0.1.0-rc.1 · 未发布

纯配置 bundle，组合 Bridge rc.17、Weave rc.17 和 Chat rc.37。兼容范围 `>=0.3.0-rc.1 <0.3.0`，不放行尚未验证的正式版。
