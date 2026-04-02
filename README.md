# 土豆AI用例 - AI智能测试用例生成系统

科幻风格 UI 的测试用例生成工具，支持上传 PDF/Word/图片文档，AI 解析文档内容后生成高质量测试用例。

## 功能特点

- 🚀 科幻风格界面（星空背景、光球特效、扫描线动画）
- 📄 支持 PDF、Word(.docx)、图片文件上传
- 🤖 AI 深度分析文档内容，生成针对性测试用例
- 📊 用例支持：功能、接口、UI、边界四种类型
- 🧠 导出 XMind (.xmind) 格式
- 📋 导出 JSON 格式

## 使用方法

1. 直接用浏览器打开 `index.html`
2. 选择 AI 提供商（DeepSeek/OpenAI/Claude）
3. 输入 API Key
4. 上传需求文档或输入需求描述
5. 点击"开始生成测试用例"
6. 导出 XMind 或 JSON

## AI 配置

- **DeepSeek** (推荐): https://platform.deepseek.com
- **OpenAI**: https://platform.openai.com
- **Claude**: https://console.anthropic.com

## 技术栈

- 前端：原生 HTML/CSS/JavaScript
- PDF 解析：pdf.js
- Word 解析：mammoth.js
- XMind 打包：JSZip

## 文件结构

```
ai-test-generator/
├── index.html   # 主页面
├── app.js       # JavaScript 逻辑
└── .gitignore
```