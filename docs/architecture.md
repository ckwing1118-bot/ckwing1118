# 抄表助手 - 技术架构文档

## 1. 项目概述

抄表助手是一款微信小程序，用于现场水表/电表/燃气表的数据采集。支持视频和图片两种采集方式，通过 OCR 自动识别表盘读数，生成标准化抄表记录，并支持微信好友分享导出。

## 2. 技术栈

| 层级 | 技术 | 说明 |
|------|------|------|
| 前端框架 | 微信原生 WXML + WXSS + JavaScript | 基于微信小程序原生框架 |
| 后端服务 | 微信云开发 (Cloud Functions) | 提供 OCR API 代理 |
| 本地存储 | wx.setStorageSync / wx.getStorageSync | 数据全部存储在手机本地 |
| OCR 引擎 | 百度 OCR / 阿里云 OCR (通过云函数代理) | 支持多 provider 切换 |
| 分享机制 | wx.shareAppMessage + 标准化 JSON | 数据导出与好友分享 |

## 3. 项目结构

```
weixin-patrol-scanner/
├── cloud-functions/            # 微信云函数
│   ├── ocr-general/            # OCR 识别代理
│   │   ├── index.js            # 云函数入口，支持 mock/baidu/aliyun
│   │   ├── package.json
│   │   └── config.json
│   └── config-sync/            # 配置同步（预留）
│       ├── index.js
│       ├── package.json
│       └── config.json
├── miniprogram/                # 小程序前端
│   ├── app.js                  # 全局入口
│   ├── app.json                # 全局配置
│   ├── app.wxss                # 全局样式
│   ├── sitemap.json
│   ├── images/                 # 图标资源
│   ├── models/
│   │   └── record.js           # 抄表记录数据模型
│   ├── services/
│   │   ├── storage.js          # 本地存储服务
│   │   └── ocr.js              # OCR 识别服务
│   ├── utils/
│   │   ├── util.js             # 通用工具函数
│   │   └── filters.wxs         # WXML 过滤器
│   ├── components/
│   │   ├── frame-picker/       # 视频帧选择组件
│   │   ├── ocr-preview/        # OCR 结果预览组件
│   │   └── share-card/         # 分享卡片组件
│   └── pages/
│       ├── index/              # 首页（记录列表 + 快速入口）
│       ├── capture/
│       │   ├── video/          # 视频拍摄 + 帧提取
│       │   ├── image/          # 图片拍摄/选择
│       │   └── ocr-result/     # OCR 结果编辑
│       ├── record-detail/      # 记录详情
│       └── share/              # 分享与导出
├── docs/                       # 技术文档
│   ├── architecture.md         # 本文件 - 架构文档
│   ├── api.md                  # API 接口说明
│   ├── development-guide.md    # 开发指南
│   └── deployment-guide.md     # 部署与发布指南
├── project.config.json         # 项目配置
└── project.private.config.json # 私有项目配置
```

## 4. 数据模型

### MeterRecord（抄表记录）

```javascript
{
  id: string,              // 唯一标识 (自动生成)
  meterId: string,         // 表具编号 (如 W-abc123)
  meterType: string,       // 表具类型: water | electric | gas
  reading: string,         // OCR 识别的读数
  sourceType: string,      // 采集方式: video | image
  sourceFilePath: string,  // 原始媒体文件路径
  keyFramePath: string,    // 关键帧截图 (证据图片)
  confidence: number,      // OCR 识别置信度 0-100
  location: string,        // 位置信息
  remark: string,          // 备注
  status: string,          // 状态: verified | pending
  createdAt: number,       // 创建时间戳
  updatedAt: number        // 更新时间戳
}
```

### ShareData（分享数据格式）

```json
{
  "version": "1.0",
  "app": "抄表助手",
  "exportTime": "ISO 8601 时间戳",
  "total": 1,
  "records": [
    {
      "id": "string",
      "meterId": "string",
      "meterType": "water|electric|gas",
      "reading": "string",
      "location": "string",
      "remark": "string",
      "status": "verified|pending",
      "confidence": 85,
      "recordedAt": "ISO 8601 时间戳"
    }
  ]
}
```

## 5. 数据流

### 视频采集流程
```
用户拍摄视频 → 提取关键帧 → 选择目标帧 → 云函数 OCR 识别
  → 提取数字读数 → 生成记录 → 保存到本地存储 → 跳转详情页编辑
```

### 图片采集流程
```
用户拍照/选图 → 云函数 OCR 识别 → 提取数字读数
  → 生成记录 → 保存到本地存储 → 跳转详情页编辑
```

### 分享流程
```
选择记录 → 生成标准化 JSON → wx.shareAppMessage 发送
  → 接收方打开小程序 → 解析 JSON 展示
```

## 6. 存储方案

全部数据存储在微信小程序本地缓存中：
- Key: `meter_records`
- Value: MeterRecord[] (JSON 序列化)
- 生命周期：用户手动删除或微信清理本地数据

## 7. OCR 方案

通过云函数调用第三方 OCR API：

| Provider | 特点 | 配置方式 |
|----------|------|----------|
| Mock (默认) | 开发测试，返回模拟数据 | 无需配置，默认启用 |
| 百度 OCR | 精度高，支持数字表计识别 | 设置 BAIDU_API_KEY + BAIDU_SECRET_KEY |
| 阿里云 OCR | 精度高，通用文字识别 | 设置 ALIYUN_APP_CODE |

切换 Provider 在云函数控制台设置环境变量 `OCR_PROVIDER`。

## 8. 错误处理

- 摄像头权限异常：弹出 Modal 提示用户检查设置
- OCR 识别失败：捕获异常 → 展示错误信息 → 允许重试
- 数据存储异常：自动初始化空数据，不影响后续使用
- 空状态处理：首页和分享页均有空状态引导
