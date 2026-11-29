import type { IncidentReport } from "../shared/schema.js";

export const inputLog =
  "2026-11-29T09:00:00Z demo-db ERROR No space left on device";

export function reportFor(logs = inputLog): IncidentReport {
  return {
    summary: "В логе есть ошибка записи: на устройстве нет свободного места.",
    severity: {
      level: "unknown",
      rationale: "Масштаб влияния из одного фрагмента неизвестен.",
    },
    observations: [
      {
        description: "Запись завершилась ошибкой нехватки места.",
        evidenceIds: ["e1"],
      },
    ],
    evidence: [{ id: "e1", line: 1, quote: logs.split("\n")[0]! }],
    hypotheses: [
      {
        cause: "Возможно, заполнена файловая система.",
        evidenceIds: ["e1"],
        verification: "Проверить df -h и df -i.",
      },
    ],
    missingInformation: ["Нет информации о свободном месте и inode."],
    diagnostics: ["Проверить доступное место и inode."],
    remediation: [
      {
        action: "Расширить файловую систему.",
        condition: "Подтверждена нехватка свободного места.",
        risks: "Требует проверки типа хранилища и резервной копии.",
      },
    ],
  };
}
