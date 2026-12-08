export const dynamic = "force-dynamic";
import { clerkClient } from "@clerk/nextjs/server";
import { getPrisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { assertMaster } from "@/lib/admin-server";

export async function POST(req: Request) {
  const isMaster = await assertMaster();
  if (!isMaster) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { clerkId, voucherCode } = await req.json() as { clerkId: string; voucherCode: string };

  const prisma = getPrisma();
  const clerk = await clerkClient();

  const voucher = await prisma.voucher.findUnique({ where: { code: voucherCode.trim().toUpperCase() } });
  if (!voucher) return NextResponse.json({ error: "Voucher não encontrado." }, { status: 404 });
  if (voucher.expiresAt && voucher.expiresAt < new Date())
    return NextResponse.json({ error: "Voucher expirado." }, { status: 400 });
  if (voucher.usedCount >= voucher.maxUses)
    return NextResponse.json({ error: "Voucher esgotado." }, { status: 400 });

  const alreadyUsed = await prisma.voucherRedemption.findUnique({
    where: { voucherId_userId: { voucherId: voucher.id, userId: clerkId } },
  });
  if (alreadyUsed) return NextResponse.json({ error: "Voucher já resgatado por este usuário." }, { status: 400 });

  const existingSub = await prisma.subscription.findUnique({ where: { ownerId: clerkId } });
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  await prisma.$transaction([
    prisma.voucherRedemption.create({ data: { voucherId: voucher.id, userId: clerkId } }),
    prisma.voucher.update({ where: { id: voucher.id }, data: { usedCount: { increment: 1 } } }),
    existingSub
      ? prisma.subscription.update({
          where: { ownerId: clerkId },
          data: { creditsTotal: { increment: voucher.credits } },
        })
      : prisma.subscription.create({
          data: {
            ownerId:            clerkId,
            plan:               "VOUCHER",
            status:             "ACTIVE",
            creditsTotal:       voucher.credits,
            creditsUsed:        0,
            currentPeriodStart: now,
            currentPeriodEnd:   expiresAt,
          },
        }),
  ]);

  await clerk.users.updateUserMetadata(clerkId, {
    publicMetadata: { onboardingDone: true, skipBrand: true },
  });

  const user = await clerk.users.getUser(clerkId);
  return NextResponse.json({
    ok: true,
    user: user.emailAddresses[0]?.emailAddress,
    credits: voucher.credits,
    subscription: existingSub ? "updated" : "created",
  });
}
