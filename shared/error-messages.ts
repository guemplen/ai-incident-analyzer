import type { Language } from "./schema.js";

const ru = {
  HOST_FORBIDDEN: "Сервер доступен только через localhost.",
  ORIGIN_FORBIDDEN: "Недопустимый источник запроса.",
  UNSUPPORTED_MEDIA_TYPE: "Используйте application/json.",
  INVALID_INPUT:
    "Ожидается JSON со строковым полем logs и необязательным language: ru, en или uk.",
  EMPTY_LOGS: "Введите непустые логи.",
  LOGS_TOO_LARGE: "Логи превышают 64 КиБ.",
  TOO_MANY_LINES: "Допускается не более 1000 строк.",
  INVALID_LOGS: "Двоичные данные не поддерживаются. Используйте UTF-8 текст.",
  API_KEY_MISSING:
    "Gemini не настроен. Добавьте GEMINI_API_KEY в серверный .env и перезапустите сервер.",
  RATE_LIMIT: "Достигнут локальный лимит запросов. Подождите перед повтором.",
  ANALYSIS_IN_PROGRESS: "Предыдущий анализ ещё выполняется.",
  PROVIDER_TIMEOUT: "Gemini не ответил вовремя. Повторите запрос позже.",
  INVALID_PROVIDER_RESPONSE: "Ответ Gemini не соответствует формату отчёта.",
  INVALID_EVIDENCE:
    "Ответ модели содержит неподтверждённые цитаты или ссылки. Попробуйте уточнить логи.",
  NOT_FOUND: "API-маршрут не найден.",
  BODY_TOO_LARGE: "Тело запроса слишком велико.",
  INVALID_JSON: "Некорректный JSON.",
  INTERNAL_ERROR: "Внутренняя ошибка сервера.",
  PROVIDER_RATE_LIMIT:
    "Достигнута квота Gemini. Подождите и проверьте лимиты аккаунта.",
  PROVIDER_AUTH:
    "Gemini отклонил запрос. Проверьте серверный ключ и доступ к модели.",
  PROVIDER_REQUEST_INVALID:
    "Gemini отклонил формат запроса. Проверьте совместимость модели и схемы отчёта.",
  MODEL_UNAVAILABLE:
    "Модель Gemini недоступна. Проверьте GEMINI_MODEL на сервере.",
  PROVIDER_UNAVAILABLE:
    "Не удалось получить ответ Gemini. Проверьте соединение и повторите позже.",
  EMPTY_PROVIDER_RESPONSE:
    "Gemini не вернул отчёт. Возможна блокировка ответа или нехватка данных.",
};

type ErrorCode = keyof typeof ru;

const en: Record<ErrorCode, string> = {
  HOST_FORBIDDEN: "The server is available only through localhost.",
  ORIGIN_FORBIDDEN: "The request origin is not allowed.",
  UNSUPPORTED_MEDIA_TYPE: "Use application/json.",
  INVALID_INPUT:
    "Expected JSON with a string logs field and optional language: ru, en or uk.",
  EMPTY_LOGS: "Enter non-empty logs.",
  LOGS_TOO_LARGE: "Logs exceed 64 KiB.",
  TOO_MANY_LINES: "No more than 1000 lines are allowed.",
  INVALID_LOGS: "Binary data is not supported. Use UTF-8 text.",
  API_KEY_MISSING:
    "Gemini is not configured. Add GEMINI_API_KEY to the server .env and restart the server.",
  RATE_LIMIT: "The local request limit has been reached. Wait before retrying.",
  ANALYSIS_IN_PROGRESS: "The previous analysis is still running.",
  PROVIDER_TIMEOUT: "Gemini did not respond in time. Try again later.",
  INVALID_PROVIDER_RESPONSE:
    "The Gemini response does not match the report format.",
  INVALID_EVIDENCE:
    "The model response contains unverified quotations or references. Try clarifying the logs.",
  NOT_FOUND: "The API route was not found.",
  BODY_TOO_LARGE: "The request body is too large.",
  INVALID_JSON: "Invalid JSON.",
  INTERNAL_ERROR: "Internal server error.",
  PROVIDER_RATE_LIMIT:
    "The Gemini quota has been reached. Wait and check your account limits.",
  PROVIDER_AUTH:
    "Gemini rejected the request. Check the server API key and model access.",
  PROVIDER_REQUEST_INVALID:
    "Gemini rejected the request format. Check model and report schema compatibility.",
  MODEL_UNAVAILABLE:
    "The Gemini model is unavailable. Check GEMINI_MODEL on the server.",
  PROVIDER_UNAVAILABLE:
    "Could not get a Gemini response. Check the connection and try again later.",
  EMPTY_PROVIDER_RESPONSE:
    "Gemini did not return a report. The response may have been blocked or the data may be insufficient.",
};

const uk: Record<ErrorCode, string> = {
  HOST_FORBIDDEN: "Сервер доступний лише через localhost.",
  ORIGIN_FORBIDDEN: "Джерело запиту не дозволене.",
  UNSUPPORTED_MEDIA_TYPE: "Використовуйте application/json.",
  INVALID_INPUT:
    "Очікується JSON із текстовим полем logs та необов’язковим language: ru, en або uk.",
  EMPTY_LOGS: "Введіть непорожні логи.",
  LOGS_TOO_LARGE: "Логи перевищують 64 КіБ.",
  TOO_MANY_LINES: "Дозволено не більше ніж 1000 рядків.",
  INVALID_LOGS: "Двійкові дані не підтримуються. Використовуйте текст UTF-8.",
  API_KEY_MISSING:
    "Gemini не налаштовано. Додайте GEMINI_API_KEY до серверного .env і перезапустіть сервер.",
  RATE_LIMIT:
    "Досягнуто локального ліміту запитів. Зачекайте перед повторною спробою.",
  ANALYSIS_IN_PROGRESS: "Попередній аналіз ще виконується.",
  PROVIDER_TIMEOUT: "Gemini не відповів вчасно. Спробуйте пізніше.",
  INVALID_PROVIDER_RESPONSE: "Відповідь Gemini не відповідає формату звіту.",
  INVALID_EVIDENCE:
    "Відповідь моделі містить непідтверджені цитати або посилання. Спробуйте уточнити логи.",
  NOT_FOUND: "Маршрут API не знайдено.",
  BODY_TOO_LARGE: "Тіло запиту завелике.",
  INVALID_JSON: "Некоректний JSON.",
  INTERNAL_ERROR: "Внутрішня помилка сервера.",
  PROVIDER_RATE_LIMIT:
    "Досягнуто квоти Gemini. Зачекайте та перевірте ліміти облікового запису.",
  PROVIDER_AUTH:
    "Gemini відхилив запит. Перевірте серверний ключ API та доступ до моделі.",
  PROVIDER_REQUEST_INVALID:
    "Gemini відхилив формат запиту. Перевірте сумісність моделі та схеми звіту.",
  MODEL_UNAVAILABLE:
    "Модель Gemini недоступна. Перевірте GEMINI_MODEL на сервері.",
  PROVIDER_UNAVAILABLE:
    "Не вдалося отримати відповідь Gemini. Перевірте з’єднання та спробуйте пізніше.",
  EMPTY_PROVIDER_RESPONSE:
    "Gemini не повернув звіт. Відповідь може бути заблокована або даних недостатньо.",
};

export const errorMessages: Record<Language, Record<ErrorCode, string>> = {
  ru,
  en,
  uk,
};

export function localizedErrorMessage(
  code: string,
  language: Language,
): string {
  const dictionary = errorMessages[language];
  return Object.hasOwn(dictionary, code)
    ? dictionary[code as ErrorCode]
    : dictionary.INTERNAL_ERROR;
}
