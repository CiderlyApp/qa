import { BaseCaseParser } from './base-case-parser.js';
import type { CaseParser, ParsedCase, SourceFileContent } from './types.js';

/**
 * Единый сервис парсинга файлов для всех поддерживаемых языков платформы TCAC.
 */
export class CaseParserService implements CaseParser {
  private readonly defaultParser = new BaseCaseParser();

  public canParse(filePath: string): boolean {
    return this.defaultParser.canParse(filePath);
  }

  public parse(source: SourceFileContent): ParsedCase[] {
    if (!this.canParse(source.filePath)) {
      return [];
    }
    return this.defaultParser.parse(source);
  }
}