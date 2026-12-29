const CART_KEY = "shopsherpa_cart";
const CART_EVENT = "shopsherpa-cart-updated";

export function readCart() {
    try {
        const raw = localStorage.getItem(CART_KEY) || "[]";
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        localStorage.removeItem(CART_KEY);
        return [];
    }
}

export function writeCart(items) {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
    window.dispatchEvent(new Event(CART_EVENT));
}

export function clearCart() {
    localStorage.removeItem(CART_KEY);
    window.dispatchEvent(new Event(CART_EVENT));
}

export function getCartCount(items = readCart()) {
    return items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
}

export function addItemToCart(product) {
    if (!product || product.stock_quantity <= 0) {
        return { ok: false, message: "This product is currently out of stock." };
    }

    const cart = readCart();
    const existing = cart.find((item) => item.id === product.id);

    if (existing) {
        if (existing.quantity >= product.stock_quantity) {
            return {
                ok: false,
                message: `Available stock limit reached for ${product.name}.`
            };
        }
        existing.quantity += 1;
        existing.stock_quantity = product.stock_quantity;
        existing.price = product.price;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            description: product.description,
            category: product.category,
            price: product.price,
            stock_quantity: product.stock_quantity,
            image_url: product.image_url,
            merchant_id: product.merchant_id,
            quantity: 1
        });
    }

    writeCart(cart);
    return { ok: true, message: `${product.name} added to cart!`, cart };
}

export function subscribeCart(callback) {
    const handler = () => callback(readCart());
    window.addEventListener(CART_EVENT, handler);
    window.addEventListener("storage", handler);
    return () => {
        window.removeEventListener(CART_EVENT, handler);
        window.removeEventListener("storage", handler);
    };
}

export function formatCurrency(amount) {
    const num = Number(amount) || 0;
    return `₹${num.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

export function formatStatusLabel(status) {
    if (!status) return "Unknown";
    return String(status)
        .replaceAll("_", " ")
        .replace(/\b\w/g, (ch) => ch.toUpperCase());
}
