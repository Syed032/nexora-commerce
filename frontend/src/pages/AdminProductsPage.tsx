import { FormEvent, useEffect, useState } from "react";
import { api } from "../api/client";
import type { Product } from "../api/types";
import ConfirmDialog from "../components/ConfirmDialog";
import { useToast } from "../components/ToastContext";

const categoryOptions = [
  "Clothes",
  "Shoes",
  "Mens",
  "Women",
  "Kitchen",
  "Electronics",
  "Beauty",
  "Groceries",
  "Accessories",
  "Furniture"
] as const;

const emptyProduct = {
  name: "",
  description: "",
  category: "",
  brand: "",
  price: "",
  rating: "",
  stockQuantity: "",
  imageUrl: "",
  isActive: true
};

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [form, setForm] = useState(emptyProduct);
  const [statusMessage, setStatusMessage] = useState("");
  const [isImportingDemoProducts, setIsImportingDemoProducts] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isSavingProduct, setIsSavingProduct] = useState(false);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [isDeletingProduct, setIsDeletingProduct] = useState(false);
  const [search, setSearch] = useState("");
  const { showToast } = useToast();

  const loadProducts = async () => {
    setIsLoadingProducts(true);

    try {
      const response = await api.getProducts(new URLSearchParams({ pageNumber: "1", pageSize: "50" }));
      setProducts(response.items);
    } finally {
      setIsLoadingProducts(false);
    }
  };

  useEffect(() => {
    loadProducts().catch(() => undefined);
  }, []);

  const filteredProducts = products.filter((product) => {
    const value = search.trim().toLowerCase();
    if (!value) {
      return true;
    }

    return (
      product.name.toLowerCase().includes(value) ||
      product.category.toLowerCase().includes(value) ||
      product.brand.toLowerCase().includes(value)
    );
  });

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setStatusMessage("");

    const payload = {
      ...form,
      name: form.name.trim(),
      description: form.description.trim(),
      brand: form.brand.trim(),
      category: form.category.trim(),
      imageUrl: form.imageUrl.trim(),
      price: Number(form.price),
      rating: Number(form.rating),
      stockQuantity: Number(form.stockQuantity)
    };

    if (!payload.name) {
      setStatusMessage("Please enter a product name.");
      return;
    }

    if (!payload.description) {
      setStatusMessage("Please enter a product description.");
      return;
    }

    if (!payload.brand) {
      setStatusMessage("Please enter a brand.");
      return;
    }

    if (!payload.category) {
      setStatusMessage("Please enter a category.");
      return;
    }

    if (!payload.imageUrl) {
      setStatusMessage("Please enter an image URL.");
      return;
    }

    if (!Number.isFinite(payload.price) || payload.price <= 0) {
      setStatusMessage("Price must be greater than 0.");
      return;
    }

    if (!Number.isFinite(payload.rating) || payload.rating < 0 || payload.rating > 5) {
      setStatusMessage("Rating must be between 0 and 5.");
      return;
    }

    if (!Number.isFinite(payload.stockQuantity) || payload.stockQuantity < 0) {
      setStatusMessage("Stock quantity must be 0 or more.");
      return;
    }

    setIsSavingProduct(true);

    try {
      const createdProduct = await api.createProduct(payload);
      setForm(emptyProduct);
      setStatusMessage("Product added successfully.");
      setProducts((current) => [createdProduct, ...current]);
      showToast({
        title: "Product saved",
        message: `${payload.name} is now available in the catalog.`,
        tone: "success"
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to save product.";
      setStatusMessage(message);
      showToast({
        title: "Save failed",
        message,
        tone: "error"
      });
    } finally {
      setIsSavingProduct(false);
    }
  };

  const handleImageUpload = async (file: File | null) => {
    if (!file) {
      return;
    }

    setIsUploadingImage(true);
    setStatusMessage("");

    try {
      const result = await api.uploadProductImage(file);
      setForm((current) => ({
        ...current,
        imageUrl: result.imageUrl
      }));
      setStatusMessage("Product image uploaded successfully.");
      showToast({
        title: "Image uploaded",
        message: "The product image is ready to use.",
        tone: "success"
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to upload product image.";
      setStatusMessage(message);
      showToast({
        title: "Upload failed",
        message,
        tone: "error"
      });
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleDeleteProduct = async () => {
    if (!productToDelete) {
      return;
    }

    setIsDeletingProduct(true);

    try {
      await api.deleteProduct(productToDelete.id);
      showToast({
        title: "Product deleted",
        message: `${productToDelete.name} was removed from the catalog.`,
        tone: "success"
      });
      setProductToDelete(null);
      await loadProducts();
    } catch (error) {
      showToast({
        title: "Delete failed",
        message: error instanceof Error ? error.message : "Unable to delete product.",
        tone: "error"
      });
    } finally {
      setIsDeletingProduct(false);
    }
  };

  const handleImportDemoProducts = async () => {
    setIsImportingDemoProducts(true);
    setStatusMessage("");

    try {
      const response = await api.importDemoProducts(24);
      await loadProducts();
      setStatusMessage(response.message);
      showToast({
        title: "Demo catalog ready",
        message: response.message,
        tone: "success"
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to import demo products.";
      setStatusMessage(message);
      showToast({
        title: "Import failed",
        message,
        tone: "error"
      });
    } finally {
      setIsImportingDemoProducts(false);
    }
  };

  return (
    <section className="stack-large admin-products-page">
      <div className="admin-page-header">
        <div>
          <p className="eyebrow">Catalog Workspace</p>
          <h1>Product management</h1>
          <p className="muted-text">
            Create products, manage your live catalog, and keep the storefront inventory clean.
          </p>
        </div>
      </div>

      <div className="stack-large">
        <form className="panel stack-medium admin-products-form" onSubmit={handleSubmit}>
          <div className="admin-section-heading">
            <div>
              <h2>Add Product</h2>
              <p className="muted-text">
                Manual entry for custom inventory with clean validation.
              </p>
            </div>
            <button
              className="ghost-button"
              disabled={isImportingDemoProducts}
              onClick={handleImportDemoProducts}
              type="button"
            >
              {isImportingDemoProducts ? "Filling catalog..." : "Fill Demo Catalog"}
            </button>
          </div>

          {statusMessage && <p className="status-message">{statusMessage}</p>}

          <div className="admin-form-grid">
            <input placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <input
              placeholder="Brand"
              value={form.brand}
              onChange={(e) => setForm({ ...form, brand: e.target.value })}
            />
            <input
              placeholder="Description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              <option value="">Select Category</option>
              {categoryOptions.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
            <input
              placeholder="Price"
              type="number"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
            />
            <input
              placeholder="Rating"
              type="number"
              value={form.rating}
              onChange={(e) => setForm({ ...form, rating: e.target.value })}
            />
            <input
              placeholder="Stock Quantity"
              type="number"
              value={form.stockQuantity}
              onChange={(e) => setForm({ ...form, stockQuantity: e.target.value })}
            />
            <input
              placeholder="Image URL"
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
            />
          </div>

          <div className="admin-upload-panel">
            <div className="admin-upload-copy">
              <strong>Product image</strong>
              <span>Upload a local image or paste a URL manually.</span>
            </div>
            <label className="admin-upload-input">
              <span>{isUploadingImage ? "Uploading image..." : "Choose image"}</span>
              <input
                accept="image/png,image/jpeg,image/webp,image/gif"
                disabled={isUploadingImage}
                onChange={(event) => handleImageUpload(event.target.files?.[0] ?? null)}
                type="file"
              />
            </label>
          </div>

          {form.imageUrl && (
            <div className="admin-image-preview">
              <img alt="Product preview" src={form.imageUrl} />
              <div className="admin-image-preview-copy">
                <strong>Preview ready</strong>
                <span>{form.imageUrl}</span>
              </div>
            </div>
          )}

          <button className="primary-button" disabled={isSavingProduct} type="submit">
            {isSavingProduct ? "Saving..." : "Save Product"}
          </button>
        </form>

        <div className="panel stack-medium current-products-panel admin-table-panel">
          <div className="admin-section-heading">
            <div>
              <h2>Current Products</h2>
              <p className="muted-text">Search, scan stock, and remove items cleanly.</p>
            </div>
            <input
              className="admin-table-search"
              placeholder="Search by name, brand, or category"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="admin-table">
            <div className="admin-table-head admin-products-table">
              <span>Product</span>
              <span>Category</span>
              <span>Brand</span>
              <span>Stock</span>
              <span>Price</span>
              <span>Action</span>
            </div>

            <div className="admin-table-body">
              {isLoadingProducts &&
                Array.from({ length: 5 }).map((_, index) => (
                  <div className="admin-table-row admin-products-table admin-skeleton-row" key={`product-skeleton-${index}`}>
                    <div className="admin-table-primary">
                      <span className="skeleton-block skeleton-line-lg" />
                      <span className="skeleton-block skeleton-line-sm" />
                    </div>
                    <span className="skeleton-block skeleton-pill" />
                    <span className="skeleton-block skeleton-line-sm" />
                    <span className="skeleton-block skeleton-line-sm" />
                    <span className="skeleton-block skeleton-line-sm" />
                    <span className="skeleton-block skeleton-button" />
                  </div>
                ))}

              {!isLoadingProducts &&
                filteredProducts.map((product) => (
                  <div className="admin-table-row admin-products-table" key={product.id}>
                    <div className="admin-table-primary">
                      <strong>{product.name}</strong>
                      <small>{product.description}</small>
                    </div>
                    <span className="admin-category-pill">{product.category}</span>
                    <span className="admin-product-brand">{product.brand}</span>
                    <span className="admin-product-stock">{product.stockQuantity}</span>
                    <strong className="admin-product-price">Rs. {product.price.toFixed(0)}</strong>
                    <button
                      className="ghost-button danger-button"
                      onClick={() => setProductToDelete(product)}
                      type="button"
                    >
                      Delete
                    </button>
                  </div>
                ))}

              {!isLoadingProducts && filteredProducts.length === 0 && (
                <div className="admin-empty-state">
                  <strong>No products found</strong>
                  <span>Try a different search or add a new product to your catalog.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        confirmLabel={isDeletingProduct ? "Deleting..." : "Delete product"}
        isOpen={productToDelete !== null}
        isProcessing={isDeletingProduct}
        message={
          productToDelete
            ? `${productToDelete.name} will be permanently removed from the catalog.`
            : ""
        }
        onCancel={() => {
          if (!isDeletingProduct) {
            setProductToDelete(null);
          }
        }}
        onConfirm={handleDeleteProduct}
        title="Delete this product?"
        tone="danger"
      />
    </section>
  );
}
