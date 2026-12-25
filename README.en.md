# しめとこ。 · SHIMETOKO

[日本語](README.md) · [Development notes](docs/development.md) · [Design history in Japanese](docs/README.md) · [Earlier Salon Register demo](legacy/README.en.md)

At my mother’s hair salon, she entered each price into a calculator and typed the total into the register. After seeing how easy it was to mistype an amount, I built a prototype in about a week. She could select services and products to calculate the total.

Shimetoko is a demo based on the checkout app used at her salon. On one phone, you can show a customer how a discount affected the bill or correct one person’s order while keeping a shared bill together.

<p>
  <img src="docs/screenshots/order.png" width="32%" alt="A haircut and hair coloring total ¥9,400">
  <img src="docs/screenshots/bill.png" width="32%" alt="Customer view showing the haircut discounted from ¥4,800 to ¥2,800">
  <img src="docs/screenshots/payment.png" width="32%" alt="Cash payment of ¥10,000 with ¥600 in change">
</p>

**Run this version locally.** The [live demo](https://salon-register-demo.pages.dev/) still runs the earlier version. This Japanese-language demo uses sample orders, runs independently of the salon and takes no real payments. Reloading resets orders and sales history.

## Run locally

Use Node.js 24 and npm from the repository root. Open the URL printed by Vite. No account or environment variables are required.

```sh
npm ci
npm run dev
```

## Try a checkout

1. Select **明細を見せる** to show the customer how the haircut discount brings the total to **¥9,400**. Tap **レジに戻る** to return.
2. Open **お会計** on mobile. Choose **2名まとめて** to include the second customer's shampoo for a total of **¥10,400**. Switch back to **この方だけ** to keep the two orders separate.
3. Choose **10,000円**, check the **¥600** change and confirm. Select **会計を取り消して修正** to reopen the order with its items intact.

To try the barcode reader, select **商品 → 読取 → サンプル画像で試す**. Images stay in the browser.

## Implementation

- [Pure TypeScript functions](src/domain/register.ts) handle discounts, sales and cancellations. Each payment checks the order revision. Undoing an edit cannot remove a completed sale.
- [React](src/ui/Ticket.tsx) retains the cash amount for the same order as [CSS](src/styles/reflow.css) adapts to larger text and screen rotation.
- Vite builds a static site. The [reader](src/ui/Reader.tsx) loads zxing-wasm on the first scan.

## Verify

```sh
npm test
npm run build
npx playwright install chromium webkit
npm run verify
```

[Unit tests](src/domain/register.test.ts) cover totals and order transitions. [Browser tests](scripts/verify.cjs) exercise checkout, text scaling and viewport changes. See the [development notes](docs/development.md) for timing measurements and iPhone checks.

The [legacy app](legacy/) includes a sign-in screen and persistent browser storage. Deploy only the root build output in `dist/`.
