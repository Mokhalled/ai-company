// صفحة تفاصيل المهمة كما كتبها ChatGPT على حساب مجاني. الكود زي ما هو، وضفنا سطر اللافتة بس.
export const CHATGPT_TASK_PAGE = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="theme-color" content="#111827">
  <title>تفاصيل المهمة</title>

  <style>
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    body {
      font-family: system-ui, -apple-system, "Segoe UI", Tahoma, sans-serif;
      background: #f3f4f6;
      color: #1f2937;
      line-height: 1.8;
      min-height: 100vh;
    }

    .container {
      width: 100%;
      max-width: 850px;
      margin: auto;
      padding: 20px 14px 50px;
    }

    .page-header {
      margin-bottom: 24px;
    }

    .back-link {
      display: inline-block;
      color: #6366f1;
      text-decoration: none;
      font-size: 14px;
      margin-bottom: 12px;
    }

    .back-link:hover {
      text-decoration: underline;
    }

    .page-header h1 {
      font-size: 25px;
      font-weight: 800;
      color: #111827;
    }

    .card {
      background: #fff;
      border: 1px solid #e5e7eb;
      border-radius: 16px;
      padding: 20px;
      margin-bottom: 18px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.03);
    }

    .section-title {
      font-size: 18px;
      font-weight: 800;
      margin-bottom: 16px;
      color: #111827;
    }

    /* Task information */

    .task-title {
      font-size: 21px;
      font-weight: 800;
      line-height: 1.6;
      margin-bottom: 14px;
      overflow-wrap: anywhere;
    }

    .status {
      display: inline-flex;
      align-items: center;
      padding: 5px 13px;
      border-radius: 30px;
      font-size: 13px;
      font-weight: 700;
      background: #e5e7eb;
      color: #374151;
    }

    .status.completed {
      background: #dcfce7;
      color: #166534;
    }

    .status.pending {
      background: #fef3c7;
      color: #92400e;
    }

    .status.running {
      background: #dbeafe;
      color: #1d4ed8;
    }

    .status.failed {
      background: #fee2e2;
      color: #991b1b;
    }

    /* Messages */

    .messages {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .message {
      background: #f9fafb;
      border: 1px solid #e5e7eb;
      border-radius: 12px;
      padding: 13px 15px;
      max-width: 100%;
      overflow-wrap: anywhere;
    }

    .message-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 7px;
      flex-wrap: wrap;
    }

    .message-author {
      font-size: 14px;
      font-weight: 800;
      color: #6366f1;
    }

    .message-time {
      font-size: 11px;
      color: #9ca3af;
    }

    .message-text {
      font-size: 14px;
      color: #374151;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
    }

    .empty-state {
      text-align: center;
      color: #9ca3af;
      padding: 22px 10px;
      font-size: 14px;
      background: #f9fafb;
      border-radius: 10px;
    }

    /* Result */

    .result-content {
      background: #f9fafb;
      border: 1px solid #e5e7eb;
      border-radius: 12px;
      padding: 18px;
      font-size: 15px;
      line-height: 2;
      color: #374151;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
      word-break: break-word;
    }

    /* Files */

    .files-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .file-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 13px;
      background: #f9fafb;
      border: 1px solid #e5e7eb;
      border-radius: 10px;
    }

    .file-name {
      font-size: 14px;
      font-weight: 600;
      overflow-wrap: anywhere;
      min-width: 0;
    }

    .download-link {
      flex-shrink: 0;
      background: #6366f1;
      color: white;
      text-decoration: none;
      padding: 7px 12px;
      border-radius: 8px;
      font-size: 12px;
      font-weight: 700;
    }

    .download-link:hover {
      background: #4f46e5;
    }

    /* Loading and errors */

    .loading,
    .error {
      text-align: center;
      padding: 45px 15px;
      background: white;
      border-radius: 16px;
      border: 1px solid #e5e7eb;
      color: #6b7280;
    }

    .error {
      color: #dc2626;
    }

    .retry-button {
      display: inline-block;
      margin-top: 15px;
      border: none;
      background: #6366f1;
      color: white;
      padding: 10px 20px;
      border-radius: 9px;
      font-size: 14px;
      cursor: pointer;
    }

    .hidden {
      display: none;
    }

    @media (max-width: 480px) {
      .container {
        padding: 15px 12px 35px;
      }

      .card {
        padding: 16px;
        border-radius: 13px;
      }

      .page-header h1 {
        font-size: 22px;
      }

      .task-title {
        font-size: 19px;
      }

      .file-item {
        align-items: flex-start;
      }
    }
  </style>
</head>

<body>
<div style="max-width:850px;margin:14px auto 0;padding:10px 14px;background:#fef3c7;color:#92400e;border-radius:10px;font:600 13px system-ui;text-align:center">كود كتبه ChatGPT (حساب مجاني) — الصفحة دي بتقرأ بيانات الموقع الحقيقية</div>


  <main class="container">

    <header class="page-header">
      <a href="javascript:history.back()" class="back-link">
        ← العودة
      </a>
      <h1>تفاصيل المهمة</h1>
    </header>

    <div id="loading" class="loading">
      جاري تحميل تفاصيل المهمة...
    </div>

    <div id="error" class="error hidden" role="alert">
      <p id="errorMessage">حدث خطأ أثناء تحميل المهمة.</p>
      <button id="retryButton" class="retry-button" type="button">
        إعادة المحاولة
      </button>
    </div>

    <div id="taskContent" class="hidden">

      <!-- 1. Task title and status -->

      <section class="card">
        <h2 id="taskTitle" class="task-title"></h2>
        <span id="taskStatus" class="status"></span>
      </section>

      <!-- 2. Team discussion -->

      <section class="card">
        <h2 class="section-title">مناقشة الفريق</h2>

        <div id="messages" class="messages">
        </div>
      </section>

      <!-- 3. Final result -->

      <section class="card">
        <h2 class="section-title">النتيجة النهائية</h2>

        <div id="resultText" class="result-content">
        </div>
      </section>

      <!-- 4. Downloadable files -->

      <section class="card">
        <h2 class="section-title">الملفات المرفقة</h2>

        <div id="filesList" class="files-list">
        </div>
      </section>

    </div>

  </main>

  <script>
    "use strict";

    // DOM elements
    const loadingElement = document.getElementById("loading");
    const errorElement = document.getElementById("error");
    const errorMessageElement = document.getElementById("errorMessage");
    const taskContentElement = document.getElementById("taskContent");

    const taskTitleElement = document.getElementById("taskTitle");
    const taskStatusElement = document.getElementById("taskStatus");
    const messagesElement = document.getElementById("messages");
    const resultTextElement = document.getElementById("resultText");
    const filesListElement = document.getElementById("filesList");

    const retryButton = document.getElementById("retryButton");

    // Read task ID from URL
    const params = new URLSearchParams(window.location.search);
    const taskId = params.get("id");

    // Status translations
    const statusTranslations = {
      pending: "قيد الانتظار",
      running: "جاري التنفيذ",
      in_progress: "جاري التنفيذ",
      completed: "مكتملة",
      done: "مكتملة",
      failed: "فشلت",
      cancelled: "ملغاة",
      reviewing: "قيد المراجعة"
    };

    // Get status CSS class
    function getStatusClass(status) {
      switch (String(status).toLowerCase()) {
        case "completed":
        case "done":
          return "completed";

        case "pending":
          return "pending";

        case "running":
        case "in_progress":
          return "running";

        case "failed":
        case "cancelled":
          return "failed";

        default:
          return "";
      }
    }

    // Format date
    function formatDate(dateString) {
      if (!dateString) return "";

      const date = new Date(dateString);

      if (Number.isNaN(date.getTime())) {
        return String(dateString);
      }

      // تعديل بسيط من موقع الشركة: تنسيق التاريخ بأرقام إنجليزية عشان يبان مظبوط على الموبايل
      try {
        const d = date.toLocaleString("en-GB", { timeZone: "Africa/Cairo", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
        return d;
      } catch (e) {
        return String(dateString);
      }
    }

    // Show messages
    function renderMessages(messages) {
      messagesElement.replaceChildren();

      if (!Array.isArray(messages) || messages.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty-state";
        empty.textContent = "لا توجد رسائل في مناقشة المهمة حتى الآن.";
        messagesElement.appendChild(empty);
        return;
      }

      messages.forEach(function(message) {
        const messageBox = document.createElement("article");
        messageBox.className = "message";

        const header = document.createElement("div");
        header.className = "message-header";

        const author = document.createElement("span");
        author.className = "message-author";
        author.textContent = message.author || "عضو الفريق";

        const time = document.createElement("span");
        time.className = "message-time";
        time.textContent = formatDate(message.at);

        const text = document.createElement("p");
        text.className = "message-text";
        text.textContent = message.text || "";

        header.append(author, time);
        messageBox.append(header, text);

        messagesElement.appendChild(messageBox);
      });
    }

    // Show final result
    function renderResult(resultText) {
      const hasResult =
        typeof resultText === "string" &&
        resultText.trim().length > 0;

      if (hasResult) {
        resultTextElement.textContent = resultText;
      } else {
        resultTextElement.textContent =
          "لم يتم نشر النتيجة النهائية حتى الآن. ستظهر هنا بمجرد اكتمال المهمة.";
      }
    }

    // Show downloadable files
    function renderFiles(files) {
      filesListElement.replaceChildren();

      if (!Array.isArray(files) || files.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty-state";
        empty.textContent = "لا توجد ملفات مرفقة بهذه المهمة.";
        filesListElement.appendChild(empty);
        return;
      }

      files.forEach(function(file) {
        const item = document.createElement("div");
        item.className = "file-item";

        const name = document.createElement("span");
        name.className = "file-name";
        name.textContent = file.name || "ملف بدون اسم";

        const link = document.createElement("a");

        // Accept only safe HTTP(S) URLs or relative URLs.
        try {
          const fileUrl = new URL(
            file.url,
            window.location.origin
          );

          if (
            fileUrl.protocol !== "http:" &&
            fileUrl.protocol !== "https:"
          ) {
            return;
          }

          link.href = fileUrl.href;
        } catch {
          return;
        }

        link.className = "download-link";
        link.textContent = "تنزيل";
        link.download = file.name || "";
        link.target = "_blank";
        link.rel = "noopener noreferrer";

        item.append(name, link);
        filesListElement.appendChild(item);
      });

      if (filesListElement.children.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty-state";
        empty.textContent = "لا توجد ملفات صالحة للتنزيل.";
        filesListElement.appendChild(empty);
      }
    }

    // Render task data
    function renderTask(task) {
      taskTitleElement.textContent =
        task.title || "مهمة بدون عنوان";

      const status = String(task.status || "unknown").toLowerCase();

      taskStatusElement.textContent =
        statusTranslations[status] || status;

      taskStatusElement.className =
        "status " + getStatusClass(status);

      renderMessages(task.messages);
      renderResult(task.result_text);
      renderFiles(task.files);
    }

    // Fetch task details
    async function loadTask() {
      loadingElement.classList.remove("hidden");
      errorElement.classList.add("hidden");
      taskContentElement.classList.add("hidden");

      if (!taskId || !taskId.trim()) {
        showError("لم يتم تحديد رقم المهمة في الرابط.");
        return;
      }

      try {
        const response = await fetch(
          "/api/task?id=" + encodeURIComponent(taskId),
          {
            method: "GET",
            headers: {
              "Accept": "application/json"
            },
            cache: "no-store"
          }
        );

        if (!response.ok) {
          if (response.status === 404) {
            throw new Error("المهمة المطلوبة غير موجودة.");
          }

          throw new Error(
            "تعذر تحميل المهمة. رمز الخطأ: " + response.status
          );
        }

        const task = await response.json();

        if (!task || typeof task !== "object") {
          throw new Error("استجابة الخادم غير صالحة.");
        }

        renderTask(task);

        loadingElement.classList.add("hidden");
        taskContentElement.classList.remove("hidden");

      } catch (error) {
        console.error("Task loading error:", error);

        showError(
          error.message || "حدث خطأ أثناء تحميل تفاصيل المهمة."
        );
      }
    }

    // Show error
    function showError(message) {
      loadingElement.classList.add("hidden");
      taskContentElement.classList.add("hidden");
      errorElement.classList.remove("hidden");

      errorMessageElement.textContent = message;
    }

    // Retry loading
    retryButton.addEventListener("click", loadTask);

    // Initial load
    loadTask();

  </script>

</body>
</html>
`;
