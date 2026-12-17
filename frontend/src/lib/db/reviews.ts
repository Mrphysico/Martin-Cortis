import type {
  ProductReviewRanking,
  Review,
  ReviewsResponse
} from "../../types";
import { apiFetch } from "../api";
import { readStorage, STORAGE_KEYS, writeStorage } from "./storage";

const LOCAL_REVIEW_PREFIX = "local-test-";

function isLocalTestProduct(productId?: string | null): boolean {
  return Boolean(productId?.startsWith(LOCAL_REVIEW_PREFIX));
}

function readLocalReviews(): Review[] {
  return readStorage<Review[]>(STORAGE_KEYS.REVIEWS, []);
}

function saveLocalReviews(reviews: Review[]): void {
  writeStorage(STORAGE_KEYS.REVIEWS, reviews);
}

export async function listReviews(options?: {
  productId?: string;
  limit?: number;
}): Promise<ReviewsResponse> {
  if (options?.productId && isLocalTestProduct(options.productId)) {
    const reviews = readLocalReviews()
      .filter((review) => review.productId === options.productId)
      .slice(0, options.limit ?? 30);
    const totalReviews = reviews.length;
    const averageRating =
      totalReviews > 0
        ? Math.round(
            (reviews.reduce((sum, review) => sum + review.rating, 0) /
              totalReviews) *
              10
          ) / 10
        : 0;
    return {
      reviews,
      summary: { totalReviews, averageRating }
    };
  }

  const params = new URLSearchParams();
  if (options?.productId) params.set("productId", options.productId);
  if (options?.limit) params.set("limit", String(options.limit));
  const qs = params.toString();
  return apiFetch<ReviewsResponse>(`/api/reviews${qs ? `?${qs}` : ""}`);
}

export const REVIEW_CHANGE_EVENT = "mc-review-change";

export function notifyReviewChange(): void {
  window.dispatchEvent(new Event(REVIEW_CHANGE_EVENT));
}

export async function listProductReviewRanking(): Promise<ProductReviewRanking[]> {
  try {
    return await apiFetch<ProductReviewRanking[]>("/api/reviews/ranking");
  } catch {
    const reviews = readLocalReviews();
    const ranking = new Map<string, { reviewCount: number; ratingTotal: number }>();
    reviews.forEach((review) => {
      if (!review.productId) return;
      const current = ranking.get(review.productId) ?? {
        reviewCount: 0,
        ratingTotal: 0
      };
      current.reviewCount += 1;
      current.ratingTotal += review.rating;
      ranking.set(review.productId, current);
    });
    return Array.from(ranking.entries())
      .map(([productId, value]) => ({
        productId,
        reviewCount: value.reviewCount,
        averageRating:
          Math.round((value.ratingTotal / value.reviewCount) * 10) / 10
      }))
      .sort(
        (a, b) =>
          b.reviewCount - a.reviewCount ||
          b.averageRating - a.averageRating ||
          a.productId.localeCompare(b.productId)
      );
  }
}

export async function createReview(
  input: {
    productId?: string | null;
    authorName?: string;
    location?: string;
    rating: number;
    title?: string;
    comment: string;
  },
  isAuthenticated: boolean
): Promise<Review> {
  if (isLocalTestProduct(input.productId)) {
    const created: Review = {
      id: `local-review-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      productId: input.productId ?? undefined,
      authorName: input.authorName?.trim() || "Local Tester",
      location: input.location?.trim() || "",
      rating: input.rating,
      title: input.title?.trim() || "",
      comment: input.comment.trim(),
      verified: false,
      published: true,
      createdAt: new Date().toISOString()
    };
    saveLocalReviews([created, ...readLocalReviews()]);
    notifyReviewChange();
    return created;
  }

  const created = await apiFetch<Review>("/api/reviews", {
    method: "POST",
    auth: isAuthenticated,
    body: JSON.stringify(input)
  });
  notifyReviewChange();
  return created;
}

export async function listAllReviewsAdmin(): Promise<Review[]> {
  return apiFetch<Review[]>("/api/admin/reviews", { auth: true });
}

export async function setReviewPublishedAdmin(
  id: string,
  published: boolean
): Promise<Review> {
  const updated = await apiFetch<Review>(`/api/admin/reviews/${encodeURIComponent(id)}/publish`, {
    method: "PATCH",
    auth: true,
    body: JSON.stringify({ published })
  });
  notifyReviewChange();
  return updated;
}

export async function deleteReviewAdmin(id: string): Promise<void> {
  await apiFetch<{ ok: boolean }>(`/api/admin/reviews/${encodeURIComponent(id)}`, {
    method: "DELETE",
    auth: true
  });
  notifyReviewChange();
}
