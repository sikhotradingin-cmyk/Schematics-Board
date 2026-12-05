/**
 * Order model module.
 *
 * An order is created PENDING before the customer leaves for the gateway and
 * is promoted to PAID only by a verified webhook. All state transitions are
 * guarded so a webhook cannot mark a cancelled order as paid.
 */

import { z } from 'zod';
import { Prisma, type Order } from '@prisma/client';
import { prisma } from '@/lib/db';
import { buildOrderReference, createDeliveryToken } from '@/lib/license';
import type { OrderStatus, PlanCode } from '@/types';
import type { OrderSummary } from '@/types';

export const orderCreateSchema = z.object({
  planCode: z.enum(['SIX_MONTH', 'LIFETIME']),
  amountCents: z.number().int().positive(),
  currency: z.string().trim().min(3).max(8),
  customerEmail: z.string().trim().toLowerCase().email(),
  customerName: z.string().trim().max(120).optional(),
  provider: z.string().trim().min(1).max(40)
});

export type OrderCreateInput = z.infer<typeof orderCreateSchema>;

/**
 * Generates the next human-readable reference. The sequence is derived from
 * the current order count; collisions are handled by the unique constraint and
 * a bounded retry in `createPending`.
 */
async function nextReference(): Promise<string> {
  const year = new Date().getUTCFullYear();
  const count = await prisma.order.count();
  return buildOrderReference(count + 1, year);
}

export interface CreatePendingResult {
  order: Order;
  /** Opaque token for the success page, derived from the order id. */
  deliveryToken: string;
}

/**
 * Creates a pending order with a unique reference. Retries a few times if two
 * checkouts race onto the same sequence number.
 */
export async function createPending(
  input: OrderCreateInput,
  options: { userId?: string; deliveryTokenSecret: string }
): Promise<CreatePendingResult> {
  let attempt = 0;
  let lastError: unknown = null;

  while (attempt < 5) {
    attempt += 1;
    const reference = await nextReference();

    try {
      const order = await prisma.order.create({
        data: {
          reference,
          planCode: input.planCode,
          status: 'PENDING',
          amountCents: input.amountCents,
          currency: input.currency.toUpperCase(),
          customerEmail: input.customerEmail.toLowerCase(),
          customerName: input.customerName?.trim() || null,
          provider: input.provider,
          userId: options.userId ?? null,
          deliveryTokenHash: null
        }
      });

      return {
        order,
        deliveryToken: createDeliveryToken(order.id, options.deliveryTokenSecret)
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        lastError = error;
        continue;
      }
      throw error;
    }
  }

  throw lastError ?? new Error('Could not allocate an order reference.');
}

export async function findByReference(reference: string): Promise<Order | null> {
  return prisma.order.findUnique({ where: { reference } });
}

export async function findById(id: string): Promise<Order | null> {
  return prisma.order.findUnique({
    where: { id },
    include: { license: true }
  });
}

/** Records the provider session id immediately after a checkout is created. */
export async function attachProviderSession(
  orderId: string,
  providerSessionId: string
): Promise<Order> {
  return prisma.order.update({
    where: { id: orderId },
    data: { providerSessionId }
  });
}

/** Stores the hashed delivery token used by the success page. */
export async function attachDeliveryTokenHash(
  orderId: string,
  tokenHash: string
): Promise<void> {
  await prisma.order.update({
    where: { id: orderId },
    data: { deliveryTokenHash: tokenHash }
  });
}

export interface MarkPaidInput {
  orderId: string;
  providerTxnId: string;
  amountCents: number;
  currency: string;
}

/**
 * Promotes a pending order to PAID. Returns `null` when the order is already
 * settled with the same transaction (idempotent webhook replay) and throws when
 * the transition is not legal.
 */
export async function markPaid(input: MarkPaidInput): Promise<Order | null> {
  const existing = await prisma.order.findUnique({
    where: { id: input.orderId }
  });
  if (!existing) {
    throw new Error('Order not found while marking paid.');
  }

  // Idempotency: a replayed webhook must not re-issue a licence.
  if (existing.status === 'PAID') {
    if (existing.providerTxnId === input.providerTxnId) return null;
    throw new Error('Order is already settled by a different transaction.');
  }

  if (existing.status === 'CANCELLED' || existing.status === 'REFUNDED') {
    throw new Error(`Cannot settle an order in status ${existing.status}.`);
  }

  const updated = await prisma.order.updateMany({
    where: { id: input.orderId, status: { in: ['PENDING', 'FAILED'] } },
    data: {
      status: 'PAID',
      providerTxnId: input.providerTxnId,
      paidAt: new Date()
    }
  });

  if (updated.count === 0) {
    // Lost a race with another webhook delivery — treat as a replay.
    return null;
  }

  return prisma.order.findUnique({ where: { id: input.orderId } });
}

export async function markFailed(orderId: string): Promise<void> {
  await prisma.order.updateMany({
    where: { id: orderId, status: 'PENDING' },
    data: { status: 'FAILED' }
  });
}

export async function markRefunded(orderId: string): Promise<void> {
  await prisma.order.update({
    where: { id: orderId },
    data: { status: 'REFUNDED' }
  });
}

export type OrderWithLicense = Prisma.OrderGetPayload<{
  include: { license: true };
}>;

/** Builds the client-facing summary for the success page. */
export function toOrderSummary(
  order: OrderWithLicense,
  revealedKey: string | null
): OrderSummary {
  return {
    reference: order.reference,
    status: order.status as OrderStatus,
    planCode: order.planCode as PlanCode,
    amountCents: order.amountCents,
    currency: order.currency,
    customerEmail: order.customerEmail,
    paidAt: order.paidAt ? order.paidAt.toISOString() : null,
    licenseKey: revealedKey,
    licenseKeyLast4: order.license?.keyLast4 ?? null
  };
}
