// 土豆AI用例 - app.js
var testCases = [];
var uploadedFiles = [];
var uploadedFileContents = [];

// DOM 元素
var genBtn = document.getElementById('genBtn');
var ld = document.getElementById('ld');
var lt = document.getElementById('lt');
var rs = document.getElementById('rs');
var rc = document.getElementById('rc');
var ex = document.getElementById('ex');
var fu = document.getElementById('fu');
var fi = document.getElementById('fi');
var ft = document.getElementById('ft');
var ipimg = document.getElementById('ipimg');
var ts = document.getElementById('ts');

// 星空背景
(function() {
  var stars = document.getElementById('stars');
  for (var i = 0; i < 80; i++) {
    var star = document.createElement('div');
    var cls = 'star';
    if (Math.random() > 0.7) cls += ' cyan';
    else if (Math.random() > 0.5) cls += ' pink';
    star.className = cls;
    star.style.left = Math.random() * 100 + '%';
    star.style.top = Math.random() * 100 + '%';
    star.style.animationDelay = Math.random() * 3 + 's';
    stars.appendChild(star);
  }
})();

// Tab 切换
document.querySelectorAll('.tab').forEach(function(btn) {
  btn.addEventListener('click', function() {
    var tabName = this.getAttribute('data-tab');
    document.querySelectorAll('.tab').forEach(function(b) { b.classList.remove('active'); });
    document.querySelectorAll('.tc').forEach(function(s) { s.classList.remove('active'); });
    this.classList.add('active');
    var section = document.getElementById(tabName);
    if (section) section.classList.add('active');
  });
});

// 提示消息
function showToast(msg, type) {
  ts.textContent = msg;
  ts.className = 'ts ' + (type || 'suc') + ' show';
  setTimeout(function() { ts.classList.remove('show'); }, 3000);
}

// 文件上传
fu.addEventListener('click', function() { fi.click(); });
fu.addEventListener('dragover', function(e) { e.preventDefault(); fu.style.borderColor = 'var(--primary)'; });
fu.addEventListener('dragleave', function() { fu.style.borderColor = ''; });
fu.addEventListener('drop', function(e) {
  e.preventDefault();
  fu.style.borderColor = '';
  handleFiles(e.dataTransfer.files);
});
fi.addEventListener('change', function() { handleFiles(this.files); });

function handleFiles(files) {
  var allowed = ['.pdf', '.jpg', '.jpeg', '.png', '.doc', '.docx'];
  Array.from(files).forEach(function(file) {
    var ext = '.' + file.name.split('.').pop().toLowerCase();
    if (allowed.indexOf(ext) !== -1) addFile(file);
    else showToast('不支持的文件格式: ' + file.name, 'err');
  });
}

function addFile(file) {
  uploadedFiles.push(file);
  var ext = file.name.split('.').pop().toLowerCase();
  
  // .doc 格式特别提示
  if (ext === 'doc') {
    showToast('检测到.doc格式，正在尝试解析...', 'suc');
  }
  
  if (file.type.indexOf('image/') === 0) {
    var reader = new FileReader();
    reader.onload = function(e) {
      ipimg.src = e.target.result;
      ipimg.style.display = 'block';
      uploadedFileContents.push({ type: 'image', name: file.name, data: e.target.result });
    };
    reader.readAsDataURL(file);
  } else {
    uploadedFileContents.push({ type: 'pending', name: file.name, file: file });
  }
  renderFileTags();
}

function renderFileTags() {
  ft.innerHTML = uploadedFiles.map(function(f, i) {
    return '<span class="tx">' + f.name + '<span class="rx" onclick="removeFile(' + i + ')">×</span></span>';
  }).join('');
}

window.removeFile = function(i) {
  uploadedFiles.splice(i, 1);
  uploadedFileContents.splice(i, 1);
  if (uploadedFiles.length === 0) { ipimg.style.display = 'none'; ipimg.src = ''; }
  renderFileTags();
};

// 解析 PDF（保留段落结构，提高可读性）
async function extractPDF(file) {
  try {
    // 确保 pdf.js 已加载
    if (typeof pdfjsLib === 'undefined') {
      throw new Error('PDF.js 未加载，请刷新页面重试');
    }
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
    var ab = await file.arrayBuffer();
    console.log('[土豆AI] PDF文件大小: ' + ab.byteLength + ' bytes');
    var pdf = await pdfjsLib.getDocument({ data: ab }).promise;
    console.log('[土豆AI] PDF页数: ' + pdf.numPages);
    var allText = '';
    for (var i = 1; i <= pdf.numPages; i++) {
      var page = await pdf.getPage(i);
      var content = await page.getTextContent();
      var lastY = null;
      var pageText = '';
      content.items.forEach(function(item) {
        var y = Math.round(item.transform[5]);
        // 如果Y坐标变化大于5，认为是新行
        if (lastY !== null && Math.abs(y - lastY) > 5) {
          pageText += '\n';
        }
        pageText += item.str;
        lastY = y;
      });
      allText += '\n【第' + i + '页】\n' + pageText + '\n';
    }
    // 清理多余空行
    allText = allText.replace(/\n{3,}/g, '\n\n').trim();
    console.log('[土豆AI] PDF解析结果: ' + allText.length + ' 字符');
    return allText;
  } catch (e) {
    console.error('[土豆AI] PDF解析错误:', e);
    return '[PDF解析失败: ' + e.message + ']';
  }
}

// 解析 Word（支持 .doc 和 .docx）
async function extractWord(file) {
  try {
    // 确保 mammoth 已加载
    if (typeof mammoth === 'undefined') {
      throw new Error('mammoth.js 未加载，请刷新页面重试');
    }
    var ext = file.name.split('.').pop().toLowerCase();
    var ab = await file.arrayBuffer();
    console.log('[土豆AI] Word文件大小: ' + ab.byteLength + ' bytes, 格式: ' + ext);

    // mammoth 只支持 .docx，对于 .doc 需要提示用户
    if (ext === 'doc') {
      // 尝试用 mammoth 解析（有时也能成功）
      try {
        var result = await mammoth.extractRawText({ arrayBuffer: ab });
        if (result.value && result.value.length > 50) {
          console.log('[土豆AI] .doc格式解析成功: ' + result.value.length + ' 字符');
          return result.value;
        }
      } catch (e) {
        console.log('[土豆AI] .doc格式mammoth解析失败，尝试其他方式');
      }
      // .doc 格式无法解析，提示用户转换
      return '[提示：检测到.doc格式（旧版Word），mammoth.js只支持.docx格式。\n请将文档另存为.docx格式后重新上传，或将内容复制粘贴到需求描述框中。]';
    }

    // .docx 格式
    var result = await mammoth.extractRawText({ arrayBuffer: ab });
    var text = result.value || '';
    console.log('[土豆AI] Word解析结果: ' + text.length + ' 字符');
    if (text.length < 10) {
      // 尝试另一种方式
      var htmlResult = await mammoth.convertToHtml({ arrayBuffer: ab });
      text = htmlResult.value.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ');
      console.log('[土豆AI] Word HTML方式解析: ' + text.length + ' 字符');
    }
    return text;
  } catch (e) {
    console.error('[土豆AI] Word解析错误:', e);
    return '[Word解析失败: ' + e.message + '。建议将文档内容复制粘贴到需求描述框中。]';
  }
}

// 解析所有待处理文件
async function resolveAllFiles() {
  for (var i = 0; i < uploadedFileContents.length; i++) {
    var item = uploadedFileContents[i];
    if (item.type === 'pending') {
      var ext = item.file.name.split('.').pop().toLowerCase();
      if (ext === 'pdf') {
        lt.textContent = '正在解析PDF: ' + item.name;
        item.data = await extractPDF(item.file);
        item.type = 'text';
      } else if (ext === 'doc' || ext === 'docx') {
        lt.textContent = '正在解析Word: ' + item.name;
        item.data = await extractWord(item.file);
        item.type = 'text';
      }
    }
  }
}

// 生成按钮
genBtn.addEventListener('click', async function() {
  var apiKey = document.getElementById('apiKey').value.trim();
  var reqText = document.getElementById('reqText').value.trim();
  var provider = document.getElementById('aiProvider').value;
  var endpoint = document.getElementById('apiEndpoint').value.trim();

  if (!apiKey) { showToast('请先输入 API 密钥', 'err'); return; }
  if (!reqText && uploadedFiles.length === 0) { showToast('请输入需求描述或上传文件', 'err'); return; }

  ld.classList.add('active');
  genBtn.disabled = true;
  lt.textContent = '正在处理文件...';

  try {
    await resolveAllFiles();
    
    // 调试：显示解析结果
    var debugInfo = '文件解析结果：\n';
    uploadedFileContents.forEach(function(item) {
      var preview = (item.data || '').substring(0, 200);
      debugInfo += '【' + item.name + '】' + item.type + ' - ' + (item.data || '').length + '字\n' + preview + '...\n\n';
    });
    console.log(debugInfo);
    alert('文档解析完成！\n\n' + debugInfo + '\n点击确定继续生成用例...');
    
    lt.textContent = 'AI 正在分析并生成测试用例...';
    var cases = await callAI(reqText, provider, apiKey, endpoint);
    testCases = cases;
    renderResults(cases);
    showToast('成功生成 ' + cases.length + ' 条测试用例');
    // 切换到结果Tab
    document.querySelectorAll('.tab')[1].click();
  } catch (e) {
    showToast(e.message || '生成失败，请检查API Key', 'err');
  } finally {
    ld.classList.remove('active');
    genBtn.disabled = false;
    lt.textContent = '处理中...';
  }
});

// 调用 AI
async function callAI(reqText, provider, apiKey, endpoint) {
  // 构建文档内容
  var docParts = [];
  var extractedCount = 0;
  if (uploadedFileContents.length > 0) {
    uploadedFileContents.forEach(function(item) {
      if (item.type === 'text') {
        var contentLen = (item.data || '').length;
        console.log('[土豆AI] 文件 "' + item.name + '" 解析出 ' + contentLen + ' 字符');
        if (contentLen < 10) {
          console.warn('[土豆AI] 警告: "' + item.name + '" 内容为空，可能是扫描版PDF');
        }
        docParts.push('>>> 文件名：' + item.name + '（' + contentLen + '字）<<<\n' + item.data);
        extractedCount++;
      } else if (item.type === 'image') {
        docParts.push('>>> 图片：' + item.name + '（已作为图片附件传给你分析）<<<');
        extractedCount++;
      }
    });
  }
  if (reqText) {
    docParts.push('>>> 补充需求说明 <<<\n' + reqText);
  }

  var docContent = docParts.join('\n\n');
  var charCount = docContent.length;

  // 在界面上显示解析结果，让用户确认文档被读取了
  lt.textContent = '已提取 ' + extractedCount + ' 个文件内容（共' + charCount + '字），正在生成用例...';
  console.log('[土豆AI] 发送给AI的总内容: ' + charCount + ' 字符');

  var systemMsg = '你是一位拥有15年经验的资深测试架构师。\n'
    + '【最重要规则】用户会给你一份需求文档的完整内容，你必须仔细阅读这份文档中的每一个功能点，基于文档实际内容生成测试用例。\n'
    + '绝对禁止生成文档中没有提到的通用用例。每条用例必须来源于文档中的具体功能描述。';

  var prompt = '以下是我需要测试的需求文档完整内容，请仔细阅读后生成测试用例：\n\n'
    + '========== 开始文档 ==========\n'
    + docContent
    + '\n========== 结束文档 ==========\n\n'
    + '文档共' + charCount + '字。请确保覆盖文档中提到的每一个功能点。\n\n'
    + '请按照以下维度为每个功能生成测试用例：\n'
    + '① 正常流程 — 用户正常操作的完整路径\n'
    + '② 异常流程 — 输入错误、网络异常、非法操作\n'
    + '③ 边界值 — 最大值、最小值、空值、特殊字符\n'
    + '④ 数据校验 — 必填为空、格式错误、长度超限\n'
    + '⑤ 权限状态 — 不同角色/状态的权限差异\n\n'
    + '用例质量要求：\n'
    + '- 标题要具体：不要写"验证登录"，要写"输入已注册手机号13800138000和正确密码点击登录，验证跳转首页"\n'
    + '- 前置条件要完整：写明需要什么账号、什么测试数据\n'
    + '- 步骤要可执行：每步写清具体操作和输入值\n'
    + '- 预期结果要可验证：写具体的页面变化、提示文字、数据变化\n'
    + '- 优先级：P0=核心流程/资金/安全，P1=重要功能，P2=次要功能\n\n'
    + '只输出JSON数组，不要输出任何其他内容：\n'
    + '[{"id":"TC001","title":"具体标题","priority":"P0","type":"功能","precondition":"前置条件","steps":["步骤1","步骤2"],"expected":"预期结果"}]\n'
    + 'type可选：功能/接口/UI/边界';

  var headers = { 'Content-Type': 'application/json' };
  var body;
  var url;
  var resp;

  if (provider === 'deepseek') {
    headers['Authorization'] = 'Bearer ' + apiKey;
    url = endpoint || 'https://api.deepseek.com/v1/chat/completions';
    var messages = [
      { role: 'system', content: systemMsg },
      { role: 'user', content: [] }
    ];
    messages[1].content.push({ type: 'text', text: prompt });
    uploadedFileContents.forEach(function(item) {
      if (item.type === 'image') {
        messages[1].content.push({ type: 'image_url', image_url: { url: item.data } });
      }
    });
    if (messages[1].content.length === 1) {
      body = { model: 'deepseek-chat', messages: [{ role: 'system', content: systemMsg }, { role: 'user', content: prompt }], temperature: 0.3, max_tokens: 8192 };
    } else {
      body = { model: 'deepseek-chat', messages: messages, temperature: 0.3, max_tokens: 8192 };
    }
    resp = await fetch(url, { method: 'POST', headers: headers, body: JSON.stringify(body) });

  } else if (provider === 'openai') {
    headers['Authorization'] = 'Bearer ' + apiKey;
    url = endpoint || 'https://api.openai.com/v1/chat/completions';
    var msgs = [
      { role: 'system', content: systemMsg },
      { role: 'user', content: [] }
    ];
    msgs[1].content.push({ type: 'text', text: prompt });
    uploadedFileContents.forEach(function(item) {
      if (item.type === 'image') {
        msgs[1].content.push({ type: 'image_url', image_url: { url: item.data } });
      }
    });
    if (msgs[1].content.length === 1) {
      body = { model: 'gpt-4o', messages: [{ role: 'system', content: systemMsg }, { role: 'user', content: prompt }], temperature: 0.3, max_tokens: 16384 };
    } else {
      body = { model: 'gpt-4o', messages: msgs, temperature: 0.3, max_tokens: 16384 };
    }
    resp = await fetch(url, { method: 'POST', headers: headers, body: JSON.stringify(body) });

  } else if (provider === 'anthropic') {
    headers['x-api-key'] = apiKey;
    headers['anthropic-version'] = '2023-06-01';
    url = endpoint || 'https://api.anthropic.com/v1/messages';
    body = { model: 'claude-opus-4-5', max_tokens: 8192, system: systemMsg, messages: [{ role: 'user', content: prompt }] };
    resp = await fetch(url, { method: 'POST', headers: headers, body: JSON.stringify(body) });

  } else {
    // 自定义
    url = endpoint || 'http://localhost:11434/api/chat';
    body = { model: 'qwen2.5', messages: [{ role: 'user', content: prompt }], stream: false };
    resp = await fetch(url, { method: 'POST', headers: headers, body: JSON.stringify(body) });
  }

  if (!resp.ok) {
    var errText = await resp.text();
    throw new Error('API请求失败 (' + resp.status + '): ' + errText.substring(0, 200));
  }

  var data = await resp.json();
  var content;
  if (provider === 'anthropic') {
    content = data.content[0].text;
  } else if (provider === 'custom') {
    content = data.message ? data.message.content : data.choices[0].message.content;
  } else {
    content = data.choices[0].message.content;
  }

  // 提取JSON
  var jsonMatch = content.match(/\[[\s\S]*\]/);
  if (!jsonMatch) throw new Error('AI返回格式异常，无法解析JSON');

  var cases = JSON.parse(jsonMatch[0]);

  // 标准化类型字段
  return cases.map(function(c, idx) {
    var type = c.type || '功能';
    if (type.match(/功能|function|functional/i)) type = '功能';
    else if (type.match(/接口|api|interface/i)) type = '接口';
    else if (type.match(/UI|界面|交互/i)) type = 'UI';
    else if (type.match(/边界|boundary|异常|exception/i)) type = '边界';
    return {
      id: 'TC' + (idx + 1),
      title: c.title || '',
      priority: c.priority || 'P1',
      type: type,
      precondition: c.precondition || '',
      steps: Array.isArray(c.steps) ? c.steps : [],
      expected: c.expected || ''
    };
  });
}

// 渲染结果表格
function renderResults(cases) {
  rc.textContent = '(' + cases.length + '条)';
  if (!cases.length) {
    rs.innerHTML = '<div class="es"><div class="ei">❌</div><div>未生成任何测试用例</div></div>';
    ex.style.display = 'none';
    return;
  }
  var html = '<div class="tb-wrap"><table class="tb"><thead><tr>'
    + '<th>编号</th><th>用例标题</th><th>优先级</th><th>类型</th>'
    + '<th>前置条件</th><th>测试步骤</th><th>预期结果</th>'
    + '</tr></thead><tbody>';

  cases.forEach(function(c) {
    var typeClass = '';
    if (c.type === '接口') typeClass = 'api';
    else if (c.type === 'UI') typeClass = 'ui';
    else if (c.type === '边界') typeClass = 'bd';
    else typeClass = 'fn';

    var prioClass = (c.priority || 'P1').toLowerCase();
    var stepsHtml = '<ol>' + (c.steps || []).map(function(s) { return '<li>' + s + '</li>'; }).join('') + '</ol>';

    html += '<tr>'
      + '<td style="color:var(--primary);white-space:nowrap">' + c.id + '</td>'
      + '<td><b>' + c.title + '</b></td>'
      + '<td><span class="tag ' + prioClass + '">' + c.priority + '</span></td>'
      + '<td><span class="tag ' + typeClass + '">' + c.type + '</span></td>'
      + '<td>' + (c.precondition || '-') + '</td>'
      + '<td>' + stepsHtml + '</td>'
      + '<td>' + c.expected + '</td>'
      + '</tr>';
  });

  html += '</tbody></table></div>';
  rs.innerHTML = html;
  ex.style.display = 'flex';
}

// 导出 JSON
document.getElementById('exj').addEventListener('click', function() {
  if (!testCases.length) return;
  var blob = new Blob([JSON.stringify(testCases, null, 2)], { type: 'application/json' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = '测试用例.json';
  a.click();
  URL.revokeObjectURL(url);
  showToast('JSON 导出成功');
});

// 复制
document.getElementById('cp').addEventListener('click', function() {
  if (!testCases.length) return;
  navigator.clipboard.writeText(JSON.stringify(testCases, null, 2)).then(function() {
    showToast('已复制到剪贴板');
  });
});

// 导出 XMind
document.getElementById('exm').addEventListener('click', async function() {
  if (!testCases.length) return;
  try {
    if (!window.JSZip) {
      var script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js';
      document.head.appendChild(script);
      await new Promise(function(resolve) { script.onload = resolve; });
    }

    var zip = new JSZip();
    var timestamp = Date.now();

    // 按优先级分组
    var groups = { P0: [], P1: [], P2: [] };
    testCases.forEach(function(c) {
      var p = c.priority || 'P1';
      if (!groups[p]) groups[p] = [];
      groups[p].push(c);
    });

    var rootChildren = [];
    Object.keys(groups).forEach(function(p) {
      if (groups[p].length === 0) return;
      rootChildren.push({
        "id": p,
        "title": p + " (" + groups[p].length + "条)",
        "children": {
          "attached": groups[p].map(function(c, i) {
            return {
              "id": p + "_" + i,
              "title": c.id + ": " + c.title,
              "children": {
                "attached": [
                  { "id": p + "_" + i + "_pre", "title": "前置: " + (c.precondition || '无') },
                  { "id": p + "_" + i + "_steps", "title": "步骤: " + (c.steps || []).join(' → ') },
                  { "id": p + "_" + i + "_exp", "title": "预期: " + c.expected }
                ]
              }
            };
          })
        }
      });
    });

    // content.json - XMind 26.x 格式
    var contentJson = [{
      "id": "sheet1",
      "title": "测试用例",
      "rootTopic": {
        "id": "root",
        "title": "土豆AI用例 (" + testCases.length + "条)",
        "children": {
          "attached": rootChildren
        }
      }
    }];

    // content.xml - XMind 兼容格式
    var topicsXml = rootChildren.map(function(g) {
      var subTopics = (g.children.attached || []).map(function(tc) {
        var details = (tc.children.attached || []).map(function(d) {
          return '<topic id="' + d.id + '"><title>' + escapeXml(d.title) + '</title></topic>';
        }).join('');
        return '<topic id="' + tc.id + '"><title>' + escapeXml(tc.title) + '</title><children><topics type="attached">' + details + '</topics></children></topic>';
      }).join('');
      return '<topic id="' + g.id + '"><title>' + g.title + '</title><children><topics type="attached">' + subTopics + '</topics></children></topic>';
    }).join('');

    var contentXml = '<?xml version="1.0" encoding="UTF-8" standalone="no"?>' +
      '<xmap-content xmlns="urn:xmind:xmap:xmlns:content:2.0" xmlns:svg="http://www.w3.org/2000/svg" ' +
      'timestamp="' + timestamp + '" version="2.0">' +
      '<sheet id="sheet1" timestamp="' + timestamp + '">' +
      '<topic id="root" structure-class="org.xmind.ui.logic.right" timestamp="' + timestamp + '">' +
      '<title>土豆AI用例 (' + testCases.length + '条)</title>' +
      '<children><topics type="attached">' + topicsXml + '</topics></children>' +
      '</topic><title>测试用例</title></sheet></xmap-content>';

    // manifest.json
    var manifest = {
      "file-entries": {
        "content.json": {},
        "content.xml": {},
        "metadata.json": {}
      }
    };

    // metadata.json
    var metadata = {};

    zip.file('content.json', JSON.stringify(contentJson, null, 2));
    zip.file('content.xml', contentXml);
    zip.file('manifest.json', JSON.stringify(manifest, null, 2));
    zip.file('metadata.json', JSON.stringify(metadata));

    var blob = await zip.generateAsync({ type: 'blob' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = '测试用例.xmind';
    a.click();
    URL.revokeObjectURL(url);
    showToast('XMind 导出成功');
  } catch (e) {
    showToast('XMind 导出失败: ' + e.message, 'err');
  }
});

// XML 转义函数
function escapeXml(str) {
  return (str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
