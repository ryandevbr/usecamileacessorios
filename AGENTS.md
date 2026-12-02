## Store rules
- Product listing_type is "sale" | "rental"; rental shows rental_price + rental_period. Hero slides use STORE_CONFIG.hero.images (vertical) or fall back to featured product photos.
- Store settings live in src/config/store.config.ts (STORE_CONFIG) and product types in src/data/catalog.ts; field names match the user's backend, keep them unchanged.
- STORE_CONFIG.theme hex colors are mirrored as oklch tokens in src/styles.css; change both together (tokens must be oklch).
- Pricing/coupon math lives in src/lib/cart-math.ts with tests in src/test/cart-math.test.ts.
- Cart and favorites persist in localStorage (read in useEffect) until a backend exists.
