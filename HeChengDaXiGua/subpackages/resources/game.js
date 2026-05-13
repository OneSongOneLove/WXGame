"use strict";
/**
 * 微信分包目录型 root 必须要有 game.js 入口，否则开发者工具会报「未找到 game.js」。
 * 资源仍由主包里的 cc.assetManager 在 wx.loadSubpackage 成功后按 config 加载；此处无需再 require bundle。
 */
