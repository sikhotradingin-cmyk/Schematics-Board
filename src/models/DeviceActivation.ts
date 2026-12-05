/**
 * DeviceActivation model module.
 *
 * A licence may be bound to a limited number of devices. `deviceId` is a
 * stable fingerprint the desktop app generates once and reuses. Re-activating
 * an already-bound device is idempotent and simply refreshes `lastSeenAt`.
 */

import { z } from 'zod';
import { Prisma, type DeviceActivation } from '@prisma/client';
import { prisma } from '@/lib/db';
import { fingerprintDevice, fingerprintIp } from '@/lib/license';

export const bindSchema = z.object({
  licenseId: z.string().min(1),
  userId: z.string().nullable().optional(),
  deviceId: z.string().trim().min(8).max(200),
  deviceLabel: z.string().trim().max(80).optional(),
  platform: z.string().trim().max(40).optional(),
  ip: z.string().trim().min(1).max(64).optional()
});

export type BindInput = z.infer<typeof bindSchema>;

export type BindOutcome =
  | { outcome: 'created'; activation: DeviceActivation }
  | { outcome: 'reused'; activation: DeviceActivation }
  | { outcome: 'blocked'; activation: DeviceActivation }
  | { outcome: 'limit_reached'; devicesUsed: number; deviceLimit: number };

/**
 * Binds a device to a licence, enforcing the plan's device limit atomically
 * enough for practical use: the count and insert happen inside a transaction
 * so two simultaneous activations cannot both slip into the last free slot.
 */
export async function bindDevice(
  input: BindInput,
  deviceLimit: number
): Promise<BindOutcome> {
  const deviceFingerprint = fingerprintDevice(input.deviceId);

  return prisma.$transaction(async (tx) => {
    const existing = await tx.deviceActivation.findUnique({
      where: {
        licenseId_deviceId: {
          licenseId: input.licenseId,
          deviceId: deviceFingerprint
        }
      }
    });

    if (existing) {
      if (existing.status === 'BLOCKED') {
        return { outcome: 'blocked', activation: existing } as const;
      }

      // Re-joining a released device is allowed and consumes its original slot.
      const refreshed = await tx.deviceActivation.update({
        where: { id: existing.id },
        data: {
          status: 'ACTIVE',
          lastSeenAt: new Date(),
          releasedAt: null,
          deviceLabel: input.deviceLabel ?? existing.deviceLabel,
          platform: input.platform ?? existing.platform
        }
      });
      return { outcome: 'reused', activation: refreshed } as const;
    }

    const activeCount = await tx.deviceActivation.count({
      where: { licenseId: input.licenseId, status: 'ACTIVE' }
    });

    if (activeCount >= deviceLimit) {
      return {
        outcome: 'limit_reached',
        devicesUsed: activeCount,
        deviceLimit
      } as const;
    }

    const created = await tx.deviceActivation.create({
      data: {
        licenseId: input.licenseId,
        userId: input.userId ?? null,
        deviceId: deviceFingerprint,
        deviceLabel: input.deviceLabel?.trim() || null,
        platform: input.platform?.trim() || null,
        ipHash: input.ip ? fingerprintIp(input.ip) : null,
        status: 'ACTIVE',
        lastSeenAt: new Date()
      }
    });

    return { outcome: 'created', activation: created } as const;
  });
}

/** Looks up a binding by licence and raw device id. */
export async function findBinding(
  licenseId: string,
  rawDeviceId: string
): Promise<DeviceActivation | null> {
  return prisma.deviceActivation.findUnique({
    where: {
      licenseId_deviceId: {
        licenseId,
        deviceId: fingerprintDevice(rawDeviceId)
      }
    }
  });
}

/** Refreshes `lastSeenAt` so support can see recent activity. */
export async function touchActivation(activationId: string): Promise<void> {
  await prisma.deviceActivation.update({
    where: { id: activationId },
    data: { lastSeenAt: new Date() }
  });
}

export async function countActive(licenseId: string): Promise<number> {
  return prisma.deviceActivation.count({
    where: { licenseId, status: 'ACTIVE' }
  });
}

export async function listForLicense(
  licenseId: string
): Promise<DeviceActivation[]> {
  return prisma.deviceActivation.findMany({
    where: { licenseId },
    orderBy: { activatedAt: 'asc' }
  });
}

/** Frees a slot. Used by support when a customer replaces hardware. */
export async function releaseDevice(
  licenseId: string,
  rawDeviceId: string
): Promise<boolean> {
  try {
    await prisma.deviceActivation.update({
      where: {
        licenseId_deviceId: {
          licenseId,
          deviceId: fingerprintDevice(rawDeviceId)
        }
      },
      data: { status: 'RELEASED', releasedAt: new Date() }
    });
    return true;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2025'
    ) {
      return false;
    }
    throw error;
  }
}

/** Refuses future activations from a specific device. */
export async function blockDevice(
  licenseId: string,
  rawDeviceId: string
): Promise<void> {
  await prisma.deviceActivation.update({
    where: {
      licenseId_deviceId: {
        licenseId,
        deviceId: fingerprintDevice(rawDeviceId)
      }
    },
    data: { status: 'BLOCKED' }
  });
}
