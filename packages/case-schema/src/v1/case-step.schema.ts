import { z } from 'zod';

/**
 * Спецификация шага тест-кейса.
 */
export const CaseStepSchema = z.object({
  action: z.string().min(1, 'Action description cannot be empty'),
  expected: z.string().optional(),
});

export type CaseStep = z.infer<typeof CaseStepSchema>;