import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler, ok } from '../lib/http';
import { ApiError } from '../lib/errors';
import { computeQuote, isGiftAmountValid } from '../lib/money';
import { getSettings, feeRates } from '../lib/settings';
import { validate } from '../middleware/validate';

export const feesRouter = Router();

const quoteQuerySchema = z.object({
  amountPesewas: z.coerce.number().int().positive(),
});

feesRouter.get(
  '/quote',
  validate(quoteQuerySchema, 'query'),
  asyncHandler(async (req, res) => {
    const settings = await getSettings();
    const fees = feeRates(settings);
    const { amountPesewas } = req.query as unknown as z.infer<typeof quoteQuerySchema>;
    if (!isGiftAmountValid(amountPesewas, fees)) {
      throw ApiError.validation(
        `Gifts run from GHS ${fees.minGiftPesewas / 100} to GHS ${fees.maxGiftPesewas / 100}.`,
        { minGiftPesewas: fees.minGiftPesewas, maxGiftPesewas: fees.maxGiftPesewas },
      );
    }
    ok(res, computeQuote(amountPesewas, fees));
  }),
);
