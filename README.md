# 罗山高中新校区 · 教学楼

从四楼长廊望向中庭，走进堆满书的教室，或等一场初雪。这是一个基于校园照片和视频制作的三维场景，可离线漫游，也可在 Blender 中继续编辑。

**[下载完整工程](https://github.com/gangqipengye-hub/luoshan-high-school-3d/releases/latest)**　·　[查看 13 张效果图](罗山高中·新校区/效果图)　·　[从源码重建](Luoshan_Studio/重建说明.md)

## 网页体验更新 · 1.1.0 预览版

本分支提供新版离线漫游的源码与可部署的展示首页。构建后进入右上角「画面设置」，可选择自动、流畅、均衡或精细画质；手机默认使用流畅模式。晴日静止时停止重绘，切到后台时暂停动画，也可以单独暂停雪花与毕业纸页。视角和天气写入页面链接，方便从教室、长廊或夜景直接进入。

原始 Blender 与 GLB 保留。网页使用的压缩模型保持全部节点、三角形、材质与贴图，GLB 从 66.2 MB 降至 24.5 MB；其中位置与法线采用高精度量化，属于有界精度压缩。模型原图未重新编码。当前离线页约 22.7 MB。

构建展示首页与网页版本：

```sh
cd Luoshan_Studio
npm ci
npm run build
```

构建结果位于根目录 `dist/`。直接打开 `dist/offline.html` 可离线浏览；将整个 `dist/` 部署到静态网站后，打开 `index.html` 即可看到首页和在线漫游。本仓库尚未把预览分支发布为在线网站。详见 [网页构建与验证](docs/WEB-OPTIMIZATION.md)。

源码审查分支不重复提交大型生成文件。发布页的 v1.0.0 与仓库原有离线页面仍为原版；上面的构建命令会生成本轮新版离线页面，也可从对应 GitHub Actions 的 `luoshan-campus-preview` 构建产物获取。

![新版展示首页预览](docs/previews/homepage-desktop.webp)

![四楼挑廊望向中庭](罗山高中·新校区/效果图/01_中庭.jpg)

## 开始漫游

下载完整工程并解压，进入 `罗山高中·新校区`，用支持 WebGL 2 的 Chrome 或 Edge 打开 **打开三维校园.html**。场景和材质已内嵌，浏览时无需联网或启动服务器。另一个文件 **精细度对比.html** 收录六组同机位画面，可以拖动分隔线查看新旧细节。

| 想看的地方 | 操作 |
| --- | --- |
| 中庭、长廊、教室、板报 | 按 1 至 4 |
| 庭前、鸟瞰、连廊 | 按 5 至 7 |
| 两翼首尾的四处楼梯 | 按 8，再选左 1、右 1、左 7 或右 7 |
| 书立、书脊和摊开的试卷 | 按 9 进入课桌近景 |
| 自由移动 | 拖动转向，滚轮变焦，WASD 移动，Q / E 升降，R 复位 |
| 晴日、初雪和晚自习 | 点击右上方的场景按钮。点击纸飞机可切换毕业纸雨 |
| 调整流畅度、暂停动态效果（1.1.0 预览版） | 点击右上角「画面设置」，修改画质或动态效果 |

| 长廊 | 教室 |
| --- | --- |
| ![长廊](罗山高中·新校区/效果图/02_长廊.jpg) | ![教室](罗山高中·新校区/效果图/03_教室.jpg) |
| **课桌近景** | **中庭初雪** |
| ![课桌](罗山高中·新校区/效果图/13_课桌.jpg) | ![初雪](罗山高中·新校区/效果图/08_中庭初雪.jpg) |

## 模型与源码

- [Blender 工程](罗山高中·新校区/罗山高中_教学楼.blend) 包含九台相机、灯光与 41 张内嵌贴图，使用 Blender 5.1.2 保存。
- [GLB 模型](罗山高中·新校区/罗山高中_教学楼.glb) 可导入其他三维软件。请保留顶点颜色及网格实例。
- [Luoshan_Studio](Luoshan_Studio) 包含 Python 参数化建模、纹理生成、Three.js 浏览器、Blender 渲染与校验脚本。
- [场景说明](罗山高中·新校区/场景说明.md) 记录了模型的估算范围和参考来源。四楼有一间按照片细化的教室，其他 39 间复用基础陈设。模型仅供视觉展示。

## 许可

**代码采用 [MIT](LICENSE)，三维模型、原创贴图和效果图采用 [CC BY 4.0](LICENSES/CC-BY-4.0.txt)。** 发布或改编视觉素材时请署名 **gangqipengye-hub**，附作品和许可链接，并注明修改情况。[查看署名示例及第三方许可](NOTICE.md)

This independent reconstruction of the Luoshan High School courtyard includes an offline Three.js viewer, an editable Blender scene, a GLB export and the source for generating the model. The code is MIT licensed. Original visual assets are licensed under CC BY 4.0.

