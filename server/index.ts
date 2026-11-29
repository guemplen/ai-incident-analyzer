import "dotenv/config";
import { createApp } from "./app.js";

const port = Number(process.env.PORT ?? 3001);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT должен быть целым числом от 1 до 65535.");
}
const server = createApp().listen(port, "127.0.0.1", () => {
  console.log(`AI Incident Analyzer: http://127.0.0.1:${port}`);
  if (!process.env.GEMINI_API_KEY?.trim())
    console.log("Gemini не настроен: добавьте ключ в серверный .env.");
});
server.on("error", () => {
  console.error(
    "Не удалось запустить сервер. Проверьте PORT и доступность порта.",
  );
  process.exitCode = 1;
});
