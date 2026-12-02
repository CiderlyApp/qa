# ADR 0005: Архитектура синтаксического анализатора комментариев (Case Parser)

## Статус
Принято

## Контекст
Ручные кейсы хранятся внутри исходных файлов (.ts, .js, .dart).
Парсер должен извлекать JSON-блок, очищать префиксы комментариев и вычислять точные координаты в исходном файле (lineStart/lineEnd, startOffset/endOffset).
Критический инвариант: парсер никогда не должен падать с необработанным исключением при поврежденном JSON или невалидной схеме.

## Решение
1. **Абстракция `CaseParser`:**
   ```ts
   export interface CaseParser {
     canParse(fileName: string): boolean;
     parse(file: SourceFileContent): ParsedCase[];
   }