# 几何 / Geometry
网页单机肉鸽 · v0.8.0

## 发布到 GitHub Pages
1. 在 GitHub 新建 `geometry` 仓库。使用 GitHub Free 时选择 Public。可以初始化 README；如已有 README，上传时会替换它。
2. 解压发布包。进入仓库的 **Add file → Upload files**，上传解压后的 `docs` 文件夹和 `README.md`，不要上传 ZIP 或外层文件夹。提交到 `main`。确认 `docs/index.html`、`docs/.nojekyll` 和 `docs/play/index.html` 存在。
3. 打开 **Settings → Pages**，选择 **Deploy from a branch → main → /docs → Save**。
4. 等 Pages 显示已发布后，打开 **Visit site**。网站根路径会跳转到 `./play/`。通常直达地址是 `https://<用户名>.github.io/geometry/play/`。

[GitHub Pages 官方发布说明](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## 本地验证（可选）
不需要 npm 或后端。电脑有 Python 时，在解压目录运行 `py -m http.server 8080 --directory docs`，用浏览器访问 `http://localhost:8080/play/`。不要双击 HTML 用 file:// 打开。

在线进入游戏并等首次加载完成后，同一浏览器可断网重新打开 **/play/**。请收藏游戏直达页，不要依赖离线时的根路径跳转。浏览器清除站点数据后，需要重新联网加载，且本地存档也会清除。GitHub Pages 与 GPT 站点互不影响，存档不跨域同步。
