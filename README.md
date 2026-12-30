# 山迹 · Tarn — Android 下载与版本发布

## v0.1.5（构建 2019）

支持全新安装。原 v0.1.5 正式版（构建 2018）可直接覆盖更新，保留本机山记、路线、照片和离线地图。

> **v0.1.4 及更早版本不兼容，请勿卸载旧版。** 旧版签名不同，无法直接覆盖。卸载会删除应用内数据。v0.1.4 及更早版本的 ZIP 备份不兼容，请保留原文件。[查看 v0.1.4 历史发布](https://github.com/Ljiaooo/tarn-releases/releases/tag/v0.1.4)

[下载 Android v0.1.5](https://github.com/Ljiaooo/tarn-releases/releases/download/v0.1.5/tarn-v0.1.5-android-arm64-v8a.apk)

| 项目 | 说明 |
| --- | --- |
| 版本 | `v0.1.5` · versionCode `2019` · 2026-12-30 |
| 设备 | Android 7.0+ (arm64-v8a) |
| 安装包 | `tarn-v0.1.5-android-arm64-v8a.apk` |
| 体积 | 43.8 MB（45902349 字节） |
| SHA-256 | `91337768f54c65496c3e84266e35538486946e9787f3cccd3e732a44f83b0d6f` |

[校验文件](https://github.com/Ljiaooo/tarn-releases/releases/download/v0.1.5/SHA256SUMS.txt) · [本次发布](https://github.com/Ljiaooo/tarn-releases/releases/tag/v0.1.5) · [全部版本](https://github.com/Ljiaooo/tarn-releases/releases)

## 更新内容

- 在「设置」中新增「从备份恢复」。换机时可以导入山迹 v0.1.5 导出的 ZIP，恢复山记、计划路线、航点、留影和封面。
- 恢复前先检查文件，列出可新增和将跳过的内容。重复记录保留本机版本，已有偏好设置不会被覆盖。
- 优化长轨迹与海拔剖面的加载和滑动，轨迹与山记封面的等高线随缩放调整疏密。
- 改善离线地图续传和定位异常提醒。批量导入相册照片时可查看进度、随时停止，并保留已完成的照片。

## 换机与恢复

1. 旧手机先结束并保存记录，在「设置 → 存储、隐私与本地备份」中导出山记与路线。将 ZIP 原文件传到新手机。备份包含原始位置和照片，请妥善保管。
2. 新手机安装本页版本，在设置里点「从备份恢复」，选择山迹 v0.1.5 起导出的 ZIP，核对内容再点「确认合并」。
3. 检查山记、路线、航点、留影和封面。相同记录保留本机版本，偏好设置只补齐缺少的项目。离线地图包、图源和未结束的记录不会迁移。

[换机步骤](https://ljiaooo.github.io/tarn-releases/#restore) · [图源配置](https://ljiaooo.github.io/tarn-releases/#sources) · [官方下载页](https://ljiaooo.github.io/tarn-releases/) · [反馈问题](https://github.com/Ljiaooo/tarn-releases/issues)
