# 单词听写本

在例句中记词，关掉答案做听写，再到错词复习里换句巩固。网站以静态 HTML、CSS 和 JavaScript 实现，适配手机、iPad 和电脑。

## 从文件导入词库

在「我的词库 → 添加词条或批量导入」选择 UTF-8 格式的 `.txt` 文件，再点击「导入文件」。手机和 iPad 可以从系统的「文件」中选择。每行一条，字段用竖线分隔，格式为 `英文 | 中文 | 搭配 | 学习例句 | 复测例句`。前两项必填，复测例句需要包含目标词并与学习例句不同。

词库文件在设备上读取。已有的同名词条会保留，并跳过文件中的重复项。每台设备需要各自导入。

## 发布到 GitHub Pages

1. 解压源码包，把 `index.html`、`style.css`、`app.js` 和这份 README 上传到你的 GitHub 仓库根目录。
2. 在仓库的 **Settings → Pages** 中把 **Source** 设为 **Deploy from a branch**，选择 **main / (root)**，然后保存。
3. 等 Pages 页面显示发布地址，再在手机或 iPad 的 Safari 中打开该地址。

如果你拿到的是整个开发目录，网页文件在 `dist/` 下。也可以把这三个网页文件放进仓库的 `docs/`，然后选择该目录作为发布来源。[GitHub Pages 发布说明](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

练习记录和自建词库保存在各浏览器的本地存储，同一个网址换设备也会各自记录。更换网站域名后，旧域名里的记录仍保存在原浏览器中。朗读使用设备提供的英语语音。

练习流程参考 [byoungd/up 的词汇篇与听力篇](https://github.com/byoungd/up)。
