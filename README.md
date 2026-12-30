# DotQR

Turn a portrait and a payment QR into one scannable image. Your photo fills the pattern, and you control how much of it shows through.

**[Try DotQR](https://dotqr.pankajgoyal.dev/)** · [Alternate live site](https://dotqr.pankajgoyal.cv/)

[![DotQR on desktop, showing a black cat woven into a sample QR alongside the photo, style and visibility controls](docs/dotqr.png)](https://dotqr.pankajgoyal.dev/)

*The cat demo contains sample text only. It cannot receive payments.*

## Make your own

1. Choose a photo. DotQR looks for a face and adjusts the lighting. Open **Adjust crop** to change the framing.
2. Add a clear screenshot of your payment QR. Choose **Dots**, **Glass** or **Mono**, then adjust **Photo visibility**.
3. Wait for **Scan checked**. Save a **PNG** for sharing or choose **Interactive HTML** for a standalone page that tilts as you move the pointer.

Before sharing, scan the saved design with your payment app and confirm the recipient. Try lower photo visibility if the camera struggles.

## What the scan check means

DotQR reads the original QR text and renders a new pattern over the photo. A web worker uses ZXing to decode the result at 300, 420 and 660 pixels wide. If any result differs from the original text, DotQR reduces photo visibility and tries again.

This checks readability at those sizes. It cannot verify the recipient or guarantee that every camera or payment app will read the design.

## Privacy

The browser processes the photo and QR locally. The face detector and QR reader load on demand from the site. No account, API key or image upload service is required.

Both exports contain the portrait and readable QR data. Use a sample QR for public demos if you want to keep your payment details private.

## Run locally

Use Node.js 22.12+ or a newer supported LTS release with npm.

```sh
npm ci
npm run dev
```

For a production build, run `npm run build`. Deploy the generated `dist/` directory to a static host. On Vercel, select the Vite preset.
