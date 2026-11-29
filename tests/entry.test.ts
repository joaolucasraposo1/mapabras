import { readFileSync } from 'fs';
import { join } from 'path';

// Quando o iPhone reabre o app fechado só para entregar um aviso ou um ponto do trajeto,
// as tarefas precisam estar registradas antes de qualquer tela carregar.
test('index.ts registra as tarefas em segundo plano antes do expo-router', () => {
  const lines = readFileSync(join(__dirname, '..', 'index.ts'), 'utf8')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.startsWith('import'));
  expect(lines[0]).toBe("import './src/tracking/tasks';");
  expect(lines[1]).toBe("import 'expo-router/entry';");
});
