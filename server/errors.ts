export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function providerError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  const value = error as {
    status?: number;
    code?: number;
    name?: string;
    message?: string;
  };
  const status = value?.status ?? value?.code;
  if (value?.name === "AbortError" || value?.name === "TimeoutError") {
    return new ApiError(
      504,
      "PROVIDER_TIMEOUT",
      "Gemini не ответил вовремя. Повторите запрос позже.",
    );
  }
  if (status === 429)
    return new ApiError(
      429,
      "PROVIDER_RATE_LIMIT",
      "Достигнута квота Gemini. Подождите и проверьте лимиты аккаунта.",
    );
  if (
    status === 401 ||
    status === 403 ||
    (status === 400 && value?.message?.includes("API_KEY_INVALID"))
  )
    return new ApiError(
      502,
      "PROVIDER_AUTH",
      "Gemini отклонил запрос. Проверьте серверный ключ и доступ к модели.",
    );
  if (status === 400)
    return new ApiError(
      502,
      "PROVIDER_REQUEST_INVALID",
      "Gemini отклонил формат запроса. Проверьте совместимость модели и схемы отчёта.",
    );
  if (status === 404)
    return new ApiError(
      502,
      "MODEL_UNAVAILABLE",
      "Модель Gemini недоступна. Проверьте GEMINI_MODEL на сервере.",
    );
  return new ApiError(
    502,
    "PROVIDER_UNAVAILABLE",
    "Не удалось получить ответ Gemini. Проверьте соединение и повторите позже.",
  );
}
