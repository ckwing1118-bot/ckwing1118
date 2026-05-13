# 抄表助手 - 开发指南

## 1. 环境准备

### 1.1 软件要求

- 微信开发者工具 (最新稳定版)
- Node.js >= 16.x
- 微信小程序 AppID (需开通云开发)

### 1.2 项目初始化

```bash
# 1. 克隆项目
cd /path/to/project

# 2. 在微信开发者工具中导入项目
#    - 导入路径: /path/to/project/miniprogram
#    - AppID: 填写你的小程序 AppID

# 3. 安装云函数依赖
cd cloud-functions/ocr-general
npm install

cd ../config-sync
npm install
```

## 2. 开发流程

### 2.1 配置云开发

1. 在微信开发者工具中，点击"云开发"按钮
2. 开通云开发环境
3. 在 `project.config.json` 中配置 `cloudfunctionRoot`
4. 右键 `cloud-functions` 目录，选择"同步云函数列表"
5. 部署云函数：右键每个云函数 → 上传并部署

### 2.2 配置 OCR Provider

创建云函数后，在云函数控制台设置环境变量：

```
OCR_PROVIDER=mock    # mock | baidu | aliyun
```

使用百度 OCR 时额外配置：
```
BAIDU_API_KEY=your_api_key
BAIDU_SECRET_KEY=your_secret_key
```

使用阿里云 OCR 时额外配置：
```
ALIYUN_APP_CODE=your_app_code
```

### 2.3 本地开发

1. 在微信开发者工具中点击"编译"
2. 使用"预览"功能在真机上测试（摄像头和视频功能需要真机）
3. 使用"真机调试"查看控制台日志

## 3. 添加新页面

```bash
# 1. 在 pages/ 下创建页面目录
mkdir -p miniprogram/pages/new-page

# 2. 创建页面文件
#    - new-page.js
#    - new-page.wxml
#    - new-page.wxss

# 3. 在 app.json 的 pages 数组中添加路径
#    - "pages/new-page/new-page"
```

## 4. 添加新组件

```bash
# 1. 在 components/ 下创建组件目录
mkdir -p miniprogram/components/my-component

# 2. 创建组件文件
#    - my-component.js
#    - my-component.json
#    - my-component.wxml
#    - my-component.wxss

# 3. 在 my-component.json 中声明:
#    { "component": true, "usingComponents": {} }

# 4. 在页面中使用:
#    在页面的 json 中声明 usingComponents
#    在 wxml 中使用 <my-component />
```

## 5. 调试技巧

| 场景 | 方法 |
|------|------|
| 摄像头测试 | 必须使用真机预览/调试 |
| 云函数测试 | 在云函数控制台查看日志 |
| 本地存储检查 | 使用 Storage 调试面板 |
| 网络请求 | 使用真机调试的 Network 面板 |
| WXS 调试 | WXS 不支持 console.log，用 return 值调试 |
