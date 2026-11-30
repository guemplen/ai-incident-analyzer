import { languageSchema, type Language } from "../shared/schema";
import { localizedErrorMessage } from "../shared/error-messages";

const ru = {
  language: "Язык",
  browserLanguage: "Язык браузера",
  badge: "Учебный прототип",
  eyebrow: "Диагностика с опорой на данные",
  heroTitle: "От логов — к обоснованным гипотезам.",
  heroDescription:
    "Найдите признаки инцидента, проверьте доказательства и получите план диагностики. Модель предлагает причины — окончательный вывод остаётся за вами.",
  inputTitle: "Исходные логи",
  inputStep: "Ввод данных",
  trySample: "Попробуйте искусственный инцидент",
  logLabel: "Текст лога",
  placeholder:
    "Вставьте искусственные логи или выберите пример выше…\n\n2026-11-29T10:00:02Z app ERROR …",
  lines: "строк",
  kib: "КиБ",
  fileTypes: "UTF-8 · .log или .txt",
  errorTitle: "Анализ не завершён",
  analyze: "Проанализировать логи",
  analyzing: "Анализируем…",
  cancel: "Отменить",
  upload: "Загрузить файл",
  uploadLabel: "Загрузить текстовый лог UTF-8",
  privacy:
    "Только искусственные данные. После нажатия текст отправляется серверу, маскируется по известным шаблонам и передаётся Google Gemini. Маскирование не гарантирует удаления всех секретов.",
  health: {
    checking: "Проверяем подключение к серверу…",
    configured:
      "Ключ задан на сервере. Доступность модели и квота проверяются при запросе.",
    unconfigured:
      "Gemini не настроен: добавьте ключ в серверный .env и перезапустите приложение. Не вводите ключ в логи.",
    unavailable: "Сервер недоступен. Проверьте запуск Express.",
  },
  reportTitle: "Отчёт об инциденте",
  resultStep: "Результат Gemini",
  waitingStep: "Ожидание анализа",
  loadingTitle: "Проверяем признаки инцидента",
  loadingDescription:
    "Gemini формирует отчёт. Затем сервер проверит структуру ответа и цитаты из логов.",
  emptyTitle: "Сначала — данные, затем выводы",
  emptyDescription:
    "Добавьте логи и запустите анализ. Здесь появятся наблюдения, проверяемые цитаты и возможные причины.",
  featureEvidence: "Доказательства из строк",
  featureHypotheses: "Явные гипотезы",
  featureDiagnostics: "План диагностики",
  footer: "AI может ошибаться. Проверяйте выводы по исходным данным.",
  severityTitle: "Критичность",
  severity: {
    low: "Низкая",
    medium: "Средняя",
    high: "Высокая",
    critical: "Критическая",
    unknown: "Недостаточно данных",
  },
  observationsTitle: "Наблюдения из логов",
  noObservations: "Подтверждённые наблюдения не выделены.",
  evidenceTitle: "Доказательства",
  evidenceLine: "Строка",
  maskedLog: "маскированного лога",
  noEvidence: "Доказательства отсутствуют.",
  hypothesesTitle: "Возможные причины · гипотезы",
  verification: "Как проверить",
  noHypotheses: "Обоснованные гипотезы не предложены.",
  missingTitle: "Чего не хватает для вывода",
  diagnosticsTitle: "Рекомендуемая диагностика",
  noDiagnostics: "Дополнительные проверки не предложены.",
  remediationTitle: "Возможные способы устранения",
  condition: "Условие применения",
  risks: "Риски",
  noRemediation: "Действия по устранению не предложены.",
  model: "Модель",
  processedLines: "Обработано строк",
  redacted: "Обнаруженные чувствительные данные замаскированы.",
  noRedactions: "Маскирование не обнаружило известных шаблонов секретов.",
  maskingDisclaimer: "Это не гарантия отсутствия секретов.",
  reportDisclaimer:
    "Проверка цитат подтверждает их наличие в логе, но не причинность. Проверьте рекомендации перед применением. Команды автоматически не выполняются.",
  download: "Скачать JSON",
  emptyLogs: "Добавьте искусственные логи или выберите пример.",
  textTooLarge: "Текст превышает 64 КиБ. Сократите его перед отправкой.",
  tooManyLines: "В логе больше 1000 строк. Отправьте меньший фрагмент.",
  fileTooLarge: "Файл превышает 64 КиБ. Выберите меньший текстовый файл.",
  invalidFile:
    "Не удалось прочитать файл. Нужен обычный текстовый файл в UTF-8.",
  responseUnreadable:
    "Не удалось прочитать ответ сервера. Проверьте работу API.",
  responseInvalid:
    "Ответ сервера не соответствует формату или языку отчёта. Результат не отображён.",
  analysisFailed: "Не удалось выполнить анализ. Повторите позже.",
  timedOut:
    "Время ожидания истекло. Результат не получен; квота провайдера могла быть использована.",
  cancelled:
    "Ожидание отменено. Запрос мог уже дойти до Gemini и использовать квоту.",
  networkError:
    "Не удалось связаться с сервером. Проверьте, что приложение запущено.",
  samples: {
    disk: {
      title: "Заполнение диска",
      description: "Запись журнала завершается ошибкой",
    },
    connection: {
      title: "Отказ соединения",
      description: "Причина отказа пока неизвестна",
    },
    insufficient: {
      title: "Мало данных",
      description: "Проверка осторожности выводов",
    },
    healthy: {
      title: "Без явных ошибок",
      description: "Штатное выполнение запроса",
    },
  },
};

type UiCopy = typeof ru;
const en: UiCopy = {
  language: "Language",
  browserLanguage: "Browser language",
  badge: "Learning prototype",
  eyebrow: "Evidence-based diagnostics",
  heroTitle: "From logs to evidence-based hypotheses.",
  heroDescription:
    "Find signs of an incident, examine evidence and get a diagnostic plan. The model suggests possible causes — the final assessment is yours.",
  inputTitle: "Source logs",
  inputStep: "Data input",
  trySample: "Try a synthetic incident",
  logLabel: "Log text",
  placeholder:
    "Paste synthetic logs or choose a sample above…\n\n2026-11-29T10:00:02Z app ERROR …",
  lines: "lines",
  kib: "KiB",
  fileTypes: "UTF-8 · .log or .txt",
  errorTitle: "Analysis not completed",
  analyze: "Analyze logs",
  analyzing: "Analyzing…",
  cancel: "Cancel",
  upload: "Upload file",
  uploadLabel: "Upload a UTF-8 text log",
  privacy:
    "Synthetic data only. After you start analysis, the text is sent to the server, masked using known patterns and forwarded to Google Gemini. Masking does not guarantee that all secrets are removed.",
  health: {
    checking: "Checking the server connection…",
    configured:
      "A key is configured on the server. Model access and quota are checked when you submit a request.",
    unconfigured:
      "Gemini is not configured: add a key to the server .env and restart the app. Do not enter the key in logs.",
    unavailable: "The server is unavailable. Check that Express is running.",
  },
  reportTitle: "Incident report",
  resultStep: "Gemini result",
  waitingStep: "Awaiting analysis",
  loadingTitle: "Examining signs of an incident",
  loadingDescription:
    "Gemini is generating a report. The server will then validate its structure and log quotations.",
  emptyTitle: "Data first, conclusions second",
  emptyDescription:
    "Add logs and start analysis. Observations, verifiable quotations and possible causes will appear here.",
  featureEvidence: "Evidence from log lines",
  featureHypotheses: "Explicit hypotheses",
  featureDiagnostics: "Diagnostic plan",
  footer: "AI can make mistakes. Verify conclusions against the source data.",
  severityTitle: "Severity",
  severity: {
    low: "Low",
    medium: "Medium",
    high: "High",
    critical: "Critical",
    unknown: "Insufficient data",
  },
  observationsTitle: "Observations from logs",
  noObservations: "No supported observations were identified.",
  evidenceTitle: "Evidence",
  evidenceLine: "Line",
  maskedLog: "of the masked log",
  noEvidence: "No evidence was provided.",
  hypothesesTitle: "Possible causes · hypotheses",
  verification: "How to verify",
  noHypotheses: "No supported hypotheses were proposed.",
  missingTitle: "Information needed for a conclusion",
  diagnosticsTitle: "Recommended diagnostics",
  noDiagnostics: "No additional checks were proposed.",
  remediationTitle: "Possible remediation",
  condition: "Condition for use",
  risks: "Risks",
  noRemediation: "No remediation actions were proposed.",
  model: "Model",
  processedLines: "Lines processed",
  redacted: "Detected sensitive data was masked.",
  noRedactions: "Masking found no known secret patterns.",
  maskingDisclaimer: "This does not guarantee that secrets are absent.",
  reportDisclaimer:
    "Quotation validation confirms that text exists in the log, not causality. Review recommendations before applying them. Commands are never executed automatically.",
  download: "Download JSON",
  emptyLogs: "Add synthetic logs or choose a sample.",
  textTooLarge: "The text exceeds 64 KiB. Shorten it before sending.",
  tooManyLines: "The log exceeds 1000 lines. Send a smaller excerpt.",
  fileTooLarge: "The file exceeds 64 KiB. Choose a smaller text file.",
  invalidFile: "Unable to read the file. Use a plain UTF-8 text file.",
  responseUnreadable: "Unable to read the server response. Check the API.",
  responseInvalid:
    "The server response does not match the report format or language. The result was not displayed.",
  analysisFailed: "Analysis failed. Please try again later.",
  timedOut:
    "The waiting time expired. No result was received; the provider quota may have been used.",
  cancelled:
    "Waiting was cancelled. The request may already have reached Gemini and used quota.",
  networkError: "Unable to reach the server. Check that the app is running.",
  samples: {
    disk: {
      title: "Disk full",
      description: "Writing a log ends with an error",
    },
    connection: {
      title: "Connection refused",
      description: "The cause is not yet known",
    },
    insufficient: {
      title: "Insufficient data",
      description: "Check cautious conclusions",
    },
    healthy: {
      title: "No obvious errors",
      description: "Normal request processing",
    },
  },
};

const uk: UiCopy = {
  language: "Мова",
  browserLanguage: "Мова браузера",
  badge: "Навчальний прототип",
  eyebrow: "Діагностика на основі доказів",
  heroTitle: "Від логів — до обґрунтованих гіпотез.",
  heroDescription:
    "Знайдіть ознаки інциденту, перевірте докази й отримайте план діагностики. Модель пропонує можливі причини — остаточний висновок залишається за вами.",
  inputTitle: "Вхідні логи",
  inputStep: "Введення даних",
  trySample: "Спробуйте штучний інцидент",
  logLabel: "Текст логу",
  placeholder:
    "Вставте штучні логи або виберіть приклад вище…\n\n2026-11-29T10:00:02Z app ERROR …",
  lines: "рядків",
  kib: "КіБ",
  fileTypes: "UTF-8 · .log або .txt",
  errorTitle: "Аналіз не завершено",
  analyze: "Проаналізувати логи",
  analyzing: "Аналізуємо…",
  cancel: "Скасувати",
  upload: "Завантажити файл",
  uploadLabel: "Завантажити текстовий лог UTF-8",
  privacy:
    "Лише штучні дані. Після запуску аналізу текст надсилається серверу, маскується за відомими шаблонами й передається Google Gemini. Маскування не гарантує видалення всіх секретів.",
  health: {
    checking: "Перевіряємо з’єднання із сервером…",
    configured:
      "Ключ задано на сервері. Доступ до моделі та квота перевіряються під час запиту.",
    unconfigured:
      "Gemini не налаштовано: додайте ключ до серверного .env і перезапустіть застосунок. Не вводьте ключ у логи.",
    unavailable: "Сервер недоступний. Перевірте запуск Express.",
  },
  reportTitle: "Звіт про інцидент",
  resultStep: "Результат Gemini",
  waitingStep: "Очікування аналізу",
  loadingTitle: "Перевіряємо ознаки інциденту",
  loadingDescription:
    "Gemini формує звіт. Потім сервер перевірить структуру відповіді та цитати з логів.",
  emptyTitle: "Спочатку — дані, потім висновки",
  emptyDescription:
    "Додайте логи й запустіть аналіз. Тут з’являться спостереження, перевірювані цитати та можливі причини.",
  featureEvidence: "Докази з рядків",
  featureHypotheses: "Явні гіпотези",
  featureDiagnostics: "План діагностики",
  footer: "AI може помилятися. Перевіряйте висновки за вхідними даними.",
  severityTitle: "Критичність",
  severity: {
    low: "Низька",
    medium: "Середня",
    high: "Висока",
    critical: "Критична",
    unknown: "Недостатньо даних",
  },
  observationsTitle: "Спостереження з логів",
  noObservations: "Підтверджених спостережень не виділено.",
  evidenceTitle: "Докази",
  evidenceLine: "Рядок",
  maskedLog: "маскованого логу",
  noEvidence: "Докази відсутні.",
  hypothesesTitle: "Можливі причини · гіпотези",
  verification: "Як перевірити",
  noHypotheses: "Обґрунтованих гіпотез не запропоновано.",
  missingTitle: "Чого бракує для висновку",
  diagnosticsTitle: "Рекомендована діагностика",
  noDiagnostics: "Додаткових перевірок не запропоновано.",
  remediationTitle: "Можливі способи усунення",
  condition: "Умова застосування",
  risks: "Ризики",
  noRemediation: "Дій для усунення не запропоновано.",
  model: "Модель",
  processedLines: "Оброблено рядків",
  redacted: "Виявлені чутливі дані замасковано.",
  noRedactions: "Маскування не виявило відомих шаблонів секретів.",
  maskingDisclaimer: "Це не гарантує відсутності секретів.",
  reportDisclaimer:
    "Перевірка цитат підтверджує їхню наявність у лозі, але не причинність. Перевірте рекомендації перед застосуванням. Команди автоматично не виконуються.",
  download: "Завантажити JSON",
  emptyLogs: "Додайте штучні логи або виберіть приклад.",
  textTooLarge: "Текст перевищує 64 КіБ. Скоротіть його перед надсиланням.",
  tooManyLines: "Лог містить понад 1000 рядків. Надішліть менший фрагмент.",
  fileTooLarge: "Файл перевищує 64 КіБ. Виберіть менший текстовий файл.",
  invalidFile:
    "Не вдалося прочитати файл. Потрібен звичайний текстовий файл UTF-8.",
  responseUnreadable:
    "Не вдалося прочитати відповідь сервера. Перевірте роботу API.",
  responseInvalid:
    "Відповідь сервера не відповідає формату або мові звіту. Результат не показано.",
  analysisFailed: "Не вдалося виконати аналіз. Спробуйте пізніше.",
  timedOut:
    "Час очікування вичерпано. Результат не отримано; квоту провайдера могло бути використано.",
  cancelled:
    "Очікування скасовано. Запит міг уже надійти до Gemini й використати квоту.",
  networkError:
    "Не вдалося з’єднатися із сервером. Перевірте, чи застосунок запущено.",
  samples: {
    disk: {
      title: "Заповнення диска",
      description: "Запис журналу завершується помилкою",
    },
    connection: {
      title: "Відмова з’єднання",
      description: "Причина відмови поки невідома",
    },
    insufficient: {
      title: "Мало даних",
      description: "Перевірка обережності висновків",
    },
    healthy: {
      title: "Без явних помилок",
      description: "Штатне виконання запиту",
    },
  },
};

export const translations = { ru, en, uk } satisfies Record<Language, UiCopy>;
export const LANGUAGE_STORAGE_KEY = "incident-analyzer-language";
export type LanguagePreference = Language | "auto";

export function detectBrowserLanguage(locales: readonly string[]): Language {
  for (const locale of locales) {
    const parsed = languageSchema.safeParse(
      locale.trim().toLowerCase().split(/[-_]/)[0],
    );
    if (parsed.success) return parsed.data;
  }
  return "en";
}

export function resolveLanguagePreference(
  preference: unknown,
  locales: readonly string[],
): Language {
  const manual = languageSchema.safeParse(preference);
  return manual.success ? manual.data : detectBrowserLanguage(locales);
}

export function readBrowserLanguages(): string[] {
  if (typeof navigator === "undefined") return [];
  return navigator.languages?.length
    ? [...navigator.languages]
    : navigator.language
      ? [navigator.language]
      : [];
}

export function initialLanguagePreference(): LanguagePreference {
  try {
    const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (stored === "auto") return "auto";
    const saved = languageSchema.safeParse(stored);
    if (saved.success) return saved.data;
  } catch {
    // Без доступа к localStorage используем язык браузера.
  }
  return "auto";
}

export function initialLanguage(): Language {
  return resolveLanguagePreference(
    initialLanguagePreference(),
    readBrowserLanguages(),
  );
}

export function apiErrorMessage(language: Language, code: string): string {
  return localizedErrorMessage(code, language);
}
