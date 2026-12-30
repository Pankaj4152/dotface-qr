# Dotface QR

A static Vite app for blending a portrait with a payment QR. Images are decoded and processed in the browser. No API keys are needed.

Run `npm ci` and `npm run dev` locally. For Vercel, select Vite, use `npm run build` and publish `dist`.

Upload a photo and a QR screenshot. Adjust the crop and choose a style. PNG exports are static. The standalone HTML file supports pointer tilt. Both exports contain the original QR text, so share them only with intended recipients.

The browser checks the design at two sizes and reduces photo visibility if necessary. Check the recipient in your payment app before using a design.
