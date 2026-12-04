# Things I’ve built — Yu Hu

一个无需构建工具的 GitHub Pages 主页。`index.html` 负责结构，`assets/site.css` 负责样式，`assets/site.js` 读 `data.json`。浏览器不直接调用 GitHub API。

## 新增项目时怎么维护

- **展示项目：**把仓库设为公开即可。下次成功部署后，目录会从 GitHub 读到它，不用改网页。归档仓库仍可查到，会标记为 `Archived`。
- **修改简介：**改仓库 About 里的 Description。页面显示这段原文，不另外维护一份。
- **标为精选：**给仓库加 GitHub topic `homepage-featured`。精选数量不限；有精选时才显示 Featured 筛选，没有精选也不会留空区块。
- **立刻刷新：**仓库的 Actions → Publish homepage → Run workflow。正常情况也会定时刷新、在网页文件推送到 `main` 时自动刷新。

## 发布与本地预览

部署源为仓库 Settings → Pages → **GitHub Actions**。同一个工作流拉取最新的公开仓库（会翻页）、生成快照、发布主页，无需向 `main` 定时提交数据。如果工作流失败，上一版站点不会被覆盖。旧的 `data.json` 保留作本地预览样本；部署时会重新生成。

本地可以在仓库目录运行 `python -m http.server 8000`，然后访问 `http://localhost:8000/`；随附的单文件预览包含内嵌快照，双击即可查看。若想在本地刷新样本，可用 Node.js 22 执行 `node scripts/sync-data.js`。
