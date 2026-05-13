# 抄表助手 — 微信小程序设计文档

## 1. 项目概述

一款用于**现场抄表数据采集**的微信小程序。用户对着水表/电表/燃气表拍摄视频或照片，通过 OCR 自动提取表盘读数，生成标准化抄表记录，并支持微信好友分享导出。

## 2. 技术选型

| 维度 | 选择 |
|------|------|
| 前端框架 | 微信原生小程序 (WXML + WXSS + JavaScript) |
| 后端 | 微信云开发 (Cloud Functions)，仅用于 OCR API 代理 |
| 数据存储 | 本地 `wx.setStorageSync / wx.getStorageSync` |
| OCR 策略 | 混合：云函数调第三方 OCR API（高精度）+ 未来可扩展本地轻量识别 |
| 分享 | `wx.shareAppMessage` + 标准化 JSON 格式 |

## 3. 核心数据模型

### MeterRecord（抄表记录）
```
{
  id: string,              // 唯一标识
  meterId: string,         // 表具编号
  meterType: 'water' | 'electric' | 'gas',
  reading: string,         // OCR识别读数
  sourceType: 'video' | 'image',
  sourceFilePath: string,  // 原始媒体文件路径
  keyFramePath: string,    // 关键帧截图（证据图片）
  confidence: number,      // OCR置信度 0-100
  location: string,        // 位置标识
  remark: string,          // 备注
  status: 'verified' | 'pending',
  createdAt: number,
  updatedAt: number
}
```

### ShareData（分享数据格式）
```json
{
  "version": "1.0",
  "app": "抄表助手",
  "exportTime": "2026-05-11T14:30:00+08:00",
  "records": [{ MeterRecord }]
}
```

## 4. 页面结构

| 页面路径 | 功能 |
|----------|------|
| pages/index/index | 首页：近期记录列表 + 快速入口 |
| pages/capture/video/video | 视频拍摄 + 关键帧提取 |
| pages/capture/image/image | 图片拍摄/选择 + OCR |
| pages/capture/ocr-result/ocr-result | OCR 结果预览编辑 |
| pages/record-detail/record-detail | 记录详情 |
| pages/share/share | 分享导出 |

## 5. 云函数

| 云函数 | 功能 |
|--------|------|
| ocr-general | 接收图片 → 调第三方OCR → 返回识别结果 |
| config-sync | 可配置参数同步（留空备用） |

## 6. 用户流程

```
首页 → 新建采集（选择水表/电表/燃气表）
  ├── 视频模式：拍摄 → 截帧 → OCR → 编辑 → 保存
  └── 图片模式：拍照/相册 → OCR → 编辑 → 保存
        ↓
  记录列表 → 核对修正 → 详情
         ↓
      分享（JSON格式 → 微信好友）
```
