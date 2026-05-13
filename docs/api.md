# 抄表助手 - 接口说明

## 1. 云函数接口

### ocr-general

通用 OCR 识别云函数。

**调用方式：** 通过 `wx.cloud.callFunction` 调用

**请求参数：**

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| filePath | string | 是 | 图片文件临时路径 |

**返回结果：**

```json
{
  "success": true,
  "text": "识别到的文本内容",
  "confidence": 85
}
```

**错误返回：**

```json
{
  "success": false,
  "error": "错误描述"
}
```

### config-sync

配置同步云函数（预留）。

**请求参数：**

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| action | string | 是 | 操作类型: getConfig |

**返回结果：**

```json
{
  "success": true,
  "data": {
    "ocrProvider": "mock",
    "appVersion": "1.0.0",
    "features": {
      "videoCapture": true,
      "imageCapture": true,
      "batchShare": true
    }
  }
}
```

## 2. 页面路由

| 路由 | 参数 | 说明 |
|------|------|------|
| pages/index/index | 无 | 首页 |
| pages/capture/video/video | type=water\|electric\|gas | 视频拍摄 |
| pages/capture/image/image | type=water\|electric\|gas | 图片采集 |
| pages/capture/ocr-result/ocr-result | 见下方 | OCR 结果编辑 |
| pages/record-detail/record-detail | id, editing | 记录详情 |
| pages/share/share | id | 分享导出 |

### ocr-result 页面参数

| 参数名 | 类型 | 说明 |
|--------|------|------|
| type | string | 表具类型 |
| sourceType | string | 采集方式 |
| imagePath | string | 图片路径 |
| sourceFilePath | string | 源文件路径 |
| ocrText | string | OCR 原始文本 |
| reading | string | 提取的读数 |
| confidence | number | 置信度 |

## 3. 本地存储 API (Service 层)

### storage 服务

| 方法 | 参数 | 返回 | 说明 |
|------|------|------|------|
| getAllRecords | 无 | MeterRecord[] | 获取全部记录 |
| getRecord | id | MeterRecord \| null | 获取单条记录 |
| saveRecord | record | MeterRecord | 保存记录 |
| deleteRecord | id | void | 删除记录 |
| batchSaveRecords | records[] | MeterRecord[] | 批量保存 |
| clearAll | 无 | void | 清空所有记录 |
| getStats | 无 | Stats | 获取统计数据 |

### ocr 服务

| 方法 | 参数 | 返回 | 说明 |
|------|------|------|------|
| recognizeImage | filePath | {text, confidence} | 调用云函数识别 |
| extractReading | rawText | {reading, confidence} | 提取数字读数 |
