import type { Review, ReviewsResponse } from "../../types";
import { apiFetch } from "../api";

export async function listReviews(options?: {
  productId?: string;
  limit?: number;
}): Promise<ReviewsResponse> {
  const params = new URLSearchParams();
  if (options?.productId) params.set("productId", options.productId);
  if (options?.limit) params.set("limit", String(options.limit));
  const qs = params.toString();
  return apiFetch<ReviewsResponse>(`/api/reviews${qs ? `?${qs}` : ""}`);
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
  return apiFetch<Review>("/api/reviews", {
    method: "POST",
    auth: isAuthenticated,
    body: JSON.stringify(input)
  });
}

export async function listAllReviewsAdmin(): Promise<Review[]> {
  return apiFetch<Review[]>("/api/admin/reviews", { auth: true });
}

export async function setReviewPublishedAdmin(
  id: string,
  published: boolean
): Promise<Review> {
  return apiFetch<Review>(`/api/admin/reviews/${encodeURIComponent(id)}/publish`, {
    method: "PATCH",
    auth: true,
    body: JSON.stringify({ published })
  });
}

export async function deleteReviewAdmin(id: string): Promise<void> {
  await apiFetch<{ ok: boolean }>(`/api/admin/reviews/${encodeURIComponent(id)}`, {
    method: "DELETE",
    auth: true
  });
}
