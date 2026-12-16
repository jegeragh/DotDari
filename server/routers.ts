import {
  getSessionCookieName,
  getSessionCookieOptions,
} from "./_core/cookies";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { enrichDariWords, MAX_ENRICHMENT_LINES, MAX_ENRICHMENT_TEXT_LENGTH } from "./dari/enrichment";
import { checkDariEnglishPairs, MAX_PAIR_CHECK_BATCH } from "./dari/verification";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";

export const appRouter = router({
  // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(getSessionCookieName(ctx.req), {
        ...cookieOptions,
        maxAge: -1,
      });
      return {
        success: true,
      } as const;
    }),
  }),

  dari: router({
    enrichWords: publicProcedure
      .input(z.object({
        text: z.string().trim().min(1).max(MAX_ENRICHMENT_TEXT_LENGTH).refine(
          (text) => text.split(/\r?\n/).filter((line) => line.trim()).length <= MAX_ENRICHMENT_LINES,
          `Use ${MAX_ENRICHMENT_LINES} lines or fewer at a time.`,
        ),
      }))
      .mutation(async ({ input }) => {
        try {
          return { items: await enrichDariWords(input.text) };
        } catch {
          throw new TRPCError({
            code: "BAD_GATEWAY",
            message: "Dari translation is unavailable right now. Your text has not been saved; please try again.",
          });
        }
      }),
    checkPairs: publicProcedure
      .input(z.object({
        pairs: z.array(z.object({
          id: z.string().min(1).max(80),
          dari: z.string().trim().min(1).max(160),
          english: z.string().trim().min(1).max(240),
        })).min(1).max(MAX_PAIR_CHECK_BATCH).refine(
          (pairs) => new Set(pairs.map((pair) => pair.id)).size === pairs.length,
          "Vocabulary pair IDs must be unique.",
        ),
      }))
      .mutation(async ({ input }) => {
        try {
          return { results: await checkDariEnglishPairs(input.pairs) };
        } catch {
          throw new TRPCError({
            code: "BAD_GATEWAY",
            message: "The translation check is unavailable right now. Your vocabulary was not saved; please try again.",
          });
        }
      }),
  }),

  // TODO: add feature routers here, e.g.
  // todo: router({
  //   list: protectedProcedure.query(({ ctx }) =>
  //     db.getUserTodos(ctx.user.id)
  //   ),
  // }),
});

export type AppRouter = typeof appRouter;
