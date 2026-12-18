export const WAIST_SIZES = ["28", "30", "32", "34", "36", "38", "40", "42", "44"] as const;
export const ALPHA_SIZES = ["S", "M", "L", "XL"] as const;
export const PRODUCT_SIZES = [...WAIST_SIZES, ...ALPHA_SIZES] as const;

export type ProductSize = (typeof PRODUCT_SIZES)[number];

export const DEFAULT_STORE_SETTINGS = {
  storeName: "MARTIN CORTIS",
  freeShippingThreshold: 1999,
  shippingFee: 99,
  lowStockThreshold: 5,
  supportEmail: "support@martincortis.com",
  supportPhone: "+91 22 4890 1234",
  announcement: undefined as string | undefined,
  whatsappUrl: "https://wa.me/919819319689",
  instagramUrl: undefined as string | undefined,
  facebookUrl: undefined as string | undefined,
  twitterUrl: undefined as string | undefined
};

export const REFRESH_COOKIE_NAME = "mc_refresh_token";
