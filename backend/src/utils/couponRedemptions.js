const { AppError } = require("../middleware/error");

async function assertOneTimeCouponAvailable(client, coupon, userId, excludeOrderId) {
  if (!coupon?.isOneTime) return;
  const redemption = await client.couponRedemption.findFirst({
    where: { couponId: coupon.id, userId },
    select: { id: true },
  });
  const priorOrder = redemption ? null : await client.order.findFirst({
    where: {
      couponId: coupon.id,
      userId,
      status: { not: "PENDING" },
      ...(excludeOrderId ? { id: { not: excludeOrderId } } : {}),
    },
    select: { id: true },
  });
  if (redemption || priorOrder) {
    throw new AppError("This one-time coupon has already been used by your account", 409);
  }
}

module.exports = { assertOneTimeCouponAvailable };
