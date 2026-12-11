# A Little Christmas Magic · 六只小猫的圣诞魔法

六只小猫和一棵暖金色的 3D 圣诞树。网站使用原项目自带的 Three.js，可发布到 GitHub Pages 或其他静态托管。

## 启动

```sh
npm install
npm run dev
```

打开 [http://localhost:8080](http://localhost:8080)。macOS 和 Linux 上可用 `PORT=18891 npm run dev` 指定端口。也可以执行 `npm run build` 后运行 `npm start`。

## 互动与素材

- 点击树下的小猫可随机收到一条祝福。六只猫来自同一张用户提供的透明组合图。
- 「开启圣诞魔法」在树景内播放约 10 秒。金色粒子先聚集，随后灯光、雪花和礼物出现，最终停留在完整场景。
- 支持拖动旋转、缩放和祝福卡。树灯和雪花默认关闭，开启魔法后才出现。音乐默认启用，浏览器阻止自动播放时，在访客第一次互动后开始。
- 「小猫跑酷」可以选六只 3D 小猫中的一只，用手机四向滑动或电脑 WASD 换道、跳跃和下蹲。躲开礼物盒和花环、收集星星；集齐六颗星后可以开启魔法。昵称和前五名成绩保存在当前浏览器。
- 系统启用减少动态效果时，静止树景保留分阶段灯光和祝福，关闭粒子旋转、猫咪浮动与飘雪位移。

## 代码

| 文件 | 用途 |
| --- | --- |
| `index.html`、`style.css` | 页面和响应式场景 |
| `tree.js` | 3D 圣诞树、挂饰、彩灯和缩放 |
| `app.js`、`cats.js`、`music.js` | 魔法时序、小猫互动和音乐 |
| `runner.js`、`runner-world.js` | 3D 跑道和猫咪角色、四向控制与本机积分榜 |
| `public/images/cats.png`、`assets/tree-poster.png` | 六只小猫和 WebGL 不可用时的树景 |
