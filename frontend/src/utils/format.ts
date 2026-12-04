const vnd = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0
});

export const formatPrice = (value: number): string => vnd.format(value);

export const getDiscountPercent = (
  price: number,
  discountPrice?: number
): number => {
  if (!discountPrice || discountPrice >= price || price <= 0) return 0;
  return Math.round((1 - discountPrice / price) * 100);
};

export const normalizeText = (value: string): string =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
