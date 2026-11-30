# Telegram 资源索引 · 中文精选

> **非官方项目**：与 tgbox.cc、Telegram 官方均无关联。本站只是第三方公开数据的检索界面，内容版权与准确性归数据来源方所有。

一个纯静态的中文 Telegram 频道 / 群组 / 机器人检索站：真实订阅数、认证标识、分类标签，支持分类筛选、关键词搜索、按订阅数或收录时间排序，以及深浅色主题切换。条目另有站内详情页，不依赖任何第三方站点。

- **条目数**：652（完整目录 1306 条，本站收录各分类头部与最新条目）
- **依赖**：零——纯 HTML + CSS + 原生 JS，无构建、无 CDN、无框架
- **部署**：GitHub Pages（`main` 分支根目录）

## 目录结构

```
index.html             索引页骨架
detail.html            条目详情页（detail.html?u=username）
assets/style.css       样式（含深色主题、响应式）
assets/app.js          筛选、搜索、排序、分页、主题逻辑
assets/detail.js       详情页渲染、复制、同类推荐
data/entries.js        数据（由 scripts/build_data.py 生成）
scripts/build_data.py  数据生成脚本
```

## 本地预览

```bash
python3 -m http.server 8000
# 打开 http://localhost:8000
```

> 直接用 `file://` 打开 `index.html` 也能正常渲染（数据以 `data/entries.js` 而非 `fetch` 引入）。

## 数据更新

```bash
python3 scripts/build_data.py      # 重新拉取并覆盖 data/entries.js
```

`data/entries.js` 来自 <https://tgbox.cc/data/awesome.json>，该文件每个分类只包含「最大 15 条 + 最新 10 条」，所以是精选集而非全量目录。仓库内的 GitHub Actions 每天自动重跑一次；如需关闭，删除 `.github/workflows/update.yml` 即可。

## URL 参数

筛选状态会同步到地址栏，可直接分享：

```
/?kind=channel&cat=ai      频道 · AI
/?kind=bot&q=下载          机器人 · 搜索“下载”
/?zh=1&sort=new            仅中文简介 · 按收录时间
/?theme=dark               强制深色
```

## 数据来源与许可

- 数据：<https://tgbox.cc>，原始列表 <https://github.com/TGrpg/awesome-telegram>（内容 CC BY-NC-ND 4.0，脚本 MIT）。
- 本站为非商业性的展示与检索界面，仅呈现该数据集的摘要字段。所有详情均在站内渲染（`detail.html`），唯一的站外跳转是用户主动点击的 `t.me/<username>`。
- 本站与 Telegram、tgbox.cc 均无关联；列表为第三方收录，不代表推荐，订阅前请自行甄别内容与风险。
