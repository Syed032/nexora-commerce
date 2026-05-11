import { FormEvent, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api/client";
import type { Product } from "../api/types";
import { useToast } from "../components/ToastContext";
import { useAuth } from "../features/auth/AuthContext";
import { useCart } from "../features/cart/CartContext";

const FALLBACK_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 420'%3E%3Crect width='640' height='420' fill='%23fff7ed'/%3E%3Crect x='68' y='68' width='504' height='284' rx='28' fill='%23ffffff' stroke='%23fed7aa' stroke-width='8'/%3E%3Ccircle cx='240' cy='184' r='42' fill='%23fdba74'/%3E%3Cpath d='M138 304c42-62 90-92 146-92 62 0 114 30 154 92' fill='none' stroke='%23f97316' stroke-width='22' stroke-linecap='round'/%3E%3Ctext x='320' y='374' text-anchor='middle' font-family='Arial, sans-serif' font-size='28' fill='%239a3412'%3ESecure Ordering%3C/text%3E%3C/svg%3E";

export default function ProductDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState("");
  const [reviewRating, setReviewRating] = useState("5");
  const [reviewComment, setReviewComment] = useState("");
  const [isSavingReview, setIsSavingReview] = useState(false);
  const [isUpdatingWishlist, setIsUpdatingWishlist] = useState(false);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [imageBroken, setImageBroken] = useState(false);

  useEffect(() => {
    if (!id) {
      return;
    }

    api.getProduct(id)
      .then((response) => {
        setProduct(response);
        setImageBroken(false);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Unable to load product."));
  }, [id]);

  const handleWishlistToggle = async () => {
    if (!product) {
      return;
    }

    setIsUpdatingWishlist(true);

    try {
      if (product.isWishlisted) {
        await api.removeFromWishlist(product.id);
      } else {
        await api.addToWishlist(product.id);
      }

      setProduct((current) =>
        current
          ? {
              ...current,
              isWishlisted: !current.isWishlisted
            }
          : current
      );

      showToast({
        title: product.isWishlisted ? "Removed from wishlist" : "Added to wishlist",
        message: `${product.name} ${product.isWishlisted ? "was removed from" : "is now in"} your wishlist.`,
        tone: "success"
      });
    } catch (err) {
      showToast({
        title: "Wishlist update failed",
        message: err instanceof Error ? err.message : "Unable to update wishlist.",
        tone: "error"
      });
    } finally {
      setIsUpdatingWishlist(false);
    }
  };

  const handleReviewSubmit = async (event: FormEvent) => {
    event.preventDefault();

    if (!product) {
      return;
    }

    setIsSavingReview(true);

    try {
      const updated = await api.submitReview(product.id, Number(reviewRating), reviewComment.trim());
      setProduct(updated);
      setReviewComment("");
      setReviewRating("5");
      showToast({
        title: "Review saved",
        message: "Your review is now visible on the product page.",
        tone: "success"
      });
    } catch (err) {
      showToast({
        title: "Review failed",
        message: err instanceof Error ? err.message : "Unable to save review.",
        tone: "error"
      });
    } finally {
      setIsSavingReview(false);
    }
  };

  const handleAddToCart = async () => {
    if (!product || product.stockQuantity <= 0) {
      return;
    }

    setIsAddingToCart(true);

    try {
      await addToCart(product.id);
      showToast({
        title: "Added to cart",
        message: `${product.name} is ready in your cart.`,
        tone: "success"
      });
    } catch (err) {
      showToast({
        title: "Unable to add item",
        message: err instanceof Error ? err.message : "Cart update failed.",
        tone: "error"
      });
    } finally {
      setIsAddingToCart(false);
    }
  };

  if (error) {
    return <p className="error-text">{error}</p>;
  }

  if (!product) {
    return <p className="muted-text">Loading product...</p>;
  }

  return (
    <section className="stack-large storefront-product-page">
      <div className="product-detail-header">
        <div>
          <div className="store-breadcrumbs">
            <Link to="/shop">All Products</Link>
            <span>/</span>
            <span>{product.category.replace("-", " ")}</span>
            <span>/</span>
            <strong>{product.name}</strong>
          </div>
          <h1>{product.name}</h1>
          <p>Review product details, stock, delivery, and checkout actions in one clean view.</p>
        </div>

        <div className="product-detail-header-actions">
          <Link className="ghost-button" to="/shop">
            Back to Shop
          </Link>
          {user?.role === "Customer" ? (
            <Link className="primary-button" to="/cart">
              View Cart
            </Link>
          ) : null}
        </div>
      </div>

      <div className="storefront-product-layout">
        <div className="panel storefront-gallery-panel">
          <div className="storefront-gallery-media">
            <img
              alt={product.name}
              className="storefront-gallery-image"
              onError={() => setImageBroken(true)}
              src={imageBroken ? FALLBACK_IMAGE : product.imageUrl}
            />
          </div>

          <div className="storefront-gallery-badges">
            <span className="permission-chip">{product.category.replace("-", " ")}</span>
            <span className="permission-chip">{product.brand}</span>
            <span className="permission-chip">{product.reviewCount} reviews</span>
          </div>
        </div>

        <div className="storefront-product-summary">
          <div className="panel storefront-buybox-main">
            <p className="eyebrow">Marketplace Pick</p>
            <h2>{product.name}</h2>
            <p className="muted-text storefront-product-description">{product.description}</p>

            <div className="storefront-rating-row">
              <span className="storefront-rating-pill">{product.rating.toFixed(1)} ★</span>
              <span>{product.reviewCount} ratings</span>
              <span>{product.brand}</span>
            </div>

            <div className="storefront-price-stack">
              <strong>Rs. {product.price.toFixed(0)}</strong>
              <span>Price-based checkout with secure ordering flow.</span>
            </div>

            <div className="storefront-feature-grid">
              <div>
                <span>Stock</span>
                <strong>{product.stockQuantity > 0 ? `${product.stockQuantity} available` : "Out of stock"}</strong>
              </div>
              <div>
                <span>Delivery</span>
                <strong>Address-based at checkout</strong>
              </div>
              <div>
                <span>Payment</span>
                <strong>COD, UPI, Card</strong>
              </div>
              <div>
                <span>Reviews</span>
                <strong>{product.reviewCount} shopper notes</strong>
              </div>
            </div>
          </div>

          <div className="panel storefront-buybox-side product-action-panel">
            <div className="storefront-buybox-status">
              <span className={`stock-pill ${product.stockQuantity > 0 ? "stock-available" : "stock-empty"}`}>
                {product.stockQuantity > 0 ? "In stock" : "Unavailable"}
              </span>
              <small>Secure checkout and live order updates available.</small>
            </div>

            {user?.role === "Customer" ? (
              <div className="storefront-buybox-actions">
                <button
                  className="primary-button wide"
                  disabled={isAddingToCart || product.stockQuantity <= 0}
                  onClick={handleAddToCart}
                  type="button"
                >
                  {product.stockQuantity > 0 ? (isAddingToCart ? "Adding..." : "Add to Cart") : "Unavailable"}
                </button>
                <button
                  className={`ghost-button wishlist-button ${product.isWishlisted ? "active" : ""}`}
                  disabled={isUpdatingWishlist}
                  onClick={handleWishlistToggle}
                  type="button"
                >
                  {isUpdatingWishlist
                    ? "Updating..."
                    : product.isWishlisted
                      ? "Saved to wishlist"
                      : "Save to wishlist"}
                </button>
                <Link className="ghost-button" to="/cart">
                  Go to Cart
                </Link>
              </div>
            ) : (
              <div className="storefront-buybox-note">
                <strong>Customer sign-in required</strong>
                <span>Login as a customer to add products to cart, save wishlist items, and leave reviews.</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <section className="panel stack-medium review-panel storefront-reviews-panel">
        <div className="admin-section-heading">
          <div>
            <p className="eyebrow">Customer Reviews</p>
            <h2>Ratings and feedback</h2>
            <p className="muted-text">Marketplace-style shopper notes help buyers judge fit, quality, and value.</p>
          </div>
          <div className="review-summary-pill">
            <strong>{product.rating.toFixed(1)}</strong>
            <span>{product.reviewCount} reviews</span>
          </div>
        </div>

        {user?.role === "Customer" &&
          (product.canReview ? (
            <form className="review-form" onSubmit={handleReviewSubmit}>
              <div className="review-form-grid">
                <label>
                  Rating
                  <select value={reviewRating} onChange={(event) => setReviewRating(event.target.value)}>
                    {[5, 4, 3, 2, 1].map((rating) => (
                      <option key={rating} value={rating}>
                        {rating} stars
                      </option>
                    ))}
                  </select>
                </label>
                <label className="review-textarea">
                  Review
                  <textarea
                    maxLength={600}
                    minLength={8}
                    onChange={(event) => setReviewComment(event.target.value)}
                    placeholder="Share delivery experience, quality, comfort, or value for money."
                    rows={4}
                    value={reviewComment}
                  />
                </label>
              </div>
              <button className="primary-button" disabled={isSavingReview || reviewComment.trim().length < 8} type="submit">
                {isSavingReview ? "Saving review..." : "Submit review"}
              </button>
            </form>
          ) : (
            <p className="status-message">Review unlocks after you purchase this product.</p>
          ))}

        {product.reviews.length > 0 ? (
          <div className="review-list">
            {product.reviews.map((review) => (
              <article className="review-card" key={review.id}>
                <div className="review-card-top">
                  <div>
                    <strong>{review.reviewerName}</strong>
                    <div className="review-stars">{"★".repeat(review.rating)}</div>
                  </div>
                  <div className="review-meta">
                    {review.isVerifiedPurchase && <span className="permission-chip">Verified Purchase</span>}
                    <small>{new Date(review.createdAtUtc).toLocaleDateString()}</small>
                  </div>
                </div>
                <p>{review.comment}</p>
              </article>
            ))}
          </div>
        ) : (
          <div className="admin-empty-state">
            <strong>No reviews yet</strong>
            <span>Be the first customer to share feedback on this product.</span>
          </div>
        )}
      </section>
    </section>
  );
}
