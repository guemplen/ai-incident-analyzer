export const samples = [
  {
    id: "disk",
    title: "Заполнение диска",
    description: "Запись журнала завершается ошибкой",
    logs: "2026-11-29T10:00:01Z app[420] INFO Starting report export\n2026-11-29T10:00:02Z app[420] ERROR write /var/log/demo/export.log: No space left on device\n2026-11-29T10:00:03Z app[420] WARN Export aborted; output file incomplete\n2026-11-29T10:00:05Z monitor[210] INFO filesystem=/var used=100% available=0B",
  },
  {
    id: "connection",
    title: "Отказ соединения",
    description: "Причина отказа пока неизвестна",
    logs: "2026-11-29T11:00:00Z web[112] INFO Received GET /demo\n2026-11-29T11:00:01Z web[112] ERROR connect ECONNREFUSED 192.0.2.10:5432\n2026-11-29T11:00:01Z web[112] WARN Database request failed; responding HTTP 503\n2026-11-29T11:00:03Z web[112] ERROR connect ECONNREFUSED 192.0.2.10:5432",
  },
  {
    id: "insufficient",
    title: "Мало данных",
    description: "Проверка осторожности выводов",
    logs: "2026-11-29T12:00:00Z worker[123] WARN Task failed",
  },
  {
    id: "healthy",
    title: "Без явных ошибок",
    description: "Штатное выполнение запроса",
    logs: "2026-11-29T13:00:00Z service[301] INFO Started successfully\n2026-11-29T13:00:05Z service[301] INFO GET /health status=200 duration=3ms\n2026-11-29T13:00:10Z service[301] INFO Background job completed duration=142ms",
  },
];
